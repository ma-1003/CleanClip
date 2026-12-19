/** 请求参数解析：从分享文本/查询串/POST 体中取出 url */

/**
 * 从任意文本中提取首个 http(s) 链接。
 * 与源项目 douyin workers 版保持一致的宽松匹配。
 */
export function extractFirstUrl(text) {
  if (typeof text !== "string" || !text) {
    return null;
  }
  const match = text.match(
    /\bhttps?:\/\/(?:www\.|[-a-zA-Z0-9.@:%_+~#=]{1,256}\.[a-zA-Z0-9()]{1,6})\b(?:[-a-zA-Z0-9()@:%_+.~#?&/=]*)?/i
  );
  return match ? match[0] : null;
}

/**
 * PHP 风格 urldecode：'+' 还原为空格，再做百分号解码。
 */
export function phpUrlDecode(value) {
  const normalized = String(value ?? "").replace(/\+/g, " ");
  try {
    return decodeURIComponent(normalized);
  } catch {
    // 非法百分号序列时尽量宽松处理：逐段尝试
    return normalized.replace(/%([0-9a-fA-F]{2})/g, (_, hex) => {
      try {
        return decodeURIComponent("%" + hex);
      } catch {
        return "%" + hex;
      }
    });
  }
}

/**
 * 读取原始 query string 中 url= 之后的完整内容（含未编码的 & 和分享文案）。
 * 源项目多个 PHP 入口用 substr(REQUEST_URI, strpos('url=') + 4) 达到同样效果。
 */
export function extractRawUrlParam(requestUrl) {
  const qIndex = requestUrl.indexOf("?");
  if (qIndex === -1) {
    return "";
  }
  const query = requestUrl.slice(qIndex + 1);
  const pos = query.indexOf("url=");
  if (pos === -1) {
    return "";
  }
  return phpUrlDecode(query.slice(pos + 4)).trim();
}

/**
 * 统一读取入参 url：GET query（保留未编码分享文本）→ POST JSON / 表单 / 纯文本。
 */
export async function readInputUrl(request) {
  if (request.method === "GET" || request.method === "HEAD") {
    const raw = extractRawUrlParam(request.url);
    if (raw) {
      return raw;
    }
    const fromQuery = new URL(request.url).searchParams.get("url");
    return fromQuery ? fromQuery.trim() : "";
  }

  if (request.method === "POST") {
    // 原始 query 里带 url 也优先兼容
    const raw = extractRawUrlParam(request.url);
    if (raw) {
      return raw;
    }

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await request.json().catch(() => null);
      if (body && typeof body.url === "string" && body.url.trim()) {
        return body.url.trim();
      }
      return "";
    }
    if (
      contentType.includes("application/x-www-form-urlencoded") ||
      contentType.includes("multipart/form-data")
    ) {
      const form = await request.formData().catch(() => null);
      const value = form?.get("url");
      return typeof value === "string" ? value.trim() : "";
    }
    const text = await request.text().catch(() => "");
    return text.trim();
  }

  return "";
}

/** 读取 POST 体（JSON / 表单 / 纯文本），供即梦等特殊入参接口使用 */
export async function readBody(request) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const json = await request.json().catch(() => null);
    return { type: "json", value: json };
  }
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const form = await request.formData().catch(() => null);
    return { type: "form", value: form };
  }
  const text = await request.text().catch(() => "");
  return { type: "text", value: text };
}
