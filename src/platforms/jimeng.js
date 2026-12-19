/**
 * 即梦 AI 视频去水印解析
 * 移植自 api/jimengai/JimengParser.php + index.php（免 Cookie）
 */
import { fetchWithTimeout, getRedirectLocation } from "../lib/http.js";
import { extractFirstUrl, readBody } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36";
const API_URL = "https://jimeng.jianying.com/mweb/v1/get_item_info";

function getItemId(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const itemId = parsed.searchParams.get("item_id");
  if (itemId) {
    return itemId;
  }
  const id = parsed.searchParams.get("id");
  if (id) {
    return id;
  }

  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length) {
    const last = parts[parts.length - 1];
    if (/^\d+$/.test(last)) {
      return last;
    }
  }
  return null;
}

async function getLocation(url) {
  try {
    return await getRedirectLocation(url, {
      timeout: 15000,
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "accept-language": "zh-CN,zh;q=0.9",
      },
    });
  } catch {
    return null;
  }
}

/** 从文本/链接/纯 ID 中提取即梦 item_id */
export async function extractItemIdFromUrl(text) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) {
    return null;
  }

  const url = extractFirstUrl(trimmed);
  if (!url) {
    return /^\d{16,}$/.test(trimmed) ? trimmed : null;
  }

  let itemId = getItemId(url);
  if (!itemId && url.includes("/s/")) {
    const resolved = await getLocation(url);
    if (resolved) {
      itemId = getItemId(resolved);
    }
  }
  return itemId;
}

async function fetchItemInfo(itemId) {
  let response;
  try {
    response = await fetchWithTimeout(
      API_URL,
      {
        method: "POST",
        headers: {
          "user-agent": DEFAULT_UA,
          "content-type": "application/json",
        },
        body: JSON.stringify({ published_item_id: itemId }),
      },
      30000
    );
  } catch (error) {
    const reason = error?.name === "AbortError" ? "请求超时" : String(error?.message || error);
    return { ok: false, reason: `curl: ${reason}` };
  }

  if (response.status >= 400) {
    await response.body?.cancel().catch(() => {});
    return { ok: false, reason: `HTTP ${response.status}` };
  }

  let json;
  try {
    json = await response.json();
  } catch {
    return { ok: false, reason: "JSON解析失败" };
  }
  if (!json || typeof json !== "object") {
    return { ok: false, reason: "JSON解析失败" };
  }
  if (json.ret !== undefined && String(json.ret) !== "0") {
    return { ok: false, reason: json.errmsg || "API错误" };
  }
  return { ok: true, detail: json };
}

function buildFormatData(detail) {
  const common = detail?.data?.common_attr ?? {};
  const author = detail?.data?.author ?? {};
  const video = detail?.data?.video ?? {};
  const statistic = detail?.data?.statistic ?? {};

  const title = String(common.description ?? "");
  const itemId = String(common.published_item_id ?? "");

  const authorOut = {
    name: String(author.name ?? ""),
    uid: String(author.uid ?? ""),
    sec_uid: String(author.sec_uid ?? ""),
    avatar: String(author.avatar_url ?? ""),
    description: String(author.description ?? ""),
  };

  let coverUrl = "";
  const coverMap = common.cover_url_map;
  if (coverMap && typeof coverMap === "object") {
    if (coverMap["1080"]) {
      coverUrl = String(coverMap["1080"]);
    } else if (coverMap["720"]) {
      coverUrl = String(coverMap["720"]);
    } else if (coverMap.original) {
      coverUrl = String(coverMap.original);
    } else {
      const first = Object.values(coverMap)[0];
      if (first) {
        coverUrl = String(first);
      }
    }
  }
  if (!coverUrl && common.cover_url) {
    coverUrl = String(common.cover_url);
  }

  let videoUrl = "";
  let videoQuality = "";
  const videoBackup = [];

  const originVideo = video.origin_video ?? {};
  const transcoded = video.transcoded_video ?? {};

  if (
    transcoded?.origin &&
    typeof transcoded.origin === "object" &&
    transcoded.origin.video_url
  ) {
    videoUrl = String(transcoded.origin.video_url);
    videoQuality = "origin";
  } else if (originVideo?.video_url) {
    videoUrl = String(originVideo.video_url);
    videoQuality = "origin";
  }

  if (originVideo?.video_url) {
    const originUrl = String(originVideo.video_url);
    if (originUrl !== videoUrl) {
      videoBackup.push({
        label: "origin_video",
        quality: "origin",
        url: originUrl,
        width: Number(originVideo.width ?? 0),
        height: Number(originVideo.height ?? 0),
        bit_rate: Number(originVideo.br ?? 0),
        size: Number(originVideo.size ?? 0),
        fps: Number(originVideo.fps ?? 0),
        definition: String(originVideo.definition ?? "origin"),
      });
    }
  }

  if (transcoded && typeof transcoded === "object") {
    for (const [quality, item] of Object.entries(transcoded)) {
      if (!item || typeof item !== "object" || !item.video_url) {
        continue;
      }
      const url = String(item.video_url);
      if (url === videoUrl) {
        continue;
      }
      videoBackup.push({
        label: quality,
        quality,
        url,
        width: Number(item.width ?? 0),
        height: Number(item.height ?? 0),
        bit_rate: Number(item.br ?? item.bitrate ?? 0),
        size: Number(item.size ?? 0),
        fps: Number(item.fps ?? 0),
        definition: String(item.definition ?? ""),
      });
    }
  }

  let duration = 0;
  if (video.duration_ms && video.duration_ms > 0) {
    duration = Math.trunc(video.duration_ms / 1000);
  } else if (video.duration && video.duration > 0) {
    duration = Math.trunc(video.duration);
  }

  return {
    type: "video",
    title,
    desc: title,
    author: authorOut,
    cover: coverUrl,
    url: videoUrl,
    quality: videoQuality,
    duration,
    video_id: itemId,
    video_backup: videoBackup,
    images: [],
    extra: {
      item_id: itemId,
      create_time: Number(common.create_time ?? 0),
      update_time: Number(common.update_time ?? 0),
      status: Number(common.status ?? 0),
      aspect_ratio: Number(common.aspect_ratio ?? 0),
      publish_source: String(common.publish_source ?? ""),
      effect_type: Number(common.effect_type ?? 0),
      video: {
        video_id: String(video.video_id ?? ""),
        duration_ms: Number(video.duration_ms ?? 0),
        transcode_status: Number(video.transcode_status ?? 0),
        has_audio: Boolean(video.has_audio ?? true),
        is_mute: Boolean(video.is_mute ?? false),
        watermark_type: Number(video.watermark_type ?? 0),
        width: Number(originVideo.width ?? 0),
        height: Number(originVideo.height ?? 0),
        fps: Number(originVideo.fps ?? 0),
        format: String(originVideo.format ?? ""),
        definition: String(originVideo.definition ?? ""),
        md5: String(originVideo.md5 ?? ""),
        size: Number(originVideo.size ?? 0),
        bitrate: Number(originVideo.br ?? 0),
      },
      statistics: {
        usage_num: Number(statistic.usage_num ?? 0),
        favorite_num: Number(statistic.favorite_num ?? 0),
        play_num: Number(statistic.play_num ?? 0),
      },
      share_url: String(common.share_url ?? ""),
    },
  };
}

async function readItemId(request) {
  const url = new URL(request.url);

  if (request.method === "POST") {
    const body = await readBody(request);
    if (body.type === "json" && body.value && typeof body.value === "object") {
      if (typeof body.value.id === "string" && body.value.id !== "") {
        return body.value.id;
      }
      if (typeof body.value.url === "string") {
        return extractItemIdFromUrl(body.value.url);
      }
    } else if (body.type === "form" && body.value) {
      const id = body.value.get("id");
      if (typeof id === "string" && id !== "") {
        return id;
      }
      const u = body.value.get("url");
      if (typeof u === "string") {
        return extractItemIdFromUrl(u);
      }
    } else if (body.type === "text" && body.value) {
      return extractItemIdFromUrl(body.value.trim());
    }
  }

  const queryId = url.searchParams.get("id");
  if (queryId) {
    return queryId;
  }
  const queryUrl = url.searchParams.get("url");
  if (queryUrl) {
    return extractItemIdFromUrl(queryUrl);
  }
  return null;
}

export async function handle(request, env) {
  const itemId = await readItemId(request);
  if (!itemId) {
    return jsonResponse(envelope(400, "请提供 id 参数", []), 400);
  }

  const result = await fetchItemInfo(String(itemId).trim());
  if (!result.ok) {
    const msg = result.reason ? `请求失败（${result.reason}）` : "请求失败";
    return jsonResponse(
      envelope(500, msg, result.reason ? { reason: result.reason } : []),
      200
    );
  }

  return jsonResponse(envelope(200, "解析成功", buildFormatData(result.detail)), 200);
}
