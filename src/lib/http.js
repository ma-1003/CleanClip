/** HTTP 抓取辅助：超时控制、手动跟随重定向（每跳保留自定义头） */

/**
 * 带超时的 fetch。
 * @param {string} url
 * @param {RequestInit} options
 * @param {number} timeoutMs
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 手动跟随 301/302/303/307/308。
 * Workers 的 redirect:"follow" 在跨域时会丢失 Referer/Cookie 等自定义头，
 * 防盗链与短链解析场景必须每跳重新注入请求头。
 *
 * @returns {Promise<{response: Response, url: string, redirects: number}>}
 */
export async function followRedirects(url, options = {}) {
  const {
    headers = {},
    max = 10,
    timeout = 20000,
    method: initialMethod = "GET",
    body: initialBody,
  } = options;

  let current = url;
  let method = initialMethod;
  let body = initialBody;
  let redirects = 0;

  while (true) {
    const response = await fetchWithTimeout(
      current,
      { method, headers, body, redirect: "manual" },
      timeout
    );

    const isRedirect = response.status >= 300 && response.status < 400;
    const location = response.headers.get("location");
    if (!isRedirect || !location || redirects >= max) {
      return { response, url: current, redirects };
    }

    let next;
    try {
      next = new URL(location, current).toString();
    } catch {
      return { response, url: current, redirects };
    }

    await response.body?.cancel().catch(() => {});
    current = next;
    redirects += 1;

    if (
      response.status === 303 ||
      ((response.status === 301 || response.status === 302) && method === "POST")
    ) {
      method = "GET";
      body = undefined;
    }
  }
}

/**
 * 跟随重定向并返回最终 URL；失败时返回原始 URL。
 */
export async function resolveFinalUrl(url, options = {}) {
  try {
    const { response, url: finalUrl } = await followRedirects(url, options);
    await response.body?.cancel().catch(() => {});
    return finalUrl;
  } catch {
    return url;
  }
}

/**
 * 取单跳重定向的 Location（不跟随），无重定向返回 null。
 */
export async function getRedirectLocation(url, options = {}) {
  const { headers = {}, timeout = 15000, method = "GET" } = options;
  const response = await fetchWithTimeout(
    url,
    { method, headers, redirect: "manual" },
    timeout
  );
  await response.body?.cancel().catch(() => {});
  if (response.status < 300 || response.status >= 400) {
    return null;
  }
  const location = response.headers.get("location");
  if (!location) {
    return null;
  }
  try {
    return new URL(location, url).toString();
  } catch {
    return null;
  }
}

/** 获取文本响应体；非 2xx 时返回 null */
export async function fetchText(url, options = {}) {
  const { timeout = 20000, ...rest } = options;
  const response = await fetchWithTimeout(url, rest, timeout);
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    return { response, text: null };
  }
  const text = await response.text();
  return { response, text };
}

/** 获取 JSON；解析失败返回 null */
export async function fetchJson(url, options = {}) {
  const { timeout = 20000, ...rest } = options;
  const response = await fetchWithTimeout(url, rest, timeout);
  const text = await response.text().catch(() => "");
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { response, json, text };
}
