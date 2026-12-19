/**
 * 皮皮搞笑去水印解析
 * 移植自 api/pipigx.php（免 Cookie）
 */
import { fetchWithTimeout } from "../lib/http.js";
import { extractFirstUrl, readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const API_URL = "https://h5.pipigx.com/ppapi/share/fetch_content";

function extractParamsFromUrl(input) {
  const first = extractFirstUrl(input) || input;
  try {
    const parsed = new URL(first);
    const pid = parsed.searchParams.get("pid");
    const mid = parsed.searchParams.get("mid");
    if (pid !== null && mid !== null) {
      return { pid, mid };
    }
  } catch {
    // fall through to regex
  }
  const pidMatch = input.match(/[?&]pid=([^&\s]+)/);
  const midMatch = input.match(/[?&]mid=([^&\s]+)/);
  if (pidMatch && midMatch) {
    return { pid: pidMatch[1], mid: midMatch[1] };
  }
  return null;
}

/** 从上游 data.post 提取结果；videos 可能是数组，也可能是以视频 id 为 key 的对象 */
export function formatPost(json) {
  const rawVideos = json?.videos;
  const videos = Array.isArray(rawVideos)
    ? rawVideos.filter((v) => v && typeof v === "object")
    : rawVideos && typeof rawVideos === "object"
      ? Object.values(rawVideos).filter((v) => v && typeof v === "object")
      : [];
  const first = videos[0];
  // thumb 可能是负数导致封面 404，优先用 cover_urls[0]，没有时回退旧拼接方式
  const cover =
    first?.cover_urls?.[0] || `https://file.ippzone.com/img/frame/id/${first?.thumb ?? ""}`;
  return {
    title: json?.content,
    cover,
    video: first?.url,
  };
}

export async function handle(request, env) {
  const input = await readInputUrl(request);
  if (!input) {
    return jsonResponse(envelope(400, "未提供 url 参数"), 400);
  }

  const params = extractParamsFromUrl(input);
  if (!params) {
    return jsonResponse(envelope(400, "提取参数出错"), 400);
  }

  const payload = {
    pid: Number(params.pid),
    mid: Number(params.mid),
    type: "post",
  };

  let response;
  try {
    response = await fetchWithTimeout(
      API_URL,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      },
      20000
    );
  } catch (error) {
    const reason = error?.name === "AbortError" ? "请求超时" : String(error?.message || error);
    return jsonResponse(envelope(500, `请求发生错误: ${reason}`), 500);
  }

  if (response.status >= 400) {
    await response.body?.cancel().catch(() => {});
    return jsonResponse(
      envelope(response.status, `HTTP 错误发生: HTTP 状态码 ${response.status}`),
      response.status
    );
  }

  let decoded;
  try {
    decoded = await response.json();
  } catch {
    return jsonResponse(envelope(500, "响应内容不是有效的 JSON 数据"), 500);
  }

  if (!decoded?.data?.post) {
    return jsonResponse(envelope(500, "响应中缺少 data.post 字段"), 500);
  }

  return jsonResponse(envelope(200, "解析成功", formatPost(decoded.data.post)), 200);
}
