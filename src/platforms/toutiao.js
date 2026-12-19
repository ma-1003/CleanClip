/**
 * 今日头条去水印解析
 * 移植自 api/toutiao.php（免 Cookie）
 *
 * 原版解析桌面页 <script id="RENDER_DATA"> 里的 data.initialVideo.videoPlayInfo。
 * 该结构已下线：桌面页对无头请求只返回 JS 挑战页，移动页(m.toutiao.com)的 RENDER_DATA
 * 只在移动端 UA 下返回，且结构为 articleInfo（title / mediaUser / playAuthTokenV2）。
 * 这里保留旧结构兼容，同时新增移动页 + VOD GetPlayInfo 流程。
 */
import { fetchWithTimeout, followRedirects } from "../lib/http.js";
import { phpUrlDecode, readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/95.0.4638.69 Safari/537.36";
const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

async function extractId(url) {
  let location = url;
  try {
    const { response, url: finalUrl } = await followRedirects(url, {
      headers: { "user-agent": DESKTOP_UA },
      timeout: 10000,
      max: 8,
    });
    await response.body?.cancel().catch(() => {});
    location = finalUrl;
  } catch {
    location = url;
  }
  const match = String(location).match(/\d+/);
  return match ? match[0] : null;
}

function parseRenderData(html) {
  const startStr = '<script id="RENDER_DATA" type="application/json">';
  const endStr = "</script>";
  const startPos = html.indexOf(startStr);
  if (startPos === -1) {
    return null;
  }
  const rest = html.slice(startPos + startStr.length);
  const endPos = rest.indexOf(endStr);
  if (endPos === -1) {
    return null;
  }
  const jsonStr = phpUrlDecode(rest.slice(0, endPos));
  try {
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

/** 旧版结构：data.initialVideo.videoPlayInfo.video_list */
function legacyResult(data) {
  const initial = data.initialVideo ?? {};
  const itemCell = initial.itemCell ?? {};
  const videoList = initial.videoPlayInfo?.video_list ?? [];
  return {
    itemId: data.itemId,
    videoType: data.videoType,
    author: itemCell.userInfo?.name,
    userID: itemCell.userInfo?.userID,
    avatar: itemCell.userInfo?.avatarURL,
    description: itemCell.userInfo?.description,
    title: initial.title,
    cover: initial.coverUrl,
    url: videoList[2]?.main_url ?? videoList[1]?.main_url,
    music: itemCell.videoAbility?.music,
  };
}

/** 新版移动页结构：articleInfo + VOD GetPlayInfo */
function decodePlayToken(rawToken) {
  if (typeof rawToken !== "string" || !rawToken) {
    return "";
  }
  try {
    const decoded = JSON.parse(atob(rawToken));
    return typeof decoded?.GetPlayInfoToken === "string" ? decoded.GetPlayInfoToken : "";
  } catch {
    return "";
  }
}

async function fetchVodPlayInfo(token, timeout = 20000) {
  if (!token) {
    return null;
  }
  try {
    const response = await fetchWithTimeout(
      `https://vod.bytedanceapi.com/?${token}`,
      { method: "GET", headers: { "user-agent": MOBILE_UA } },
      timeout
    );
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      return null;
    }
    const json = await response.json();
    return json?.Result?.Data ?? null;
  } catch {
    return null;
  }
}

function mobileResult(articleInfo, vod) {
  // 旧页面结构没有 articleInfo 时沿用 legacyResult；这里只处理 articleInfo
  const user = articleInfo.mediaUser ?? {};
  const playList = (vod?.PlayInfoList ?? []).filter((p) => p && p.MainPlayUrl);
  const best = playList[0];

  return {
    itemId: articleInfo.videoId,
    videoType: "video",
    author: user.screenName ?? articleInfo.source ?? "",
    userID: user.id ?? "",
    avatar: user.avatarUrl ?? "",
    description: String(articleInfo.content ?? "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200),
    title: articleInfo.title ?? "",
    cover: articleInfo.posterUrl ?? "",
    url: best?.MainPlayUrl ?? "",
    backup: playList.slice(1).map((p) => p.MainPlayUrl),
    vod: best
      ? {
          definition: best.Definition,
          width: best.Width,
          height: best.Height,
          bitrate: best.Bitrate,
          duration: vod?.Duration || articleInfo.videoDuration || 0,
        }
      : null,
    music: null,
  };
}

async function fetchMobile(html) {
  const render = parseRenderData(html);
  const articleInfo = render?.articleInfo;
  if (!articleInfo) {
    return null;
  }
  let token = decodePlayToken(articleInfo.playAuthTokenV2);
  if (!token) {
    const contentToken = String(articleInfo.content ?? "").match(/data-token=['"]([^'"]+)['"]/);
    token = decodePlayToken(contentToken?.[1]);
  }
  const vod = await fetchVodPlayInfo(token);
  return mobileResult(articleInfo, vod);
}

export async function handle(request, env) {
  const input = await readInputUrl(request);
  if (!input) {
    return jsonResponse(envelope(201, "url为空"), 200);
  }

  const id = await extractId(input);
  if (!id) {
    return jsonResponse(envelope(400, "无法解析视频 ID"), 200);
  }

  // 1) 桌面页（旧结构）
  try {
    const response = await fetchWithTimeout(
      `https://www.toutiao.com/video/${id}`,
      { method: "GET", redirect: "follow", headers: { "user-agent": DESKTOP_UA } },
      15000
    );
    const html = response.ok ? await response.text() : "";
    const render = html ? parseRenderData(html) : null;
    if (render?.data?.initialVideo?.videoPlayInfo) {
      return jsonResponse(envelope(200, "解析成功", legacyResult(render.data)), 200);
    }
  } catch {
    // 落到移动页
  }

  // 2) 移动页（新结构）
  let mobileHtml = "";
  try {
    const response = await fetchWithTimeout(
      `https://m.toutiao.com/video/${id}/`,
      { method: "GET", redirect: "follow", headers: { "user-agent": MOBILE_UA } },
      15000
    );
    if (response.ok) {
      mobileHtml = await response.text();
    } else {
      await response.body?.cancel().catch(() => {});
    }
  } catch {
    mobileHtml = "";
  }

  const result = mobileHtml ? await fetchMobile(mobileHtml) : null;
  if (result) {
    return jsonResponse(envelope(200, "解析成功", result), 200);
  }

  return jsonResponse(envelope(404, "无法找到数据"), 200);
}
