/**
 * 皮皮虾去水印解析
 * 移植自 api/ppxia.php（免 Cookie）
 */
import { resolveFinalUrl, fetchWithTimeout } from "../lib/http.js";
import { readInputUrl } from "../lib/input.js";
import { envelope, jsonResponse } from "../lib/response.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36";

async function pipixia(shareUrl) {
  const finalUrl = await resolveFinalUrl(shareUrl, {
    method: "HEAD",
    timeout: 10000,
    max: 10,
    headers: { "user-agent": UA },
  });

  const match = finalUrl.match(/item\/(.*)\?/);
  if (!match || !match[1]) {
    return envelope(404, "无法从 URL 中提取视频 ID");
  }
  const id = match[1];

  const apiUrl = `https://h5.pipix.com/bds/cell/cell_h5_comment/?count=5&aid=1319&app_name=super&cell_id=${id}`;

  let response;
  try {
    response = await fetchWithTimeout(
      apiUrl,
      { method: "GET", redirect: "follow", headers: { "user-agent": UA } },
      10000
    );
  } catch (error) {
    const reason = error?.name === "AbortError" ? "请求超时" : String(error?.message || error);
    return envelope(404, `解析过程中出现错误: ${reason}`);
  }

  let arr;
  try {
    arr = await response.json();
  } catch {
    return envelope(404, "JSON 解析失败");
  }

  const item = arr?.data?.cell_comments?.[1]?.comment_info?.item;
  if (!item) {
    return envelope(404, "解析失败，未找到所需数据");
  }

  const videoUrl = item?.video?.video_high?.url_list?.[0]?.url ?? null;
  const imgurl = [];
  const multiImage = item?.note?.multi_image;
  if (Array.isArray(multiImage)) {
    for (const img of multiImage) {
      const url = img?.url_list?.[0]?.url;
      if (url) {
        imgurl.push(url);
      }
    }
  }

  return envelope(200, "解析成功", {
    author: item?.author?.name ?? null,
    avatar: item?.author?.avatar?.download_list?.[0]?.url ?? null,
    title: item?.content ?? null,
    cover: item?.cover?.url_list?.[0]?.url ?? null,
    url: videoUrl,
    imgurl,
  });
}

export async function handle(request, env) {
  const url = await readInputUrl(request);
  if (!url) {
    return jsonResponse(envelope(201, "链接不能为空！"), 200);
  }
  const result = await pipixia(url);
  return jsonResponse(result, 200);
}
