import test from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv } from "node:crypto";

import worker from "../src/index.js";
import { extractFirstUrl, extractRawUrlParam, phpUrlDecode } from "../src/lib/input.js";
import {
  formatSizeLabel,
  normalizeCreateTime,
  formatPublishTime,
  formatHms,
  decodeHtmlEntities,
} from "../src/lib/text.js";
import {
  sanitizeVideoUrl,
  isWatermarkedVideoUrl,
  extractVideoUrls,
  collectCreations,
} from "../src/platforms/doubao-chat.js";
import { extractItemIdFromUrl } from "../src/platforms/jimeng.js";
import { md5Hex, aesEcbPkcs7Hex } from "../src/platforms/netease.js";
import { matchPlatform } from "../src/platforms/sv.js";
import { formatPost } from "../src/platforms/pipigx.js";

test("input: extractFirstUrl from share text", () => {
  assert.equal(
    extractFirstUrl("7.79 复制打开抖音 https://v.douyin.com/iRNBho6/ 看看"),
    "https://v.douyin.com/iRNBho6/"
  );
  assert.equal(extractFirstUrl("no link here"), null);
});

test("input: extractRawUrlParam keeps unencoded & and decodes plus", () => {
  assert.equal(
    extractRawUrlParam("https://w.example/api/douyin?url=https%3A%2F%2Fv.douyin.com%2Fabc%2F%3Fa%3D1%26b%3D2"),
    "https://v.douyin.com/abc/?a=1&b=2"
  );
  assert.equal(
    extractRawUrlParam("https://w.example/api/douyin?url=copy+https://v.douyin.com/abc/?a=1&b=2"),
    "copy https://v.douyin.com/abc/?a=1&b=2"
  );
  assert.equal(phpUrlDecode("%E4%BD%A0%E5%A5%BD"), "你好");
});

test("text: formatSizeLabel", () => {
  assert.equal(formatSizeLabel(0), "");
  assert.equal(formatSizeLabel(500), "500B");
  assert.equal(formatSizeLabel(1024), "1KB");
  assert.equal(formatSizeLabel(1823456), "1.74MB");
});

test("text: normalizeCreateTime", () => {
  assert.equal(normalizeCreateTime(1766503530), 1766503530);
  assert.equal(normalizeCreateTime(1766503530000), 1766503530);
  assert.equal(normalizeCreateTime(123), 0);
  assert.equal(normalizeCreateTime("bad"), 0);
});

test("text: formatPublishTime and formatHms", () => {
  assert.equal(formatPublishTime(0), "");
  assert.match(formatPublishTime(1700000000), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  assert.equal(formatHms(59), "00:00:59");
  assert.equal(formatHms(3661), "01:01:01");
  assert.equal(formatHms(-5), "00:00:00");
});

test("text: decodeHtmlEntities", () => {
  assert.equal(
    decodeHtmlEntities("&quot;a&quot; &amp; &#39;b&#39; &#x4F60;"),
    '"a" & \'b\' 你'
  );
});

test("doubao-chat: sanitizeVideoUrl / watermark filter", () => {
  assert.equal(
    sanitizeVideoUrl("https://v.example.com/a.mp4?lr=1&logo_type=x&download=1&sig=abc"),
    "https://v.example.com/a.mp4?sig=abc"
  );
  assert.equal(isWatermarkedVideoUrl("https://x/video_gen_watermark/a.mp4"), true);
  assert.equal(isWatermarkedVideoUrl("https://x/a.mp4"), false);
});

test("doubao-chat: extractVideoUrls decodes base64 video_model", () => {
  const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
  const video = {
    download_url: "https://v.example.com/d.mp4?download=1&k=v",
    video_model: JSON.stringify({
      video_list: [
        {
          main_url: b64("https://v.example.com/a.mp4?lr=1&sig=abc"),
          backup_url_1: b64("https://v.example.com/video_gen_watermark/wm.mp4"),
        },
      ],
    }),
  };
  assert.deepEqual(extractVideoUrls(video), [
    "https://v.example.com/d.mp4?k=v",
    "https://v.example.com/a.mp4?sig=abc",
  ]);
});

test("doubao-chat: collectCreations walks nested creation_block", () => {
  const out = [];
  collectCreations(
    { creation_block: { creations: [{ image: { image_ori_raw: { url: "https://img/1" } } }] } },
    out
  );
  // 与 PHP 版一致：creation_block 与递归到其 creations 各收集一次，后续按 URL 去重
  assert.equal(out.length, 2);
  assert.ok(out.every((c) => c.image?.image_ori_raw?.url === "https://img/1"));
});

test("jimeng: extractItemIdFromUrl", async () => {
  assert.equal(await extractItemIdFromUrl("1234567890123456"), "1234567890123456");
  assert.equal(
    await extractItemIdFromUrl("https://jimeng.jianying.com/ai-tool/video/9876543210123456"),
    "9876543210123456"
  );
  assert.equal(
    await extractItemIdFromUrl("https://jimeng.jianying.com/share?item_id=1112223334445556"),
    "1112223334445556"
  );
  assert.equal(await extractItemIdFromUrl("https://example.com/no-id"), null);
});

test("netease: md5 and aes-128-ecb helpers", () => {
  assert.equal(md5Hex("abc"), "900150983cd24fb0d6963f7d28e17f72");
  const hex = aesEcbPkcs7Hex("hello world", "e82ckenh8dichen8");
  assert.equal(hex.length % 32, 0);
  const decipher = createDecipheriv("aes-128-ecb", Buffer.from("e82ckenh8dichen8", "utf8"), null);
  const plain = Buffer.concat([decipher.update(Buffer.from(hex, "hex")), decipher.final()]).toString("utf8");
  assert.equal(plain, "hello world");
});

test("pipigx: formatPost handles object-keyed videos map", () => {
  const data = formatPost({
    content: "西游话事人",
    videos: { "2331225302": { thumb: 2331225302, url: "http://v.example/1" } },
  });
  assert.deepEqual(data, {
    title: "西游话事人",
    cover: "https://file.ippzone.com/img/frame/id/2331225302",
    video: "http://v.example/1",
  });

  const withCoverUrls = formatPost({
    content: "x",
    videos: {
      "1": {
        thumb: -1963741994,
        cover_urls: ["http://bd-file.ippzone.com/img/frame/id/1?w=540&delogo=0"],
        url: "http://v.example/2",
      },
    },
  });
  assert.equal(withCoverUrls.cover, "http://bd-file.ippzone.com/img/frame/id/1?w=540&delogo=0");
});

test("sv: matchPlatform keywords", () => {
  assert.equal(matchPlatform("https://v.douyin.com/abc/").name, "douyin");
  assert.equal(matchPlatform("https://xhslink.com/a/b").name, "xiaohongshu");
  assert.equal(matchPlatform("https://b23.tv/abc").name, "bilibili");
  assert.equal(matchPlatform("https://v.izuiyou.com/x").name, "zuiyou");
  assert.equal(matchPlatform("https://h5.pipix.com/item/1").name, "pipixia");
  assert.equal(matchPlatform("https://unknown.example/x"), null);
});

test("router: index, 404, OPTIONS, validation paths", async () => {
  const root = await worker.fetch(new Request("https://w.example/"), {}, {});
  assert.equal(root.status, 200);
  const info = await root.json();
  for (const path of [
    "/api/douyin",
    "/api/proxy",
    "/api/sv",
    "/api/jimeng",
    "/api/doubao/duihua",
    "/api/pipigx",
    "/api/ppxia",
    "/api/zuiyou",
    "/api/toutiao",
    "/api/weibo",
    "/api/bilibili",
    "/api/kuaishou",
    "/api/xiaohongshu",
    "/api/netease",
  ]) {
    assert.ok(info.routes.includes(path), `missing route ${path}`);
  }

  const missing = await worker.fetch(new Request("https://w.example/nope"), {}, {});
  assert.equal(missing.status, 404);

  const preflight = await worker.fetch(new Request("https://w.example/api/douyin", { method: "OPTIONS" }), {}, {});
  assert.equal(preflight.status, 204);

  // 浏览器访问根路径返回前端页面
  const page = await worker.fetch(
    new Request("https://w.example/", { headers: { accept: "text/html,application/xhtml+xml" } }),
    {},
    {}
  );
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-type") || "", /text\/html/);
  const html = await page.text();
  assert.match(html, /CleanClip/);
  assert.match(html, /\/api\/proxy/);
  assert.match(html, /id="urlInput"/);

  // curl / API 客户端访问根路径仍返回 JSON 路由表
  const rootJson = await worker.fetch(new Request("https://w.example/", { headers: { accept: "application/json" } }), {}, {});
  assert.match(rootJson.headers.get("content-type") || "", /application\/json/);

  const favicon = await worker.fetch(new Request("https://w.example/favicon.ico"), {}, {});
  assert.equal(favicon.status, 204);

  const douyinNoUrl = await worker.fetch(new Request("https://w.example/api/douyin"), {}, {});
  assert.equal(douyinNoUrl.status, 200);
  assert.equal((await douyinNoUrl.json()).code, 400);

  const jimengNoId = await worker.fetch(new Request("https://w.example/api/jimeng"), {}, {});
  assert.equal(jimengNoId.status, 400);

  const neteaseNoParams = await worker.fetch(new Request("https://w.example/api/netease"), {}, {});
  assert.equal(neteaseNoParams.status, 400);

  const svBad = await worker.fetch(new Request("https://w.example/api/sv"), {}, {});
  assert.equal(svBad.status, 200);
  assert.equal((await svBad.json()).code, 400);
});
