/**
 * 哔哩哔哩作品视频 & 合集解析
 * 移植自 api/bilibili/BilibiliParser.php（免 Cookie，可选 BILI_COOKIE 提升清晰度）
 */
import { followRedirects } from "../lib/http.js";
import { extractFirstUrl, readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";
import { formatHms } from "../lib/text.js";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.81 Safari/537.36";

function randomBuvid3() {
  const bytes = new Uint8Array(4 + 2 + 2 + 2 + 6);
  crypto.getRandomValues(bytes);
  const hex = (slice) =>
    Array.from(slice, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const u16 = (offset) => ((bytes[offset] << 8) | bytes[offset + 1]) & 0xffff;
  return `${hex(bytes.slice(0, 4))}-${u16(4).toString(16).toUpperCase().padStart(4, "0")}-${u16(6).toString(16).toUpperCase().padStart(4, "0")}-${u16(8).toString(16).toUpperCase().padStart(4, "0")}-${hex(bytes.slice(10, 16))}infoc`;
}

function ensureBuvidCookie(cookie) {
  const base = String(cookie || "").trim().replace(/^[;\s]+|[;\s]+$/g, "");
  if (/(?:^|;)\s*buvid3=/i.test(base)) {
    return base;
  }
  return `${base ? `${base}; ` : ""}buvid3=${randomBuvid3()}`;
}

function isRiskResponse(body) {
  try {
    const payload = JSON.parse(body);
    const code = Number(payload?.code ?? 0);
    return code === -352 || code === -412;
  } catch {
    return false;
  }
}

async function httpRequest(url, cookie = "", accept = "application/json,text/plain,*/*") {
  const headers = {
    accept,
    referer: "https://www.bilibili.com/",
    origin: "https://www.bilibili.com",
    "user-agent": UA,
  };
  if (cookie) {
    headers.cookie = cookie;
  }

  try {
    const { response, url: finalUrl } = await followRedirects(url, {
      headers,
      timeout: 15000,
      max: 5,
    });
    const body = await response.text().catch(() => "");
    return { status: response.status, body, url: finalUrl };
  } catch {
    return { status: 0, body: "", url };
  }
}

async function realBuvidCookie(baseCookie) {
  const response = await httpRequest(
    "https://api.bilibili.com/x/frontend/finger/spi",
    "",
    "application/json,text/plain,*/*"
  );
  let payload;
  try {
    payload = JSON.parse(response.body);
  } catch {
    return "";
  }
  const data = payload?.data && typeof payload.data === "object" ? payload.data : {};
  const buvid3 = String(data.b_3 ?? "").trim();
  const buvid4 = String(data.b_4 ?? "").trim();
  if (!buvid3) {
    return "";
  }
  const base = String(baseCookie || "")
    .replace(/(?:^|;)\s*buvid[34]=[^;]*/gi, "")
    .trim()
    .replace(/^[;\s]+|[;\s]+$/g, "");
  return `${base ? `${base}; ` : ""}buvid3=${buvid3}; buvid4=${buvid4}`;
}

async function requestWithRiskRetry(url, baseCookie) {
  const cookie = ensureBuvidCookie(baseCookie);
  let response = await httpRequest(url, cookie);
  if (response.status === 412 || isRiskResponse(response.body)) {
    const realCookie = await realBuvidCookie(cookie).catch(() => "");
    if (realCookie) {
      response = await httpRequest(url, realCookie);
    }
  }
  return response;
}

function cleanUrlParameters(raw) {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return raw;
  }
  const host = parsed.host.replace(/^.*@/, "");
  let path = parsed.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // keep raw path
  }
  path = path.replace(/\/+$/, "");
  let fragment = "";
  if (parsed.hash) {
    try {
      fragment = "#" + decodeURIComponent(parsed.hash.slice(1));
    } catch {
      fragment = parsed.hash;
    }
  }
  return `${parsed.protocol}//${host}${path}${fragment}`;
}

async function resolveShortUrl(url) {
  return httpRequest(url, "", "text/html,application/xhtml+xml,*/*;q=0.8");
}

async function extractBvid(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  let bvid = "";

  if (["b23.tv", "bili2233.cn", "bili.im"].includes(host)) {
    const resolved = await resolveShortUrl(rawUrl);
    const redirectUrl = resolved.url || rawUrl;
    let rp;
    try {
      rp = new URL(redirectUrl);
    } catch {
      rp = null;
    }
    bvid = rp ? decodeURIComponent(rp.pathname).replace(/\/+$/, "") : "";
    if (!bvid.includes("/video/") && resolved.body) {
      const match = resolved.body.match(/BV[0-9A-Za-z]{10}/);
      if (match) {
        bvid = match[0];
      }
    }
  } else if (host === "www.bilibili.com" || host === "m.bilibili.com") {
    try {
      bvid = decodeURIComponent(parsed.pathname);
    } catch {
      bvid = parsed.pathname;
    }
  } else {
    return null;
  }

  if (!bvid.includes("/video/") && !/^(?:BV[0-9A-Za-z]+|av\d+)$/i.test(bvid)) {
    return null;
  }
  return bvid.replace("/video/", "");
}

export async function handle(request, env) {
  const input = await readInputUrl(request);
  if (!input) {
    return jsonResponse(envelope(201, "链接不能为空！"), 200);
  }

  const url = extractFirstUrl(input) || input;
  const bvid = await extractBvid(cleanUrlParameters(url));
  if (!bvid) {
    return jsonResponse(envelope(-1, "视频链接好像不太对！"), 200);
  }

  const baseCookie = env?.BILI_COOKIE || "";
  const viewRes = await requestWithRiskRetry(
    `https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`,
    baseCookie
  );
  let viewData;
  try {
    viewData = JSON.parse(viewRes.body);
  } catch {
    viewData = null;
  }

  if (Number(viewData?.code ?? -1) !== 0) {
    return jsonResponse(envelope(0, "解析失败！"), 200);
  }

  const pages = viewData?.data?.pages ?? [];
  const bilijson = [];

  for (let index = 0; index < pages.length; index += 1) {
    const page = pages[index];
    const cid = page.cid;
    const playApiUrl = `https://api.bilibili.com/x/player/playurl?otype=json&fnver=0&fnval=3&player=3&qn=112&bvid=${bvid}&cid=${cid}&platform=html5&high_quality=1`;
    const playRes = await requestWithRiskRetry(playApiUrl, baseCookie);
    let playData;
    try {
      playData = JSON.parse(playRes.body);
    } catch {
      playData = null;
    }

    let videoUrl = "";
    const rawUrl = playData?.data?.durl?.[0]?.url;
    if (typeof rawUrl === "string" && rawUrl) {
      videoUrl = rawUrl.replace(/^https?:\/\/[^/]+\//, "https://upos-sz-mirrorhw.bilivideo.com/");
    }

    bilijson.push({
      title: page.part,
      duration: page.duration,
      durationFormat: formatHms(page.duration - 1),
      accept: playData?.data?.accept_description ?? [],
      url: videoUrl,
      index: index + 1,
    });
  }

  const owner = viewData?.data?.owner ?? {};
  return jsonResponse(
    {
      code: 200,
      msg: "解析成功！",
      data: {
        title: viewData?.data?.title,
        cover: viewData?.data?.pic,
        auther: owner.name,
        avatar: owner.face,
        description: viewData?.data?.desc,
        url: bilijson[0]?.url ?? "",
        user: {
          name: owner.name,
          user_img: owner.face,
        },
        videos: bilijson,
        totalVideos: bilijson.length,
      },
    },
    200
  );
}
