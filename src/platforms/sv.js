/**
 * 短视频聚合解析：一个入口自动识别平台，内部路由到对应单平台处理函数
 * 移植自 api/sv.php（免 Cookie）
 *
 * 与 PHP 版不同：不再通过 HTTP 自请求本站单平台接口，而是直接调用模块 handler，
 * 省一次公网往返，也不受 Host 头伪造 / SSRF 问题影响。
 */
import { extractFirstUrl, readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse, JSON_HEADERS } from "../lib/response.js";
import * as douyin from "./douyin.js";
import * as kuaishou from "./kuaishou.js";
import * as xiaohongshu from "./xiaohongshu.js";
import * as bilibili from "./bilibili.js";
import * as weibo from "./weibo.js";
import * as toutiao from "./toutiao.js";
import * as ppxia from "./ppxia.js";
import * as pipigx from "./pipigx.js";
import * as zuiyou from "./zuiyou.js";

const PLATFORMS = [
  { name: "douyin", keywords: ["douyin", "iesdouyin"], path: "/api/douyin", handler: douyin.handle },
  { name: "kuaishou", keywords: ["kuaishou"], path: "/api/kuaishou", handler: kuaishou.handle },
  { name: "xiaohongshu", keywords: ["xhs", "xiaohongshu"], path: "/api/xiaohongshu", handler: xiaohongshu.handle },
  { name: "bilibili", keywords: ["bilibili", "b23", "bili2233", "bili.im"], path: "/api/bilibili", handler: bilibili.handle },
  { name: "weibo", keywords: ["weibo"], path: "/api/weibo", handler: weibo.handle },
  { name: "toutiao", keywords: ["toutiao"], path: "/api/toutiao", handler: toutiao.handle },
  { name: "pipixia", keywords: ["pipix"], path: "/api/ppxia", handler: ppxia.handle },
  { name: "pipigx", keywords: ["ippzone", "pipigx"], path: "/api/pipigx", handler: pipigx.handle },
  { name: "zuiyou", keywords: ["izuiyou"], path: "/api/zuiyou", handler: zuiyou.handle },
];

export function matchPlatform(text) {
  const lower = String(text || "").toLowerCase();
  for (const platform of PLATFORMS) {
    if (platform.keywords.some((keyword) => lower.includes(keyword))) {
      return platform;
    }
  }
  return null;
}

export async function handle(request, env) {
  const input = (await readInputUrl(request)).trim();
  const shareUrl = extractFirstUrl(input);
  if (!input || !shareUrl) {
    return jsonResponse(envelope(400, "请输入有效的链接", []), 200);
  }

  const platform = matchPlatform(input);
  if (!platform) {
    return jsonResponse(envelope(201, "不支持您输入的链接平台", []), 200);
  }

  const internalUrl = new URL(`${platform.path}?url=${encodeURIComponent(shareUrl)}`, request.url);
  const internalRequest = new Request(internalUrl.toString(), {
    method: "GET",
    headers: { "user-agent": request.headers.get("user-agent") || "short-videos-workers" },
  });

  const response = await platform.handler(internalRequest, env);
  const text = await response.text();

  try {
    JSON.parse(text);
  } catch {
    return jsonResponse(envelope(500, "接口返回格式不正确", []), 200);
  }

  return new Response(text, { status: 200, headers: JSON_HEADERS });
}
