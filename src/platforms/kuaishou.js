/**
 * 快手链接解析
 * 移植自 api/kuaishou/KuaishouSpider.php + ksjx.php（免 Cookie，可选 KS_COOKIE）
 */
import { fetchWithTimeout, resolveFinalUrl } from "../lib/http.js";
import { readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1 Edg/122.0.0.0";

async function getRedirectedUrl(url) {
  try {
    const finalUrl = await resolveFinalUrl(url, {
      method: "GET",
      headers: { "user-agent": UA },
      timeout: 15000,
      max: 10,
    });
    return finalUrl || null;
  } catch {
    return null;
  }
}

async function curlRequest(url, cookie, timeout = 12000) {
  const headers = {
    accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "accept-language": "zh-CN,zh;q=0.9",
    "cache-control": "no-cache",
    pragma: "no-cache",
    "sec-fetch-dest": "document",
    "sec-fetch-mode": "navigate",
    "sec-fetch-site": "none",
    "sec-fetch-user": "?1",
    "upgrade-insecure-requests": "1",
    "user-agent": UA,
  };
  if (cookie) {
    headers.cookie = cookie;
  }

  try {
    const response = await fetchWithTimeout(url, { method: "GET", headers, redirect: "follow" }, timeout);
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      return { text: "", status: response.status, error: "" };
    }
    return { text: await response.text(), status: response.status, error: "" };
  } catch (error) {
    return {
      text: "",
      status: 0,
      error: error?.name === "AbortError" ? "请求超时" : String(error?.message || error),
    };
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractContentIdAndType(url) {
  const patterns = [
    ["short-video", /short-video\/([^?]+)/],
    ["long-video", /long-video\/([^?]+)/],
    ["photo", /photo\/([^?]+)/],
  ];
  for (const [type, pattern] of patterns) {
    const match = url.match(pattern);
    if (match) {
      return [type, match[1]];
    }
  }
  return ["", ""];
}

function filterMediaData(data) {
  const filtered = {};
  if (!data || typeof data !== "object") {
    return filtered;
  }
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith("tusjoh") && value && typeof value === "object") {
      if ("fid" in value || "photo" in value) {
        filtered[key] = value;
      }
    }
  }
  return filtered;
}

function extractFromInitState(pageContent) {
  const match = pageContent.match(/window\.INIT_STATE\s*=\s*(.*?)<\/script>/s);
  if (!match) {
    return null;
  }

  const jsonString = match[1].trim().replace(/;+$/, "");
  let data;
  try {
    data = JSON.parse(jsonString);
  } catch {
    const cleaned = jsonString
      .replace(/\\(['"\\])/g, "$1")
      .replace(/"\{"err_msg":"launchApplication:fail"\}"/g, '"err_msg","launchApplication:fail"')
      .replace(/"\{"err_msg":"system:access_denied"\}"/g, '"err_msg","system:access_denied"');
    try {
      data = JSON.parse(cleaned);
    } catch {
      return envelope(500, "JSON解析错误");
    }
  }

  const filteredData = filterMediaData(data);
  const keys = Object.keys(filteredData);
  if (!keys.length) {
    return null;
  }

  const firstItem = filteredData[keys[0]];
  const photo = firstItem?.photo ?? {};

  const musicSource = photo.music ?? photo.soundTrack ?? {};
  let musicInfo = {};
  if (musicSource && typeof musicSource === "object" && Object.keys(musicSource).length) {
    musicInfo = {
      name: musicSource.name ?? "",
      artist: musicSource.artist ?? "",
      cover: musicSource.imageUrls?.[0]?.url ?? musicSource.avatarUrls?.[0]?.url ?? "",
      url: musicSource.audioUrls?.[0]?.url ?? "",
    };
  }

  // 1. 图集
  const imageList = photo?.ext_params?.atlas?.list ?? [];
  if (Array.isArray(imageList) && imageList.length) {
    return envelope(200, "success", {
      type: "image",
      title: photo.caption ?? "",
      author: photo.userName ?? "",
      avatar: photo.headUrl ?? "",
      count: imageList.length,
      like: photo.likeCount ?? 0,
      time: photo.timestamp ?? 0,
      music: "http://txmov2.a.kwimgs.com" + (photo?.ext_params?.atlas?.music ?? ""),
      images: imageList.map((path) => "http://tx2.a.yximgs.com/" + path),
      api: 1,
    });
  }

  // 2. 单张图片
  if (photo.photoType === "SINGLE_PICTURE" || photo.singlePicture === true) {
    const coverUrls = photo.coverUrls ?? [];
    const imageUrl = coverUrls[0]?.url ?? "";
    if (imageUrl) {
      return envelope(200, "解析成功", {
        type: "image",
        author: photo.userName ?? "",
        avatar: photo.headUrl ?? "",
        like: photo.likeCount ?? 0,
        time: photo.timestamp ?? 0,
        title: photo.caption ?? "",
        cover: imageUrl,
        url: imageUrl,
        images: [imageUrl],
        music: musicInfo,
      });
    }
  }

  // 3. 视频
  if (photo.mainMvUrls || photo.photoType === "VIDEO") {
    let videoUrl = photo.mainMvUrls?.[0]?.url ?? "";
    if (!videoUrl) {
      videoUrl = photo?.manifest?.adaptationSet?.[0]?.representation?.[0]?.url ?? "";
    }
    if (videoUrl) {
      return envelope(200, "解析成功", {
        type: "video",
        author: photo.userName ?? "",
        avatar: photo.headUrl ?? "",
        like: photo.likeCount ?? 0,
        time: photo.timestamp ?? 0,
        title: photo.caption ?? "",
        cover: photo.coverUrls?.[0]?.url ?? "",
        url: videoUrl,
        music: musicInfo,
      });
    }
  }

  return null;
}

function extractFromApolloState(pageContent, contentId, contentType) {
  const match = pageContent.match(/window\.__APOLLO_STATE__\s*=\s*(.*?)<\/script>/s);
  if (!match) {
    return null;
  }

  const cleanedData = match[1]
    .replace(/function\s*\([^)]*\)\s*\{[^}]*\}/g, ":")
    .replace(/,\s*(?=[}\]])/g, "")
    .replace(";(:());", "");

  let apolloState;
  try {
    apolloState = JSON.parse(cleanedData);
  } catch {
    return null;
  }

  const videoInfo = apolloState?.defaultClient;
  if (!videoInfo || typeof videoInfo !== "object") {
    return null;
  }

  const videoData = videoInfo[`VisionVideoDetailPhoto:${contentId}`];
  if (!videoData) {
    return null;
  }

  let authorData = null;
  for (const [key, value] of Object.entries(videoInfo)) {
    if (key.startsWith("VisionVideoDetailAuthor:")) {
      authorData = value;
      break;
    }
  }

  let videoUrl = "";
  if (contentType === "long-video") {
    videoUrl =
      videoData?.manifestH265?.json?.adaptationSet?.[0]?.representation?.[0]?.backupUrl?.[0] ?? "";
  } else {
    videoUrl = videoData.photoUrl ?? "";
  }
  if (!videoUrl) {
    return null;
  }

  return envelope(200, "解析成功", {
    type: contentType === "photo" ? "image" : "video",
    author: authorData?.name ?? "",
    avatar: authorData?.headerUrl ?? "",
    title: videoData.caption ?? "",
    cover: videoData.coverUrl ?? "",
    url: videoUrl,
  });
}

export async function handle(request, env) {
  const url = await readInputUrl(request);
  if (!url) {
    return jsonResponse(envelope(201, "url为空"), 200);
  }

  const redirectUrl = await getRedirectedUrl(url);
  if (!redirectUrl) {
    return jsonResponse(envelope(400, "无法获取有效链接"), 200);
  }

  // 部分 Cloudflare 边缘节点到快手页面会连接超时或偶发风控，重试几次提高成功率
  let pageResult = { text: "", status: 0, error: "" };
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    pageResult = await curlRequest(redirectUrl, env?.KS_COOKIE || "");
    if (pageResult.text) {
      break;
    }
    if (attempt < 3) {
      await sleep(400 * attempt);
    }
  }
  if (!pageResult.text) {
    const detail = pageResult.error
      ? `请求异常：${pageResult.error}`
      : `HTTP ${pageResult.status}`;
    return jsonResponse(envelope(500, `页面内容获取失败（${detail}）`), 200);
  }
  const pageContent = pageResult.text;

  const [contentType, contentId] = extractContentIdAndType(redirectUrl);
  if (!contentId) {
    return jsonResponse(envelope(400, "无法识别的链接类型"), 200);
  }

  const result =
    extractFromInitState(pageContent) ??
    extractFromApolloState(pageContent, contentId, contentType) ??
    envelope(404, "未找到有效媒体信息");

  return jsonResponse(result, 200);
}
