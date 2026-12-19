import { CORS_HEADERS, jsonResponse, preflightResponse } from "./lib/response.js";
import * as douyin from "./platforms/douyin.js";
import * as proxy from "./platforms/proxy.js";
import * as jimeng from "./platforms/jimeng.js";
import * as doubaoChat from "./platforms/doubao-chat.js";
import * as pipigx from "./platforms/pipigx.js";
import * as ppxia from "./platforms/ppxia.js";
import * as zuiyou from "./platforms/zuiyou.js";
import * as toutiao from "./platforms/toutiao.js";
import * as weibo from "./platforms/weibo.js";
import * as bilibili from "./platforms/bilibili.js";
import * as kuaishou from "./platforms/kuaishou.js";
import * as xiaohongshu from "./platforms/xiaohongshu.js";
import * as netease from "./platforms/netease.js";
import * as sv from "./platforms/sv.js";
import { PAGE_HTML } from "./web/page.js";

/**
 * 路由表：路径 -> 处理函数 (request, env, ctx) => Response
 * 每接入一个平台，在此登记一条。
 */
const ROUTES = new Map([
  ["/api/douyin", douyin.handle],
  ["/api/proxy", proxy.handle],
  ["/api/jimeng", jimeng.handle],
  ["/api/doubao/duihua", doubaoChat.handle],
  ["/api/pipigx", pipigx.handle],
  ["/api/ppxia", ppxia.handle],
  ["/api/zuiyou", zuiyou.handle],
  ["/api/toutiao", toutiao.handle],
  ["/api/weibo", weibo.handle],
  ["/api/bilibili", bilibili.handle],
  ["/api/kuaishou", kuaishou.handle],
  ["/api/xiaohongshu", xiaohongshu.handle],
  ["/api/netease", netease.handle],
  ["/api/wyy", netease.handle],
  ["/api/sv", sv.handle],
]);

function normalizePath(pathname) {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.replace(/\/+$/, "");
  }
  return pathname;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return preflightResponse();
    }

    const url = new URL(request.url);
    const path = normalizePath(url.pathname);

    if (path === "/" || path === "/web" || path === "/ui") {
      // 浏览器访问（Accept 含 text/html）返回单页前端；curl / API 调用仍返回 JSON 路由表
      const accept = request.headers.get("accept") || "";
      if (request.method === "GET" && accept.includes("text/html")) {
        return new Response(PAGE_HTML, {
          status: 200,
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "public, max-age=300",
            "referrer-policy": "no-referrer",
          },
        });
      }
      if (path !== "/") {
        return jsonResponse({ code: 404, msg: "接口不存在", data: [] }, 404);
      }
      return jsonResponse(
        {
          name: "short-videos-api",
          routes: [...ROUTES.keys()].sort(),
        },
        200,
        { "cache-control": "public, max-age=300" }
      );
    }

    if (path === "/api") {
      return jsonResponse(
        {
          name: "short-videos-api",
          routes: [...ROUTES.keys()].sort(),
        },
        200,
        { "cache-control": "public, max-age=300" }
      );
    }

    if (path === "/favicon.ico") {
      return new Response(null, { status: 204 });
    }

    const handler = ROUTES.get(path);
    if (!handler) {
      return jsonResponse({ code: 404, msg: "接口不存在", data: [] }, 404);
    }

    try {
      return await handler(request, env, ctx);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error || "unknown");
      return jsonResponse(
        { code: 500, msg: `服务异常：${message}`, data: [] },
        500,
        CORS_HEADERS
      );
    }
  },
};
