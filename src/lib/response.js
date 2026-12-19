/** 通用响应头与 JSON 输出辅助 */

export const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "Content-Type",
};

export const JSON_HEADERS = {
  ...CORS_HEADERS,
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-cache, no-store, must-revalidate",
};

/** 统一信封 { code, msg, data } */
export function envelope(code, msg, data = []) {
  return { code, msg, data };
}

/**
 * 输出 JSON 响应。
 * @param {unknown} payload
 * @param {number} status HTTP 状态码
 * @param {Record<string,string>} [headers]
 */
export function jsonResponse(payload, status = 200, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

/** 统一信封 + 默认状态码规则（>=500 用 500，其余 200） */
export function envelopeResponse(code, msg, data = []) {
  return jsonResponse(envelope(code, msg, data), code >= 500 ? 500 : 200);
}

/** CORS 预检响应 */
export function preflightResponse() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
