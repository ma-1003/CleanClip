/**
 * 豆包提取对话无水印图片/视频
 * 移植自 api/doubao/duihua/duihua.php（免 Cookie）
 *
 * PHP 版用 DOMDocument 找 script[data-fn-args]，这里用 Workers 原生 HTMLRewriter。
 */
import { fetchWithTimeout } from "../lib/http.js";
import { readInputUrl } from "../lib/input.js";
import { jsonResponse } from "../lib/response.js";
import { decodeHtmlEntities } from "../lib/text.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36";

function decodeJson(value) {
  if (typeof value !== "string" || value === "") {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/** 移除水印相关查询参数，返回更干净的直链 */
export function sanitizeVideoUrl(raw) {
  if (typeof raw !== "string" || raw === "") {
    return "";
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return raw;
  }
  const query = parsed.searchParams;
  query.delete("lr");
  query.delete("logo_type");
  query.delete("download");
  const qs = query.toString();
  return `${parsed.protocol}//${parsed.host}${parsed.pathname}${qs ? `?${qs}` : ""}`;
}

export function isWatermarkedVideoUrl(url) {
  if (typeof url !== "string" || url === "") {
    return false;
  }
  const lower = url.toLowerCase();
  return (
    lower.includes("video_gen_watermark") ||
    lower.includes("watermark_dyn") ||
    lower.includes("logo_type=video_gen_watermark")
  );
}

function decodeBase64(value) {
  if (typeof value !== "string" || value === "") {
    return "";
  }
  try {
    const binary = atob(value.replace(/\s+/g, ""));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

export function extractVideoUrls(video) {
  const urls = [];

  // 1) 外层 download_url 兜底
  const downloadUrl = typeof video?.download_url === "string" ? video.download_url : "";
  if (downloadUrl) {
    const sanitized = sanitizeVideoUrl(downloadUrl);
    if (!isWatermarkedVideoUrl(sanitized)) {
      urls.push(sanitized);
    }
  }

  // 2) video_model.video_list：main_url / backup_url_1 为 base64
  const videoModel = decodeJson(video?.video_model);
  const videoList = videoModel?.video_list;
  if (Array.isArray(videoList)) {
    for (const variant of videoList) {
      if (!variant || typeof variant !== "object") {
        continue;
      }
      for (const key of ["main_url", "backup_url_1"]) {
        const decoded = decodeBase64(variant[key]);
        if (!decoded) {
          continue;
        }
        const sanitized = sanitizeVideoUrl(decoded);
        if (!isWatermarkedVideoUrl(sanitized)) {
          urls.push(sanitized);
        }
      }
    }
  }

  return [...new Set(urls.filter(Boolean))];
}

export function collectCreations(node, out, depth = 0) {
  if (!node || typeof node !== "object" || depth > 40) {
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      collectCreations(item, out, depth + 1);
    }
    return;
  }

  if (Array.isArray(node.creation_block?.creations)) {
    for (const c of node.creation_block.creations) {
      if (c && typeof c === "object") {
        out.push(c);
      }
    }
  }
  if (Array.isArray(node.creations)) {
    for (const c of node.creations) {
      if (c && typeof c === "object") {
        out.push(c);
      }
    }
  }
  for (const value of Object.values(node)) {
    if (value && typeof value === "object") {
      collectCreations(value, out, depth + 1);
    }
  }
}

function collectCreationsFromMessage(message, out) {
  if (!message || typeof message !== "object") {
    return;
  }
  collectCreations(message, out);

  if (typeof message.content === "string" && message.content) {
    const decoded = decodeJson(message.content);
    if (decoded !== null) {
      collectCreations(decoded, out);
    }
  }

  if (Array.isArray(message.content_block)) {
    for (const block of message.content_block) {
      if (!block || typeof block !== "object") {
        continue;
      }
      collectCreations(block, out);
      if (typeof block.content === "string" && block.content) {
        const decoded = decodeJson(block.content);
        if (decoded !== null) {
          collectCreations(decoded, out);
        }
      }
      if (typeof block.content_v2 === "string" && block.content_v2) {
        const decoded = decodeJson(block.content_v2);
        if (decoded !== null) {
          collectCreations(decoded, out);
        }
      }
    }
  }
}

/** 从 HTML 中找 data-fn-args：优先 modern-run-router-data-fn 的 r 脚本，否则第一个 */
export async function extractFnArgs(html) {
  let preferred = "";
  let fallback = "";

  const rewriter = new HTMLRewriter().on("script[data-fn-args]", {
    element(el) {
      const candidate = el.getAttribute("data-fn-args") || "";
      if (!candidate) {
        return;
      }
      if (
        el.getAttribute("data-fn-name") === "r" &&
        el.getAttribute("data-script-src") === "modern-run-router-data-fn"
      ) {
        if (!preferred) {
          preferred = candidate;
        }
      }
      if (!fallback) {
        fallback = candidate;
      }
    },
  });

  await rewriter.transform(new Response(html)).text();
  return preferred || fallback;
}

export function parseSharePayload(html) {
  return extractFnArgs(html).then((rawFnArgs) => {
    if (!rawFnArgs) {
      return { ok: false, code: 404, msg: "未找到 script[data-fn-args] 属性" };
    }
    const decodedFnArgs = decodeHtmlEntities(rawFnArgs);
    const parsed = decodeJson(decodedFnArgs);
    if (parsed === null) {
      return {
        ok: false,
        code: 422,
        msg: "data-fn-args 不是合法 JSON",
        extra: { data_fn_args_raw: rawFnArgs, data_fn_args_decoded: decodedFnArgs },
      };
    }

    const payload = Array.isArray(parsed) && parsed[2] && typeof parsed[2] === "object" ? parsed[2] : {};
    const messageList = payload?.data?.message_snapshot?.message_list ?? [];

    const allCreations = [];
    if (Array.isArray(messageList)) {
      for (const msg of messageList) {
        collectCreationsFromMessage(msg, allCreations);
      }
    }

    const images = [];
    const videos = [];
    const seenImage = new Set();
    const seenVideo = new Set();

    for (const creation of allCreations) {
      if (creation?.image && typeof creation.image === "object") {
        const rawUrl = creation.image?.image_ori_raw?.url ?? "";
        if (rawUrl && !seenImage.has(rawUrl)) {
          seenImage.add(rawUrl);
          images.push(rawUrl);
        }
      }
      if (creation?.video && typeof creation.video === "object") {
        for (const videoUrl of extractVideoUrls(creation.video)) {
          if (!seenVideo.has(videoUrl)) {
            seenVideo.add(videoUrl);
            videos.push(videoUrl);
          }
        }
      }
    }

    return {
      ok: true,
      msg:
        images.length > 0 || videos.length > 0
          ? "ok"
          : "当前分享数据仅包含水印资源，未发现可用无水印直链",
      images,
      videos,
    };
  });
}

export async function handle(request, env) {
  const url = await readInputUrl(request);
  if (!url) {
    return jsonResponse({ code: 400, msg: "缺少url参数" }, 200);
  }

  let response;
  try {
    response = await fetchWithTimeout(
      url,
      {
        method: "GET",
        redirect: "follow",
        headers: { "user-agent": UA },
      },
      10000
    );
  } catch (error) {
    const reason = error?.name === "AbortError" ? "请求超时" : String(error?.message || error);
    return jsonResponse({ code: 500, msg: `抓取失败: ${reason}` }, 200);
  }

  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    return jsonResponse({ code: 500, msg: `抓取失败: HTTP ${response.status}` }, 200);
  }

  const html = await response.text().catch(() => "");
  if (!html) {
    return jsonResponse({ code: 500, msg: "网页内容为空，抓取失败" }, 200);
  }

  const result = await parseSharePayload(html);
  if (!result.ok) {
    return jsonResponse({ code: result.code, msg: result.msg, ...(result.extra || {}) }, 200);
  }

  return jsonResponse({ code: 200, msg: result.msg, images: result.images, videos: result.videos }, 200);
}
