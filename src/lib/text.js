/** 文本、时间、大小等通用格式化辅助 */

export function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function stringValue(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export function toHttps(url) {
  if (!url) {
    return null;
  }
  return url.startsWith("http://") ? `https://${url.slice(7)}` : url;
}

/** 1024 进制字节大小标签：B/KB/MB/GB/TB，最多两位小数且不保留尾部 0 */
export function formatSizeLabel(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) {
    return "";
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = size;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  if (unit === 0) {
    return `${Math.round(value)}B`;
  }
  const label = value.toFixed(2).replace(/\.?0+$/, "");
  return `${label}${units[unit]}`;
}

/** 发布时间归一化：秒级直用，毫秒级（>=1e12）除一次 1000，非法/超范围归 0 */
export function normalizeCreateTime(value) {
  let ts = Number(value);
  if (!Number.isFinite(ts) || ts <= 0) {
    return 0;
  }
  if (ts >= 1000000000000) {
    ts = Math.floor(ts / 1000);
  } else {
    ts = Math.floor(ts);
  }
  if (ts < 1000000000 || ts > 4102444800) {
    return 0;
  }
  return ts;
}

/** 固定东八区格式化为 YYYY-MM-DD HH:mm:ss，未知返回空串 */
export function formatPublishTime(createTime) {
  if (!createTime) {
    return "";
  }
  try {
    const formatter = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(new Date(createTime * 1000));
    const get = (type) => (parts.find((p) => p.type === type) || {}).value || "";
    return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
  } catch {
    return "";
  }
}

/** 基础 HTML 实体解码（&quot; &amp; &lt; &gt; &#39; 及数字实体） */
export function decodeHtmlEntities(text) {
  if (typeof text !== "string" || !text) {
    return "";
  }
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return _;
      }
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      try {
        return String.fromCodePoint(parseInt(dec, 10));
      } catch {
        return _;
      }
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/** 秒数格式化为 H:i:s（对应 PHP gmdate('H:i:s', $seconds)） */
export function formatHms(totalSeconds) {
  let seconds = Math.trunc(Number(totalSeconds));
  if (!Number.isFinite(seconds) || seconds < 0) {
    seconds = 0;
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** PHP json_encode(..., 480) 风格：UTF-8 中文、不转义斜杠、两空格缩进 */
export function prettyJson(payload) {
  return JSON.stringify(payload, null, 2);
}
