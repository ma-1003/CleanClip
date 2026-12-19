/**
 * 今日头条去水印解析
 * 移植自 api/toutiao.php（免 Cookie）
 *
 * 注意：原 PHP 发送 "Cookie: 自行更新" 占位头，Workers fetch 不接受非 ISO-8859-1 头值，
 * 且该值本身不是有效 cookie，这里不发送 Cookie。
 */
import { fetchWithTimeout, followRedirects } from "../lib/http.js";
import { phpUrlDecode, readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const UA =
  "Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/95.0.4638.69 Safari/537.36";

async function extractId(url) {
  let location = url;
  try {
    const { response, url: finalUrl } = await followRedirects(url, {
      headers: { "user-agent": UA },
      timeout: 10000,
      max: 8,
    });
    await response.body?.cancel().catch(() => {});
    location = finalUrl;
  } catch {
    location = url;
  }
  const match = String(location).match(/\d+/);
  return match ? match[0] : null;
}

export async function handle(request, env) {
  const input = await readInputUrl(request);
  if (!input) {
    return jsonResponse(envelope(201, "url为空"), 200);
  }

  const id = await extractId(input);
  if (!id) {
    return jsonResponse(envelope(400, "无法解析视频 ID"), 200);
  }

  let response;
  try {
    response = await fetchWithTimeout(
      `https://www.toutiao.com/video/${id}`,
      { method: "GET", redirect: "follow", headers: { "user-agent": UA } },
      15000
    );
  } catch (error) {
    const reason = error?.name === "AbortError" ? "请求超时" : String(error?.message || error);
    return jsonResponse(envelope(404, `获取失败: ${reason}`), 200);
  }

  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    return jsonResponse(envelope(404, "获取失败"), 200);
  }
  const html = await response.text();

  const startStr = '<script id="RENDER_DATA" type="application/json">';
  const endStr = "</script>";
  const startPos = html.indexOf(startStr);
  if (startPos === -1) {
    return jsonResponse(envelope(404, "无法找到数据"), 200);
  }

  let jsonStr = html.slice(startPos + startStr.length);
  const endPos = jsonStr.indexOf(endStr);
  if (endPos === -1) {
    return jsonResponse(envelope(404, "无法正确提取JSON数据，未找到结束标签"), 200);
  }
  jsonStr = phpUrlDecode(jsonStr.slice(0, endPos));

  let videoInfo;
  try {
    videoInfo = JSON.parse(jsonStr);
  } catch {
    return jsonResponse(envelope(404, "JSON解析失败"), 200);
  }

  const data = videoInfo?.data;
  if (!data) {
    return jsonResponse(envelope(404, "当前分享链接已失效！"), 200);
  }

  const initial = data.initialVideo ?? {};
  const itemCell = initial.itemCell ?? {};
  const videoList = initial.videoPlayInfo?.video_list ?? [];

  return jsonResponse(
    envelope(200, "解析成功", {
      itemId: data.itemId,
      videoType: data.videoType,
      author: itemCell.userInfo?.name,
      userID: itemCell.userInfo?.userID,
      avatar: itemCell.userInfo?.avatarURL,
      description: itemCell.userInfo?.description,
      title: initial.title,
      cover: initial.coverUrl,
      url: videoList[2]?.main_url ?? videoList[1]?.main_url,
      music: itemCell.videoAbility?.music,
    }),
    200
  );
}
