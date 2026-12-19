/**
 * 微博视频去水印解析（接口版）
 * 移植自 api/weibo.php（免 Cookie）
 *
 * 原版把媒体地址拼到第三方代理 https://svproxy.168299.xyz/?type=weibo&proxyurl= ，
 * 这里默认改为本 Worker 的 /api/proxy，可用 WEIBO_PROXY_BASE 覆盖。
 */
import { fetchWithTimeout, getRedirectLocation } from "../lib/http.js";
import { extractFirstUrl, readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36";

function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function getFidFromQuery(url) {
  try {
    return new URL(url).searchParams.get("fid") || "";
  } catch {
    return "";
  }
}

async function extractVideoId(url, depth = 0) {
  if (!url || depth > 3) {
    return "";
  }

  if (url.includes("video.weibo.com/show")) {
    return getFidFromQuery(url);
  }
  if (url.includes("weibo.com/tv/")) {
    let id = getFidFromQuery(url);
    if (!id) {
      const match = url.match(/weibo\.com\/tv\/(show|v)\/([^?&]+)/);
      id = match?.[2] || "";
    }
    return id;
  }
  if (url.includes("t.cn/")) {
    let redirected = null;
    try {
      redirected = await getRedirectLocation(url, {
        method: "GET",
        timeout: 20000,
        headers: { "user-agent": UA },
      });
    } catch {
      redirected = null;
    }
    return redirected ? extractVideoId(redirected, depth + 1) : "";
  }
  return "";
}

function buildVideoInfo(videoInfo, proxyBase) {
  const proxy = (raw) => proxyBase + toBase64("https:" + raw);

  const backupUrls = [];
  let bestQuality = { priority: -1, url: "", label: "", quality: "" };

  if (videoInfo.urls && typeof videoInfo.urls === "object") {
    for (const [quality, url] of Object.entries(videoInfo.urls)) {
      if (typeof url !== "string" || !url) {
        continue;
      }
      const fullUrl = proxy(url);
      let qualityKey = "unknown";
      let priority = 0;

      if (quality.includes("2K")) {
        qualityKey = "origin";
        priority = 4;
      } else if (quality.includes("1080P")) {
        qualityKey = "origin";
        priority = 3;
      } else if (quality.includes("720P")) {
        qualityKey = "origin";
        priority = 2;
      } else if (quality.includes("480P")) {
        qualityKey = "hd";
        priority = 1;
      } else if (quality.includes("360P")) {
        qualityKey = "sd";
        priority = 0;
      }

      backupUrls.push({ label: quality, quality: qualityKey, url: fullUrl });

      if (priority > bestQuality.priority) {
        bestQuality = { priority, url: fullUrl, label: quality, quality: qualityKey };
      }
    }
  }

  let duration = 0;
  if (videoInfo.duration_time !== undefined && videoInfo.duration_time !== null) {
    const n = Number(videoInfo.duration_time);
    duration = Number.isFinite(n) ? Math.trunc(n) : 0;
  }

  const avatar = videoInfo.avatar ? proxy(videoInfo.avatar) : "";
  const cover = videoInfo.cover_image ? proxy(videoInfo.cover_image) : "";

  return {
    code: 200,
    msg: "解析成功",
    data: {
      type: "video",
      title: videoInfo.title ?? "",
      desc: videoInfo.title ?? "",
      author: {
        name: videoInfo.author ?? "",
        id: String(videoInfo.author_id ?? ""),
        avatar,
      },
      cover,
      url: bestQuality.url,
      quality: bestQuality.quality,
      duration,
      video_backup: backupUrls,
      extra: {
        play_count: videoInfo.play_count ?? "",
        reposts_count: videoInfo.reposts_count ?? "",
        comments_count: videoInfo.comments_count ?? "",
        attitudes_count: videoInfo.attitudes_count ?? "",
        ip_info: videoInfo.ip_info_str ?? "",
        date: videoInfo.date ?? "",
      },
    },
  };
}

export async function handle(request, env) {
  const input = await readInputUrl(request);
  if (!input) {
    return jsonResponse(envelope(400, "参数url不能为空"), 200);
  }

  const url = extractFirstUrl(input) || input;
  const videoId = await extractVideoId(url);
  if (!videoId) {
    return jsonResponse(envelope(404, `无法从URL中提取视频ID: ${url}`), 200);
  }

  const proxyBase =
    env?.WEIBO_PROXY_BASE || `${new URL(request.url).origin}/api/proxy?type=weibo&proxyurl=`;

  const apiUrl = `https://weibo.com/tv/api/component?page=${encodeURIComponent(`/tv/show/${videoId}`)}`;
  const postData =
    "data=" + encodeURIComponent(JSON.stringify({ Component_Play_Playinfo: { oid: videoId } }));

  let response;
  try {
    response = await fetchWithTimeout(
      apiUrl,
      {
        method: "POST",
        redirect: "follow",
        headers: {
          referer: "https://weibo.com/",
          "user-agent": UA,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: postData,
      },
      30000
    );
  } catch (error) {
    const reason = error?.name === "AbortError" ? "请求超时" : String(error?.message || error);
    return jsonResponse(envelope(500, `cURL错误: ${reason}`), 200);
  }

  if (response.status >= 400) {
    await response.body?.cancel().catch(() => {});
    return jsonResponse(envelope(response.status, `API请求失败，HTTP状态码: ${response.status}`), 200);
  }

  const text = await response.text().catch(() => "");
  if (!text) {
    return jsonResponse(envelope(500, "API请求失败，无响应数据"), 200);
  }

  let responseData;
  try {
    responseData = JSON.parse(text);
  } catch {
    return jsonResponse(envelope(500, "API响应解析失败"), 200);
  }

  if (responseData?.code == 100000 && responseData?.data?.Component_Play_Playinfo) {
    return jsonResponse(
      buildVideoInfo(responseData.data.Component_Play_Playinfo, proxyBase),
      200
    );
  }

  let errorMsg = "解析失败,当前链接中的视频不存在。";
  if (responseData?.code === undefined) {
    errorMsg = "当前官方接口已失效！";
  } else if (responseData.code != 100000) {
    errorMsg = "官方接口响应错误！";
  }
  return jsonResponse(envelope(404, errorMsg), 200);
}
