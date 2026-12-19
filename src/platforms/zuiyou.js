/**
 * 最右解析
 * 移植自 api/zuiyou.php（免 Cookie）
 */
import { fetchWithTimeout, getRedirectLocation } from "../lib/http.js";
import { extractFirstUrl, readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36";
const API_URL = "https://share.xiaochuankeji.cn/planck/share/post/detail_h5";

function getParamFromUrl(url, param) {
  try {
    const value = new URL(url).searchParams.get(param);
    return value || null;
  } catch {
    return null;
  }
}

async function getRedirectUrl(url) {
  const headers = { "user-agent": UA };
  let location = null;
  try {
    location = await getRedirectLocation(url, { method: "HEAD", headers, timeout: 12000 });
  } catch {
    location = null;
  }
  if (!location) {
    try {
      location = await getRedirectLocation(url, { method: "GET", headers, timeout: 12000 });
    } catch {
      location = null;
    }
  }
  return location || url;
}

async function getParamFromUrlWithRedirect(url, param) {
  const direct = getParamFromUrl(url, param);
  if (direct) {
    return direct;
  }
  const redirected = await getRedirectUrl(url);
  if (redirected && redirected !== url) {
    return getParamFromUrl(redirected, param) || null;
  }
  return null;
}

export async function handle(request, env) {
  const input = (await readInputUrl(request)).trim();
  if (!input) {
    return jsonResponse(envelope(201, "请输入url"), 200);
  }

  const url = extractFirstUrl(input) || input;
  try {
    new URL(url);
  } catch {
    return jsonResponse(envelope(201, "请输入有效的URL"), 200);
  }

  const pid = await getParamFromUrlWithRedirect(url, "pid");
  if (!pid) {
    return jsonResponse(envelope(201, "找不到有效的pid参数（包括重定向后）"), 200);
  }

  let response;
  try {
    response = await fetchWithTimeout(
      API_URL,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          "user-agent": UA,
        },
        body: JSON.stringify({ pid: Number(pid), h_av: "5.2.13.011" }),
      },
      20000
    );
  } catch (error) {
    const reason = error?.name === "AbortError" ? "请求超时" : String(error?.message || error);
    return jsonResponse(envelope(500, `API请求失败: ${reason}`), 200);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    return jsonResponse(envelope(500, "API响应解析失败"), 200);
  }

  const post = data?.data?.post ?? {};
  const member = post.member ?? {};
  const videos = post.videos ?? {};
  const imgs = post.imgs?.[0] ?? {};
  const vid = imgs.id;
  if (!vid) {
    return jsonResponse(envelope(201, "找不到有效的vid参数（包括重定向后）"), 200);
  }

  return jsonResponse(
    envelope(200, "请求成功", {
      author: member.name ?? null,
      avatar: member.avatar_urls?.origin?.urls?.[0] ?? null,
      title: post.content ?? null,
      // 上游封面可能是 http 或协议相对地址，统一转 https 便于前端直接加载
      cover: imgs.urls?.["540_webp"]?.urls?.[0]
        ? String(imgs.urls["540_webp"].urls[0]).replace(/^http:\/\//i, "https://").replace(/^\/\//, "https://")
        : null,
      url: videos[vid]?.url ?? null,
    }),
    200
  );
}
