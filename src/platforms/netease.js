/**
 * 网易云音乐解析
 * 移植自 api/wyy.py（Flask + requests + AES-ECB）到 Workers fetch
 *
 * 使用 nodejs_compat 提供的 node:crypto 做 md5 与 aes-128-ecb。
 * 免登录（MUSIC_U 为空）；需要登录态可设置 NETEASE_COOKIE 环境变量覆盖。
 */
import { createCipheriv, createHash } from "node:crypto";
import { fetchWithTimeout, getRedirectLocation } from "../lib/http.js";
import { jsonResponse } from "../lib/response.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154";
const API_URL = "https://interface3.music.163.com/eapi/song/enhance/player/url/v1";
const AES_KEY = "e82ckenh8dichen8";

const LEVELS = {
  standard: "标准音质",
  exhigh: "极高音质",
  lossless: "无损音质",
  hires: "Hires音质",
  sky: "沉浸环绕声",
  jyeffect: "高清环绕声",
  jymaster: "超清母带",
};

export function md5Hex(text) {
  return createHash("md5").update(text, "utf8").digest("hex");
}

/** AES-128-ECB + PKCS7，返回小写 hex（与 Python cryptography 默认填充一致） */
export function aesEcbPkcs7Hex(text, key) {
  const cipher = createCipheriv("aes-128-ecb", Buffer.from(key, "utf8"), null);
  return Buffer.concat([cipher.update(text, "utf8"), cipher.final()]).toString("hex");
}

function buildCookieHeader(env) {
  const cookie = {
    MUSIC_U: env?.NETEASE_COOKIE || "",
    os: "pc",
    appver: "8.9.75",
    osver: "",
    deviceId: "pyncm!",
  };
  return Object.entries(cookie)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

function musicLevel(value) {
  return LEVELS[value] || "未知音质";
}

function formatSize(value) {
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let size = 1024.0;
  let current = Number(value) || 0;
  for (const unit of units) {
    if (current / size < 1) {
      return `${current.toFixed(2)}${unit}`;
    }
    current /= size;
  }
  return current;
}

async function resolveSongId(input) {
  let ids = String(input ?? "").trim();
  if (ids.includes("163cn.tv")) {
    try {
      const location = await getRedirectLocation(ids, { timeout: 15000 });
      if (location) {
        ids = location;
      }
    } catch {
      // keep original input
    }
  }
  if (ids.includes("music.163.com")) {
    const index = ids.indexOf("id=") + 3;
    if (index >= 3) {
      ids = ids.slice(index).split("&")[0];
    }
  }
  return ids;
}

async function urlV1(id, level, cookieHeader) {
  const config = {
    os: "pc",
    appver: "",
    osver: "",
    deviceId: "pyncm!",
    requestId: String(Math.floor(20000000 + Math.random() * 10000000)),
  };

  const payload = {
    ids: [id],
    level,
    encodeType: "flac",
    header: JSON.stringify(config),
  };
  if (level === "sky") {
    payload.immerseType = "c51";
  }

  const url2 = new URL(API_URL).pathname.replace("/eapi/", "/api/");
  const payloadJson = JSON.stringify(payload);
  const digest = md5Hex(`nobody${url2}use${payloadJson}md5forencrypt`);
  const params = `${url2}-36cd479b6b5-${payloadJson}-36cd479b6b5-${digest}`;
  const encrypted = aesEcbPkcs7Hex(params, AES_KEY);

  const response = await fetchWithTimeout(
    API_URL,
    {
      method: "POST",
      headers: {
        "user-agent": UA,
        referer: "",
        "content-type": "application/x-www-form-urlencoded",
        cookie: cookieHeader,
      },
      body: `params=${encrypted}`,
    },
    20000
  );
  return response.json();
}

async function nameV1(id) {
  const response = await fetchWithTimeout(
    "https://interface3.music.163.com/api/v3/song/detail",
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: `c=${encodeURIComponent(JSON.stringify([{ id, v: 0 }]))}`,
    },
    20000
  );
  return response.json();
}

async function lyricV1(id, cookieHeader) {
  const body = new URLSearchParams({
    id: String(id),
    cp: "false",
    tv: "0",
    lv: "0",
    rv: "0",
    kv: "0",
    yv: "0",
    ytv: "0",
    yrv: "0",
  });
  const response = await fetchWithTimeout(
    "https://interface3.music.163.com/api/song/lyric",
    {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        cookie: cookieHeader,
      },
      body: body.toString(),
    },
    20000
  );
  return response.json();
}

async function readParams(request) {
  const url = new URL(request.url);
  const params = {
    ids: url.searchParams.get("ids"),
    url: url.searchParams.get("url"),
    level: url.searchParams.get("level"),
    type: url.searchParams.get("type"),
  };

  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await request.json().catch(() => ({}));
      for (const key of ["ids", "url", "level", "type"]) {
        if (params[key] == null && body?.[key] != null) {
          params[key] = String(body[key]);
        }
      }
    } else if (
      contentType.includes("application/x-www-form-urlencoded") ||
      contentType.includes("multipart/form-data")
    ) {
      const form = await request.formData().catch(() => null);
      if (form) {
        for (const key of ["ids", "url", "level", "type"]) {
          const value = form.get(key);
          if (params[key] == null && typeof value === "string") {
            params[key] = value;
          }
        }
      }
    }
  }
  return params;
}

export async function handle(request, env) {
  const { ids, url, level, type } = await readParams(request);

  if (!ids && !url) {
    return jsonResponse({ error: "必须提供 ids 或 url 参数" }, 400);
  }
  if (level === null || level === undefined) {
    return jsonResponse({ error: "level参数为空" }, 400);
  }
  if (type === null || type === undefined) {
    return jsonResponse({ error: "type参数为空" }, 400);
  }

  const cookieHeader = buildCookieHeader(env);
  const songId = await resolveSongId(ids || url);

  let urlv1;
  try {
    urlv1 = await urlV1(songId, level, cookieHeader);
  } catch (error) {
    const reason = error?.name === "AbortError" ? "请求超时" : String(error?.message || error);
    return jsonResponse({ status: 500, msg: `上游请求失败: ${reason}` }, 500);
  }

  const first = urlv1?.data?.[0];
  if (!first) {
    return jsonResponse({ status: 400, msg: "信息获取不完整！" }, 400);
  }

  const [namev1, lyricv1] = await Promise.all([
    nameV1(first.id).catch(() => null),
    lyricV1(first.id, cookieHeader).catch(() => null),
  ]);

  if (!first.url) {
    return jsonResponse({ status: 400, msg: "信息获取不完整！" }, 400);
  }

  if (!namev1?.songs?.length) {
    return jsonResponse({ status: 400, msg: "信息获取不完整！" }, 400);
  }

  const songUrl = first.url;
  const song = namev1.songs[0];
  const songName = song.name;
  const songPicUrl = song?.al?.picUrl;
  const songAlName = song?.al?.name;
  const artistNames = [];
  for (const s of namev1.songs) {
    const arList = s.ar || [];
    if (arList.length > 0) {
      artistNames.push(arList.map((ar) => ar.name).join("/"));
    }
  }
  const songArName = artistNames.join(", ");

  if (type === "text") {
    const text =
      "歌曲名称：" +
      songName +
      "<br>歌曲图片：" +
      songPicUrl +
      "<br>歌手：" +
      songArName +
      "<br>歌曲专辑：" +
      songAlName +
      "<br>歌曲音质：" +
      musicLevel(first.level) +
      "<br>歌曲大小：" +
      formatSize(first.size) +
      "<br>音乐地址：" +
      songUrl;
    return new Response(text, {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }

  if (type === "down") {
    return new Response(null, { status: 302, headers: { location: songUrl } });
  }

  if (type === "json") {
    return jsonResponse({
      status: 200,
      name: songName,
      pic: songPicUrl,
      ar_name: songArName,
      al_name: songAlName,
      level: musicLevel(first.level),
      size: formatSize(first.size),
      url: songUrl.replace("http://", "https://"),
      lyric: lyricv1?.lrc?.lyric ?? null,
      tlyric: lyricv1?.tlyric?.lyric ?? null,
    });
  }

  return jsonResponse({ status: 400, msg: "解析失败！请检查参数是否完整！" }, 400);
}
