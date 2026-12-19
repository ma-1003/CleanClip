/**
 * 小红书解析（视频 / 图集 / 实况）
 * 移植自 api/xiaohongshu/XiaohongshuParser.php + xhsjx.php（免 Cookie，可选 XHS_COOKIE）
 */
import { fetchWithTimeout } from "../lib/http.js";
import { extractFirstUrl, readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0";
const MOBILE_UA =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/143.0.0.0";

function baseHeaders(ua) {
  return {
    "user-agent": ua,
    accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "accept-language": "zh-CN,zh;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6",
  };
}

async function fetchPage(url, { ua = DESKTOP_UA, cookie = "" } = {}) {
  const headers = baseHeaders(ua);
  if (cookie) {
    headers.cookie = cookie;
  }
  try {
    const response = await fetchWithTimeout(
      url,
      { method: "GET", redirect: "follow", headers },
      15000
    );
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      return "";
    }
    return await response.text();
  } catch {
    return "";
  }
}

function extractId(url) {
  const patterns = [
    /discovery\/item\/([a-zA-Z0-9]+)/,
    /explore\/([a-zA-Z0-9]+)/,
    /item\/([a-zA-Z0-9]+)/,
    /note\/([a-zA-Z0-9]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  return null;
}

/** 手动跟随跳转并收集每跳 Location，优先返回带笔记 ID 的那一跳 */
async function getRealUrl(url) {
  let current = url;
  const locations = [];
  for (let i = 0; i < 10; i += 1) {
    let response;
    try {
      response = await fetchWithTimeout(
        current,
        { method: "GET", redirect: "manual", headers: baseHeaders(DESKTOP_UA) },
        15000
      );
    } catch {
      break;
    }

    const isRedirect = response.status >= 300 && response.status < 400;
    const location = response.headers.get("location");
    await response.body?.cancel().catch(() => {});

    if (!isRedirect || !location) {
      return current;
    }

    let next;
    try {
      next = new URL(location, current).toString();
    } catch {
      break;
    }
    locations.push(next);
    current = next;

    if (extractId(next)) {
      return next;
    }
  }

  for (const loc of locations) {
    if (extractId(loc)) {
      return loc;
    }
  }
  return locations[0] || current || url;
}

function processImageUrl(url) {
  if (!url) {
    return "";
  }

  // 多个 URL 粘在一起（以 3http 分隔）
  if (/3http/.test(url) && !/^http/.test(url)) {
    return url
      .split(/(?=3http)/)
      .map((part) => {
        const normalized = /^http/.test(part) ? part : part.replace(/^3http/, "http");
        return processImageUrl(normalized);
      })
      .join("");
  }

  let match = url.match(/\/oss-sg\/([a-zA-Z0-9_]+)\/([a-zA-Z0-9]+)!/);
  if (match) {
    const dir = match[1];
    if (!/^[a-f0-9]{32}$/.test(dir) && !/^\d+$/.test(dir)) {
      return `https://sns-img-hw.xhscdn.com/oss-sg/${dir}/${match[2]}?imageView2/2/w/0/format/jpg`;
    }
  }

  match = url.match(/\/([a-zA-Z0-9_]+)\/([a-zA-Z0-9]+)!/);
  if (match) {
    const dir = match[1];
    if (!/^[a-f0-9]{32}$/.test(dir) && !/^\d+$/.test(dir)) {
      return `https://sns-img-hw.xhscdn.com/${dir}/${match[2]}?imageView2/2/w/0/format/jpg`;
    }
  }

  match = url.match(/(notes_pre_post|spectrum|notes_uhdr)\/([a-zA-Z0-9]+)/);
  if (match) {
    return `https://sns-img-hw.xhscdn.com/${match[1]}/${match[2]}?imageView2/2/w/0/format/jpg`;
  }

  match = url.match(/\/([a-zA-Z0-9]+)!/);
  if (match) {
    return `https://ci.xiaohongshu.com/${match[1]}?imageView2/2/w/0/format/jpg`;
  }

  return url;
}

function formatNoteData(note) {
  let type = note.type ?? "unknown";
  if (type === "normal") {
    type = "image";
  }

  let coverUrl = "";
  const imageList = Array.isArray(note.imageList) ? note.imageList : [];
  if (imageList.length) {
    const firstImage = imageList[0];
    coverUrl = firstImage?.urlPre ?? firstImage?.urlDefault ?? firstImage?.url ?? "";
  }
  if (!coverUrl && type === "video" && note?.video?.image?.thumbnailFileid) {
    coverUrl = `https://sns-img-hw.xhscdn.com/${note.video.image.thumbnailFileid}`;
  }
  if (!coverUrl && note?.cover?.url) {
    coverUrl = note.cover.url;
  }
  if (!coverUrl && note?.cover?.fileId) {
    coverUrl = `https://sns-img-hw.xhscdn.com/${note.cover.fileId}?imageView2/2/w/0/format/jpg`;
  }

  const result = {
    type,
    title: note.title ?? "",
    desc: note.desc ?? "",
    author: {
      name: note?.user?.nickname ?? note?.user?.nickName ?? "",
      id: note?.user?.userId ?? "",
      avatar: note?.user?.avatar ?? "",
    },
    cover: processImageUrl(coverUrl),
    url: null,
    images: [],
    live_photo: [],
  };

  if (result.type === "video") {
    const streams = [];
    const h265 = note?.video?.media?.stream?.h265;
    if (Array.isArray(h265)) {
      for (const stream of h265) {
        streams.push({ ...stream, _codec: "h265" });
      }
    }
    const h264 = note?.video?.media?.stream?.h264;
    if (Array.isArray(h264)) {
      for (const stream of h264) {
        streams.push({ ...stream, _codec: "h264" });
      }
    }

    let videoUrl = null;
    let videoBackup = null;
    if (streams.length) {
      streams.sort((a, b) => {
        if (a._codec !== b._codec) {
          if (a._codec === "h265") return -1;
          if (b._codec === "h265") return 1;
        }
        const bitrateA = a.avgBitrate ?? a.videoBitrate ?? 0;
        const bitrateB = b.avgBitrate ?? b.videoBitrate ?? 0;
        return bitrateB - bitrateA;
      });
      videoUrl = streams[0]?.masterUrl ?? null;
      if (streams.length > 1) {
        videoBackup = streams[1]?.masterUrl ?? null;
      }
    }

    if (!videoUrl && note?.video?.consumer?.originVideoKey) {
      videoUrl = `http://sns-video-bd.xhscdn.com/${note.video.consumer.originVideoKey}`;
    }

    result.url = videoUrl;
    result.video_backup = videoBackup;
  }

  if (imageList.length) {
    for (const img of imageList) {
      let imageUrl = null;
      if (img?.url) {
        imageUrl = img.url;
      } else if (img?.urlDefault) {
        imageUrl = img.urlDefault;
      } else if (img?.urlPre) {
        imageUrl = img.urlPre;
      }

      if (imageUrl) {
        result.images.push(processImageUrl(imageUrl));
      }

      let liveVideoUrl = null;
      if (img?.stream?.h264?.[0]?.masterUrl) {
        liveVideoUrl = img.stream.h264[0].masterUrl;
      } else if (img?.stream?.h265?.[0]?.masterUrl) {
        liveVideoUrl = img.stream.h265[0].masterUrl;
      }

      if (liveVideoUrl) {
        result.live_photo.push({
          image: processImageUrl(imageUrl || ""),
          video: liveVideoUrl,
        });
      }
    }

    if (result.live_photo.length) {
      result.type = "live";
    }
  }

  // 上游直链为 http://，但 xhscdn 同时支持 https；统一升级，避免 https 页面混合内容拦截
  const httpsify = (u) => (typeof u === "string" && u.startsWith("http://") ? `https://${u.slice(7)}` : u);
  if (result.url) result.url = httpsify(result.url);
  if (result.video_backup) result.video_backup = httpsify(result.video_backup);
  for (const lp of result.live_photo) {
    if (lp.video) lp.video = httpsify(lp.video);
  }

  return result;
}

function extractJson(html, id) {
  const match = html.match(/<script>\s*window\.__INITIAL_STATE__\s*=\s*({[\s\S]*?})<\/script>/i);
  if (!match) {
    return null;
  }
  const jsonStr = match[1].replaceAll("undefined", "null");
  let json;
  try {
    json = JSON.parse(jsonStr);
  } catch {
    return null;
  }
  let note = json?.note?.noteDetailMap?.[id]?.note ?? null;
  if (!note) {
    note = json?.noteData?.data?.noteData ?? null;
  }
  return note ? formatNoteData(note) : null;
}

export async function handle(request, env) {
  const input = await readInputUrl(request);
  if (!input) {
    return jsonResponse(envelope(400, "请输入小红书链接"), 200);
  }

  const cookie = env?.XHS_COOKIE || "";
  let url = (extractFirstUrl(input) || input).replaceAll("xhs.com", "xhslink.com");

  let id = null;
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    host = "";
  }

  if (host === "www.xiaohongshu.com") {
    id = extractId(url);
  } else {
    url = await getRealUrl(url);
    id = extractId(url);
  }

  if (!id) {
    return jsonResponse(envelope(400, `链接格式错误，无法提取ID。处理后的链接: ${url}`), 200);
  }

  // 部分边缘节点（如 Cloudflare 出口）会被小红书返回无笔记内容的页面壳，
  // 带一次重试；仍失败则回落到原始响应，交由下方 token 兜底或报错。
  let response = await fetchPage(url, { ua: DESKTOP_UA, cookie });
  if (!response) {
    return jsonResponse(envelope(500, "请求失败"), 200);
  }

  let data = extractJson(response, id);
  if (!data) {
    const secondTry = await fetchPage(url, { ua: DESKTOP_UA, cookie });
    if (secondTry) {
      response = secondTry;
      data = extractJson(secondTry, id);
    }
  }

  if (!data) {
    const retryResponse = await fetchPage(url, { ua: MOBILE_UA, cookie });
    if (retryResponse) {
      data = extractJson(retryResponse, id);
    }
  }

  if (!data) {
    let token = "";
    const tokenMatch =
      response.match(/token=(.*?)&/) || response.match(/"xsec_token":\s*"([^"]+)"/);
    if (tokenMatch) {
      token = tokenMatch[1];
    } else {
      // 页面壳里没有 token 时，回退到输入链接自带的 xsec_token
      try {
        token = new URL(url).searchParams.get("xsec_token") || "";
      } catch {
        token = "";
      }
    }
    if (token) {
      const apiUrl = `https://www.xiaohongshu.com/discovery/item/${id}?app_platform=android&ignoreEngage=true&app_version=8.69.5&share_from_user_hidden=true&xsec_source=app_share&type=video&xsec_token=${token}`;
      const apiResponse = await fetchPage(apiUrl, { ua: DESKTOP_UA, cookie });
      if (apiResponse) {
        data = extractJson(apiResponse, id);
      }
    }
  }

  if (data) {
    return jsonResponse(envelope(200, "解析成功", data), 200);
  }
  // 诊断：返回原始响应长度，便于区分「被风控返回壳页」与「解析结构变化」
  return jsonResponse(envelope(404, `解析失败，未找到有效内容（页面长度 ${response.length}）`), 200);
}
