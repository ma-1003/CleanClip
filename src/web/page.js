/**
 * 单页前端（内联 HTML/CSS/JS，无外部依赖）。
 * 放在 JS 模板字符串里由 Worker 直接返回，避免额外静态资源绑定。
 * 注意：内联脚本中不使用反引号与 ${}，避免与模板字符串冲突。
 */
export const PAGE_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- 抖音等 CDN 会拒绝第三方 Referer（403），全局不带 Referer；video.referrerPolicy 在部分浏览器不生效 -->
<meta name="referrer" content="no-referrer">
<title>短视频解析 · short-videos-workers</title>
<meta name="description" content="短视频去水印解析：抖音、小红书、快手、微博、头条、B站、皮皮搞笑、皮皮虾、最右、即梦、豆包、网易云">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%237c5cff'/%3E%3Cstop offset='1' stop-color='%2322d3ee'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Cpath d='M25 19v26l21-13z' fill='%230b0d12'/%3E%3C/svg%3E">
<style>
:root{
  --bg:#0a0c11; --panel:#12151d; --panel-2:#171b26; --line:rgba(255,255,255,.08);
  --text:#eef1f7; --muted:#8b93a7; --accent:#7c5cff; --accent-2:#22d3ee;
  --ok:#34d399; --err:#fb7185; --radius:16px;
}
*{box-sizing:border-box}
[hidden]{display:none !important}
html,body{margin:0;padding:0}
body{
  background:var(--bg); color:var(--text); min-height:100vh;
  font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  -webkit-font-smoothing:antialiased; line-height:1.55;
}
body::before{
  content:""; position:fixed; inset:0; pointer-events:none; z-index:0;
  background:
    radial-gradient(600px 320px at 12% -8%, rgba(124,92,255,.22), transparent 60%),
    radial-gradient(520px 300px at 92% 4%, rgba(34,211,238,.14), transparent 60%);
}
a{color:var(--accent-2); text-decoration:none}
a:hover{text-decoration:underline}
.wrap{position:relative; z-index:1; max-width:980px; margin:0 auto; padding:28px 20px 60px}
header.top{display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:22px}
.brand{display:flex; align-items:center; gap:12px}
.logo{
  width:42px; height:42px; border-radius:12px; display:grid; place-items:center;
  background:linear-gradient(135deg,var(--accent),var(--accent-2)); color:#0a0c11; font-size:18px; font-weight:800;
  box-shadow:0 8px 24px rgba(124,92,255,.35);
}
.brand h1{margin:0; font-size:20px; letter-spacing:.2px}
.brand p{margin:2px 0 0; color:var(--muted); font-size:12.5px}
.top .link{font-size:13px; color:var(--muted)}
.panel{
  background:linear-gradient(180deg, rgba(255,255,255,.025), rgba(255,255,255,0)), var(--panel);
  border:1px solid var(--line); border-radius:var(--radius); padding:16px;
  box-shadow:0 12px 40px rgba(0,0,0,.35);
}
.platforms{display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px}
.chip{
  appearance:none; border:1px solid var(--line); background:var(--panel-2); color:var(--muted);
  padding:6px 12px; border-radius:999px; font-size:13px; cursor:pointer; transition:.15s;
  font-family:inherit;
}
.chip:hover{color:var(--text); border-color:rgba(255,255,255,.2)}
.chip.active{
  color:#0a0c11; border-color:transparent; font-weight:600;
  background:linear-gradient(135deg,var(--accent),var(--accent-2));
}
.input-row{display:flex; gap:10px; align-items:stretch}
textarea#urlInput{
  flex:1; min-height:54px; resize:vertical; background:#0d1017; color:var(--text);
  border:1px solid var(--line); border-radius:12px; padding:12px 14px; font-size:14px; font-family:inherit;
  outline:none; transition:border-color .15s;
}
textarea#urlInput:focus{border-color:rgba(124,92,255,.65)}
button.primary{
  appearance:none; border:none; cursor:pointer; font-family:inherit; font-size:15px; font-weight:700;
  padding:0 26px; border-radius:12px; color:#0a0c11;
  background:linear-gradient(135deg,var(--accent),var(--accent-2));
  transition:transform .1s, filter .15s; white-space:nowrap;
}
button.primary:hover{filter:brightness(1.08)}
button.primary:active{transform:translateY(1px)}
button.primary[disabled]{opacity:.55; cursor:wait}
.opts{display:flex; align-items:center; gap:8px; margin-top:10px; font-size:13px; color:var(--muted)}
.opts select{
  background:#0d1017; color:var(--text); border:1px solid var(--line); border-radius:8px; padding:5px 8px;
  font-family:inherit; font-size:13px;
}
.hint{margin-top:10px; font-size:12.5px; color:var(--muted)}
.history{display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:14px}
.history .label{font-size:12.5px; color:var(--muted)}
.history button{
  appearance:none; border:1px dashed var(--line); background:transparent; color:var(--muted);
  border-radius:999px; padding:4px 10px; font-size:12px; cursor:pointer; font-family:inherit; max-width:260px;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
}
.history button:hover{color:var(--text); border-color:rgba(255,255,255,.25)}
.status{margin-top:18px; display:flex; align-items:center; gap:10px; font-size:14px; color:var(--muted)}
.status.error{color:var(--err)}
.spinner{
  width:16px; height:16px; border-radius:50%; border:2px solid rgba(255,255,255,.18);
  border-top-color:var(--accent-2); animation:spin .8s linear infinite;
}
@keyframes spin{to{transform:rotate(360deg)}}
.result{margin-top:18px}
.card{
  background:linear-gradient(180deg, rgba(255,255,255,.025), rgba(255,255,255,0)), var(--panel);
  border:1px solid var(--line); border-radius:var(--radius); padding:18px;
  box-shadow:0 12px 40px rgba(0,0,0,.35); animation:rise .25s ease;
}
@keyframes rise{from{opacity:0; transform:translateY(6px)}to{opacity:1; transform:none}}
.badge{
  display:inline-block; font-size:12px; font-weight:700; letter-spacing:.3px; padding:2px 9px; border-radius:999px;
  background:rgba(124,92,255,.18); color:#c4b5fd; border:1px solid rgba(124,92,255,.35); margin-bottom:8px;
}
.title{margin:0 0 10px; font-size:18px; line-height:1.4; word-break:break-word}
.author{display:flex; align-items:center; gap:10px; margin-bottom:12px}
.avatar{width:36px; height:36px; border-radius:50%; object-fit:cover; background:#1d2230; border:1px solid var(--line)}
.author .name{font-size:14px; font-weight:600}
.author .uid{font-size:12px; color:var(--muted); margin-left:6px}
.meta{display:flex; flex-wrap:wrap; gap:6px; margin:0 0 14px}
.meta span{
  font-size:12px; color:var(--muted); background:var(--panel-2); border:1px solid var(--line);
  padding:2px 9px; border-radius:8px;
}
.player-wrap{position:relative; border-radius:12px; overflow:hidden; background:#000; border:1px solid var(--line)}
video.player{display:block; width:100%; max-height:70vh; background:#000}
.srcbar{display:flex; flex-wrap:wrap; gap:6px; margin-top:10px}
.srcbtn{
  appearance:none; border:1px solid var(--line); background:var(--panel-2); color:var(--muted);
  padding:4px 11px; border-radius:999px; font-size:12px; cursor:pointer; font-family:inherit; transition:.15s;
}
.srcbtn:hover{color:var(--text); border-color:rgba(255,255,255,.25)}
.srcbtn.active{color:#0a0c11; background:linear-gradient(135deg,var(--accent),var(--accent-2)); border-color:transparent; font-weight:600}
.srchint{font-size:12px; color:var(--muted); margin-top:6px; min-height:16px}
.cover{width:100%; max-height:420px; object-fit:contain; background:#0d1017; border-radius:12px; border:1px solid var(--line)}
.actions{display:flex; flex-wrap:wrap; gap:8px; margin-top:12px}
.btn{
  display:inline-flex; align-items:center; gap:6px; font-size:13px; padding:7px 12px; border-radius:10px;
  background:var(--panel-2); color:var(--text); border:1px solid var(--line); cursor:pointer; font-family:inherit;
  text-decoration:none; transition:.15s;
}
.btn:hover{border-color:rgba(255,255,255,.25); text-decoration:none; color:var(--text)}
.btn.accent{background:linear-gradient(135deg,var(--accent),var(--accent-2)); color:#0a0c11; border-color:transparent; font-weight:700}
.section-title{font-size:13px; color:var(--muted); margin:18px 0 8px; letter-spacing:.3px; text-transform:uppercase}
.gallery{display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px}
.gallery a{display:block; border-radius:12px; overflow:hidden; border:1px solid var(--line); background:#0d1017; aspect-ratio:3/4}
.gallery img{width:100%; height:100%; object-fit:cover; display:block}
.live-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:12px}
.live-item{border:1px solid var(--line); border-radius:12px; overflow:hidden; background:#0d1017}
.live-item img{width:100%; display:block; aspect-ratio:3/4; object-fit:cover}
.live-item video{width:100%; display:block; background:#000}
.parts{display:flex; flex-direction:column; gap:6px}
.part{
  display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 12px; border-radius:10px;
  background:var(--panel-2); border:1px solid var(--line); font-size:13px;
}
.part.active{border-color:rgba(34,211,238,.55)}
.part .p-title{overflow:hidden; text-overflow:ellipsis; white-space:nowrap}
.part .p-meta{color:var(--muted); font-size:12px; white-space:nowrap}
.music-box{display:flex; gap:14px; align-items:center}
.music-box .m-cover{width:96px; height:96px; border-radius:12px; object-fit:cover; border:1px solid var(--line); background:#0d1017}
.music-box .m-info{flex:1; min-width:0}
.music-box .m-title{font-size:16px; font-weight:600; margin:0 0 4px}
.music-box .m-sub{font-size:13px; color:var(--muted); margin:0 0 8px}
audio{width:100%; height:36px}
.backups{display:flex; flex-direction:column; gap:6px}
.backups .bk{display:flex; gap:8px; align-items:center; font-size:12.5px; color:var(--muted); word-break:break-all}
.backups .bk a{flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}
details.raw{margin-top:16px; border-top:1px solid var(--line); padding-top:12px}
details.raw summary{cursor:pointer; font-size:13px; color:var(--muted); user-select:none}
details.raw pre{
  margin:10px 0 0; max-height:340px; overflow:auto; background:#0d1017; border:1px solid var(--line);
  border-radius:10px; padding:12px; font-size:12px; line-height:1.5; color:#c7d2fe; white-space:pre-wrap; word-break:break-all;
}
.toast{
  position:fixed; left:50%; bottom:26px; transform:translateX(-50%) translateY(10px); opacity:0; pointer-events:none;
  background:#1b2030; border:1px solid var(--line); color:var(--text); padding:9px 16px; border-radius:999px;
  font-size:13px; transition:.2s; z-index:9; box-shadow:0 10px 30px rgba(0,0,0,.5);
}
.toast.show{opacity:1; transform:translateX(-50%)}
footer{margin-top:28px; text-align:center; font-size:12px; color:var(--muted)}
@media (max-width:640px){
  .wrap{padding:18px 14px 44px}
  .input-row{flex-direction:column}
  button.primary{padding:12px 18px}
  .brand p{display:none}
}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <div class="brand">
      <div class="logo">▶</div>
      <div>
        <h1>短视频解析</h1>
        <p>去水印直链 · 视频 / 图集 / 实况 / 音乐</p>
      </div>
    </div>
    <a class="link" href="https://github.com/jiuhunwl/short_videos" target="_blank" rel="noopener">源项目 ↗</a>
  </header>

  <section class="panel">
    <div class="platforms" id="platforms"></div>
    <div class="input-row">
      <textarea id="urlInput" rows="2" placeholder="粘贴分享链接或整段分享文案，例如 https://v.douyin.com/xxxx/ …" autocomplete="off" spellcheck="false"></textarea>
      <button class="primary" id="parseBtn">解析</button>
    </div>
    <div class="opts" id="neteaseOpts" hidden>
      <label for="levelSel">音质</label>
      <select id="levelSel">
        <option value="standard">标准 standard</option>
        <option value="exhigh">极高 exhigh</option>
        <option value="lossless">无损 lossless</option>
        <option value="hires">Hi-Res hires</option>
        <option value="sky">沉浸环绕声 sky</option>
        <option value="jyeffect">高清环绕声 jyeffect</option>
        <option value="jymaster">超清母带 jymaster</option>
      </select>
    </div>
    <div class="hint" id="hint">支持抖音、小红书、快手、微博、今日头条、B站、皮皮搞笑、皮皮虾、最右、即梦 AI、豆包对话、网易云音乐；自动识别覆盖前 9 个视频平台。</div>
    <div class="history" id="history" hidden></div>
  </section>

  <div class="status" id="status" hidden></div>
  <section class="result" id="result" hidden></section>

  <footer>short-videos-workers · Cloudflare Workers · 解析结果版权归原作者及平台所有</footer>
</div>
<div class="toast" id="toast"></div>

<script>
(function () {
  "use strict";

  var PLATFORMS = [
    { id: "auto", name: "自动识别", path: "/api/sv" },
    { id: "douyin", name: "抖音", path: "/api/douyin" },
    { id: "xiaohongshu", name: "小红书", path: "/api/xiaohongshu" },
    { id: "kuaishou", name: "快手", path: "/api/kuaishou" },
    { id: "weibo", name: "微博", path: "/api/weibo" },
    { id: "toutiao", name: "头条", path: "/api/toutiao" },
    { id: "bilibili", name: "B站", path: "/api/bilibili" },
    { id: "pipigx", name: "皮皮搞笑", path: "/api/pipigx" },
    { id: "ppxia", name: "皮皮虾", path: "/api/ppxia" },
    { id: "zuiyou", name: "最右", path: "/api/zuiyou" },
    { id: "jimeng", name: "即梦AI", path: "/api/jimeng" },
    { id: "doubao", name: "豆包对话", path: "/api/doubao/duihua" },
    { id: "netease", name: "网易云", path: "/api/netease" }
  ];

  var state = { platform: "auto", loading: false };
  var $ = function (id) { return document.getElementById(id); };
  var inputEl = $("urlInput"), btnEl = $("parseBtn"), statusEl = $("status"), resultEl = $("result");
  var neteaseOpts = $("neteaseOpts"), levelSel = $("levelSel"), historyEl = $("history");

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }

  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove("show"); }, 1600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast("已复制"); }, function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("已复制"); } catch (e) { toast("复制失败"); }
    document.body.removeChild(ta);
  }

  function platformTypeFor(u) {
    var s = String(u || "");
    if (/xhscdn\\.com|xiaohongshu\\.com/i.test(s)) return "xhs";
    if (/weibocdn\\.com|sinaimg\\.cn/i.test(s)) return "weibo";
    return "douyin";
  }
  function proxyUrl(u, download) {
    return "/api/proxy?proxyurl=" + encodeURIComponent(u) + "&mediatype=video&type=" + platformTypeFor(u) + "&download=" + (download ? "true" : "false");
  }
  function proxyImageUrl(u) {
    return "/api/proxy?proxyurl=" + encodeURIComponent(u) + "&mediatype=image&type=" + platformTypeFor(u) + "&download=false";
  }
  // https 页面加载 http 资源会被浏览器当混合内容拦截；本项目源码带 http:// 的直链统一走本站代理（服务端抓取无混合内容问题）
  function isHttpUrl(u) { return /^http:\\/\\//i.test(String(u || "")); }
  function safeMediaUrl(u) { return isHttpUrl(u) ? proxyUrl(u, false) : u; }
  function safeImageUrl(u) { return isHttpUrl(u) ? proxyImageUrl(u) : u; }

  function renderPlatforms() {
    var box = $("platforms");
    box.innerHTML = "";
    PLATFORMS.forEach(function (p) {
      var b = el("button", "chip" + (state.platform === p.id ? " active" : ""), p.name);
      b.type = "button";
      b.addEventListener("click", function () {
        state.platform = p.id;
        renderPlatforms();
        neteaseOpts.hidden = p.id !== "netease";
        inputEl.placeholder = p.id === "netease"
          ? "输入歌曲 ID 或网易云链接，例如 347230 或 https://music.163.com/song?id=347230"
          : "粘贴分享链接或整段分享文案…";
      });
      box.appendChild(b);
    });
  }

  function isUrlLike(s) { return /^https?:\\/\\//i.test(String(s).trim()); }

  function buildApiUrl(input, platform) {
    var p = PLATFORMS.filter(function (x) { return x.id === platform; })[0];
    var text = String(input).trim();
    if (platform === "netease") {
      var key = isUrlLike(text) ? "url" : "ids";
      return "/api/netease?level=" + encodeURIComponent(levelSel.value) + "&type=json&" + key + "=" + encodeURIComponent(text);
    }
    return p.path + "?url=" + encodeURIComponent(text);
  }

  function normalize(raw, platform) {
    var d = raw && raw.data;
    if (!d || typeof d !== "object" || Array.isArray(d)) d = {};
    var vm = {
      kind: "raw", badge: "结果", title: "", desc: "", authorName: "", authorId: "", authorAvatar: "",
      cover: "", videoUrl: "", backups: [], images: [], livePhotos: [], music: null, parts: [],
      meta: [], lyric: "", tlyric: ""
    };

    function pushBackup(u, label) {
      if (!u || typeof u !== "string") return;
      var safe = safeMediaUrl(u);
      if (safe === vm.videoUrl) return;
      for (var i = 0; i < vm.backups.length; i++) if (vm.backups[i].url === safe) return;
      vm.backups.push({ url: safe, label: label || "" });
    }
    function pushImage(u) {
      if (!u || typeof u !== "string") return;
      var safe = safeImageUrl(u);
      if (vm.images.indexOf(safe) === -1) vm.images.push(safe);
    }

    // 网易云音乐响应：{status:200,name,pic,ar_name,al_name,level,size,url,lyric,tlyric}
    if (raw && raw.name && raw.status === 200) {
      vm.kind = "music"; vm.badge = "音乐";
      vm.title = raw.name || "";
      vm.authorName = raw.ar_name || "";
      vm.desc = raw.al_name ? ("专辑：" + raw.al_name) : "";
      vm.cover = raw.pic || "";
      vm.music = { title: raw.name || "", author: raw.ar_name || "", url: raw.url || "", cover: raw.pic || "" };
      vm.videoUrl = raw.url || "";
      if (raw.level) vm.meta.push(["音质", raw.level]);
      if (raw.size) vm.meta.push(["大小", raw.size]);
      vm.lyric = raw.lyric || ""; vm.tlyric = raw.tlyric || "";
      return vm;
    }

    // 豆包对话：{code,msg,images:[],videos:[]}
    if (raw && (Array.isArray(raw.images) || Array.isArray(raw.videos))) {
      (raw.images || []).forEach(pushImage);
      var vids = raw.videos || [];
      if (vids.length) { vm.videoUrl = vids[0]; vm.kind = "video"; vm.badge = "视频"; }
      for (var vi = 1; vi < vids.length; vi++) pushBackup(vids[vi], "备选视频 " + vi);
      if (vm.kind === "video" && vm.images.length) { vm.badge = "视频 + 图片"; }
      else if (vm.images.length) { vm.kind = "images"; vm.badge = "图集"; }
      vm.title = raw.msg || "";
      return vm;
    }

    var type = String(d.type || "").toLowerCase();
    var isBili = platform === "bilibili" || Array.isArray(d.videos);

    // 作者
    if (d.author && typeof d.author === "object") {
      vm.authorName = d.author.name || "";
      vm.authorId = d.author.id || "";
      vm.authorAvatar = d.author.avatar || "";
    } else if (typeof d.author === "string") {
      vm.authorName = d.author;
      vm.authorAvatar = d.avatar || "";
      vm.authorId = d.userID || d.userId || "";
    }
    if (!vm.authorName && d.auther) { vm.authorName = d.auther; vm.authorAvatar = d.avatar || (d.user && d.user.user_img) || ""; }
    if (!vm.authorName && d.user && d.user.name) { vm.authorName = d.user.name; vm.authorAvatar = d.user.user_img || ""; }

    vm.title = d.title || d.name || "";
    vm.desc = d.desc && d.desc !== vm.title ? d.desc : "";
    vm.cover = d.cover || d.pic || "";
    if (vm.cover) vm.cover = safeImageUrl(vm.cover);
    vm.videoUrl = d.url || d.video || "";
    if (vm.videoUrl) vm.videoUrl = safeMediaUrl(vm.videoUrl);
    vm.kind = type || (vm.videoUrl ? "video" : (d.images && d.images.length ? "images" : "raw"));
    vm.badge = vm.kind === "video" ? "视频" : vm.kind === "image" ? "图集" : vm.kind === "live" ? "实况" : (isBili ? "视频" : "结果");

    // 图片
    (Array.isArray(d.images) ? d.images : []).forEach(function (im) {
      if (typeof im === "string") pushImage(im);
      else if (im && typeof im === "object" && im.url) pushImage(im.url);
    });
    (Array.isArray(d.imgurl) ? d.imgurl : []).forEach(pushImage);

    // 实况
    if (Array.isArray(d.live_photo)) {
      d.live_photo.forEach(function (lp) {
        if (lp && (lp.image || lp.video)) vm.livePhotos.push({ image: lp.image ? safeImageUrl(lp.image) : "", video: lp.video ? safeMediaUrl(lp.video) : "" });
      });
    }

    // 备用直链
    if (typeof d.video_backup === "string") pushBackup(d.video_backup, "");
    (Array.isArray(d.video_backup) ? d.video_backup : []).forEach(function (b) {
      if (typeof b === "string") pushBackup(b, "");
      else if (b && typeof b === "object") pushBackup(b.url, b.label || b.quality || "");
    });
    (Array.isArray(d.backup) ? d.backup : []).forEach(function (b) { pushBackup(b, ""); });

    // B 站分 P
    if (isBili && Array.isArray(d.videos)) {
      d.videos.forEach(function (v) {
        if (v && v.url) vm.parts.push({ title: v.title || ("P" + (v.index || "")), duration: v.duration || 0, url: v.url });
      });
      if (!vm.videoUrl && vm.parts.length) vm.videoUrl = vm.parts[0].url;
      if (vm.parts.length) vm.kind = "video";
    }

    // 音乐
    if (d.music && typeof d.music === "object" && (d.music.url || d.music.title || d.music.name)) {
      vm.music = {
        title: d.music.title || d.music.name || "",
        author: d.music.author || d.music.artist || "",
        url: d.music.url ? safeMediaUrl(d.music.url) : "",
        cover: d.music.cover ? safeImageUrl(d.music.cover) : ""
      };
    }

    // 元信息
    if (d.type) vm.meta.push(["类型", d.type]);
    if (d.quality) vm.meta.push(["画质", d.quality]);
    if (d.level) vm.meta.push(["音质", d.level]);
    if (d.duration) vm.meta.push(["时长", d.duration + " 秒"]);
    if (d.size_label) vm.meta.push(["大小", d.size_label]);
    else if (d.size) vm.meta.push(["大小", d.size + " B"]);
    if (d.publish_time) vm.meta.push(["发布", d.publish_time]);
    if (d.video_id) vm.meta.push(["视频 ID", d.video_id]);
    if (d.itemId) vm.meta.push(["作品 ID", d.itemId]);
    if (d.totalVideos) vm.meta.push(["分P", d.totalVideos]);
    if (d.vod && d.vod.definition) vm.meta.push(["清晰度", d.vod.definition]);
    if (vm.livePhotos.length) vm.meta.push(["实况", vm.livePhotos.length + " 个"]);

    return vm;
  }

  function actionLink(label, href, accent, download) {
    var a = el("a", "btn" + (accent ? " accent" : ""), label);
    a.href = href; a.target = "_blank"; a.rel = "noopener";
    if (download) a.setAttribute("download", "");
    return a;
  }

  function actionButton(label, onClick) {
    var b = el("button", "btn", label);
    b.type = "button"; b.addEventListener("click", onClick);
    return b;
  }

  function renderResult(vm, raw) {
    resultEl.innerHTML = "";
    var card = el("div", "card");

    var head = el("div");
    head.appendChild(el("span", "badge", vm.badge));
    if (vm.title) head.appendChild(el("h2", "title", vm.title));
    if (vm.desc) {
      var p = el("p", "", vm.desc);
      p.style.cssText = "margin:0 0 10px;color:var(--muted);font-size:13.5px;white-space:pre-wrap;word-break:break-word";
      head.appendChild(p);
    }
    card.appendChild(head);

    if (vm.authorName || vm.authorAvatar) {
      var au = el("div", "author");
      if (vm.authorAvatar) {
        var av = el("img", "avatar"); av.src = vm.authorAvatar; av.alt = ""; av.loading = "lazy";
        av.referrerPolicy = "no-referrer";
        av.addEventListener("error", function () { av.style.display = "none"; });
        au.appendChild(av);
      }
      var nameBox = el("div");
      nameBox.appendChild(el("span", "name", vm.authorName || "未知作者"));
      if (vm.authorId) nameBox.appendChild(el("span", "uid", "ID " + vm.authorId));
      au.appendChild(nameBox);
      card.appendChild(au);
    }

    if (vm.meta.length) {
      var meta = el("div", "meta");
      vm.meta.forEach(function (m) { meta.appendChild(el("span", "", m[0] + "：" + m[1])); });
      card.appendChild(meta);
    }

    // 视频播放器
    if (vm.videoUrl) {
      var sources = [];
      (function () {
        function addSource(u, label) {
          if (!u || typeof u !== "string") return;
          for (var si = 0; si < sources.length; si++) if (sources[si].url === u) return;
          sources.push({ url: u, label: label || "" });
        }
        addSource(vm.videoUrl, vm.kind === "music" ? "音频" : "主线路");
        if (vm.kind !== "music") {
          vm.backups.forEach(function (b, i) { addSource(b.url, b.label || ("备选 " + (i + 1))); });
          // 最后兜底：走本站代理（代理会带平台 Referer / 不受浏览器 Referer 限制）。
          // 主线路本身已是代理 URL（http 源）时不再重复添加
          if (vm.videoUrl.indexOf("/api/proxy") !== 0) addSource(proxyUrl(vm.videoUrl, false), "代理线路");
        }
      })();

      var wrap = el("div", "player-wrap");
      var video = el("video", "player");
      video.controls = true; video.playsInline = true; video.preload = "metadata";
      // 抖音等 CDN 会拒绝来自第三方站点的 Referer（403），必须不带 Referer 请求
      video.referrerPolicy = "no-referrer";
      if (vm.cover) video.poster = vm.cover;
      wrap.appendChild(video);
      card.appendChild(wrap);

      var srcBar = null, lineHint = null, dlLink = null, proxyPlayLink = null, directLink = null, copyLinkBtn = null;
      var curIndex = 0, switchTimer = null;

      function isProxyUrl(u) { return String(u || "").indexOf("/api/proxy?") === 0; }
      function downloadUrlFor(u) {
        if (isProxyUrl(u)) return u.replace(/download=(true|false)/, "download=true");
        return proxyUrl(u, true);
      }
      function proxyPlayFor(u) {
        if (isProxyUrl(u)) return u;
        return proxyUrl(u, false);
      }
      function updateActions() {
        var u = sources[curIndex] ? sources[curIndex].url : vm.videoUrl;
        if (dlLink) dlLink.href = downloadUrlFor(u);
        if (proxyPlayLink) proxyPlayLink.href = proxyPlayFor(u);
        if (directLink) directLink.href = u;
      }

      function applySource(idx, auto) {
        if (idx < 0 || idx >= sources.length) return;
        curIndex = idx;
        var s = sources[idx];
        if (vm.cover) video.poster = vm.cover;
        video.src = s.url;
        try { video.load(); } catch (e) {}
        if (srcBar) {
          Array.prototype.forEach.call(srcBar.children, function (b, bi) {
            b.classList.toggle("active", bi === idx);
          });
        }
        if (lineHint) lineHint.textContent = "当前线路：" + (s.label || ("线路 " + (idx + 1)));
        updateActions();
        if (auto && idx > 0) toast("当前线路无法播放，已自动切换到 " + (s.label || ("备选 " + idx)));
        clearTimeout(switchTimer);
        // 兜底：15 秒还没拿到元数据（编码不支持或线路挂起）就自动切下一条
        switchTimer = setTimeout(function () {
          if (video.readyState === 0 && curIndex + 1 < sources.length) applySource(curIndex + 1, true);
        }, 15000);
      }

      video.addEventListener("loadedmetadata", function () { clearTimeout(switchTimer); });
      video.addEventListener("error", function () {
        clearTimeout(switchTimer);
        if (curIndex + 1 < sources.length) {
          applySource(curIndex + 1, true);
        } else if (lineHint) {
          lineHint.textContent = "所有线路都无法播放，可尝试代理播放或直接下载";
        }
      });

      if (vm.kind !== "music" && sources.length > 1) {
        srcBar = el("div", "srcbar");
        sources.forEach(function (s, i) {
          var b = el("button", "srcbtn" + (i === 0 ? " active" : ""), s.label || ("线路 " + (i + 1)));
          b.type = "button";
          b.addEventListener("click", function () { applySource(i, false); });
          srcBar.appendChild(b);
        });
        card.appendChild(srcBar);
        lineHint = el("div", "srchint", "");
        card.appendChild(lineHint);
      }

      var actions = el("div", "actions");
      if (vm.kind !== "music") {
        dlLink = actionLink("下载视频", downloadUrlFor(vm.videoUrl), true, true);
        proxyPlayLink = actionLink("代理播放", proxyPlayFor(vm.videoUrl), false);
        directLink = actionLink("直链打开", vm.videoUrl, false);
        copyLinkBtn = actionButton("复制直链", function () { copyText(sources[curIndex] ? sources[curIndex].url : vm.videoUrl); });
        actions.appendChild(dlLink);
        actions.appendChild(proxyPlayLink);
        actions.appendChild(directLink);
        actions.appendChild(copyLinkBtn);
      } else {
        dlLink = actionLink("下载音频", downloadUrlFor(vm.videoUrl), true, true);
        directLink = actionLink("直链打开", vm.videoUrl, false);
        copyLinkBtn = actionButton("复制直链", function () { copyText(vm.videoUrl); });
        actions.appendChild(dlLink);
        actions.appendChild(directLink);
        actions.appendChild(copyLinkBtn);
      }
      card.appendChild(actions);
      applySource(0, false);
    } else if (vm.cover && vm.kind !== "images" && vm.kind !== "live") {
      var cov = el("img", "cover"); cov.src = vm.cover; cov.alt = ""; cov.loading = "lazy"; cov.referrerPolicy = "no-referrer";
      card.appendChild(cov);
    }

    // 分 P
    if (vm.parts.length > 1 || (vm.parts.length === 1 && vm.parts[0].url !== vm.videoUrl)) {
      card.appendChild(el("div", "section-title", "分 P 列表"));
      var parts = el("div", "parts");
      var player = card.querySelector("video.player");
      vm.parts.forEach(function (part, idx) {
        var row = el("div", "part" + (part.url === vm.videoUrl ? " active" : ""));
        var left = el("div");
        left.appendChild(el("div", "p-title", "P" + (idx + 1) + " · " + part.title));
        row.appendChild(left);
        var right = el("div", "p-meta", part.duration ? (part.duration + "s") : "");
        var play = el("button", "btn", "播放");
        play.type = "button";
        play.addEventListener("click", function () {
          clearTimeout(switchTimer);
          if (player) { player.src = part.url; if (vm.cover) player.poster = vm.cover; player.load(); player.play().catch(function () {}); }
          if (lineHint) lineHint.textContent = "当前播放：P" + (idx + 1) + " · " + part.title;
          Array.prototype.forEach.call(parts.children, function (c) { c.classList.remove("active"); });
          row.classList.add("active");
        });
        var dl = actionLink("下载", proxyUrl(part.url, true), false, true);
        right.appendChild(document.createTextNode(" "));
        right.appendChild(play);
        right.appendChild(document.createTextNode(" "));
        right.appendChild(dl);
        row.appendChild(right);
        parts.appendChild(row);
      });
      card.appendChild(parts);
    }

    // 音乐
    if (vm.music && vm.music.url && vm.kind === "music") {
      var box = el("div", "music-box");
      if (vm.music.cover) {
        var mc = el("img", "m-cover"); mc.src = vm.music.cover; mc.alt = ""; mc.referrerPolicy = "no-referrer";
        box.appendChild(mc);
      }
      var info = el("div", "m-info");
      info.appendChild(el("p", "m-title", vm.music.title || vm.title || "未知歌曲"));
      info.appendChild(el("p", "m-sub", [vm.music.author, vm.desc].filter(Boolean).join(" · ")));
      var audio = el("audio"); audio.controls = true; audio.preload = "none"; audio.referrerPolicy = "no-referrer"; audio.src = vm.music.url;
      info.appendChild(audio);
      box.appendChild(info);
      card.appendChild(box);
    } else if (vm.music && vm.music.url && vm.kind !== "music") {
      card.appendChild(el("div", "section-title", "背景音乐"));
      var mbox = el("div", "music-box");
      if (vm.music.cover) {
        var mcc = el("img", "m-cover"); mcc.src = vm.music.cover; mcc.alt = ""; mcc.referrerPolicy = "no-referrer";
        mbox.appendChild(mcc);
      }
      var minfo = el("div", "m-info");
      minfo.appendChild(el("p", "m-title", vm.music.title || "背景音乐"));
      minfo.appendChild(el("p", "m-sub", vm.music.author || ""));
      var maudio = el("audio"); maudio.controls = true; maudio.preload = "none"; maudio.referrerPolicy = "no-referrer"; maudio.src = vm.music.url;
      minfo.appendChild(maudio);
      mbox.appendChild(minfo);
      card.appendChild(mbox);
    }

    // 图片
    if (vm.images.length) {
      card.appendChild(el("div", "section-title", "图片 " + vm.images.length + " 张"));
      var gallery = el("div", "gallery");
      vm.images.forEach(function (img) {
        var a = el("a"); a.href = img; a.target = "_blank"; a.rel = "noopener";
        var im = el("img"); im.src = img; im.alt = ""; im.loading = "lazy"; im.referrerPolicy = "no-referrer";
        a.appendChild(im);
        gallery.appendChild(a);
      });
      card.appendChild(gallery);
    }

    // 实况
    if (vm.livePhotos.length) {
      card.appendChild(el("div", "section-title", "实况 Live Photo " + vm.livePhotos.length + " 个"));
      var lg = el("div", "live-grid");
      vm.livePhotos.forEach(function (lp) {
        var item = el("div", "live-item");
        if (lp.image) {
          var li = el("img"); li.src = lp.image; li.alt = ""; li.loading = "lazy"; li.referrerPolicy = "no-referrer";
          item.appendChild(li);
        }
        if (lp.video) {
          var lv = el("video"); lv.controls = true; lv.playsInline = true; lv.preload = "none"; lv.referrerPolicy = "no-referrer"; lv.src = lp.video;
          item.appendChild(lv);
        }
        lg.appendChild(item);
      });
      card.appendChild(lg);
    }

    // 歌词
    if (vm.lyric) {
      var det = el("details", "raw");
      det.appendChild(el("summary", "", "歌词"));
      var pre = el("pre", "", vm.lyric + (vm.tlyric ? "\\n\\n—— 翻译 ——\\n" + vm.tlyric : ""));
      det.appendChild(pre);
      card.appendChild(det);
    }

    // 备用直链
    if (vm.backups.length) {
      card.appendChild(el("div", "section-title", "备用直链 " + vm.backups.length + " 条"));
      var bk = el("div", "backups");
      vm.backups.forEach(function (b) {
        var row = el("div", "bk");
        row.appendChild(el("span", "", b.label || "备选"));
        var a = el("a", "", b.url); a.href = b.url; a.target = "_blank"; a.rel = "noopener";
        row.appendChild(a);
        var cp = el("button", "btn", "复制"); cp.type = "button";
        cp.addEventListener("click", function () { copyText(b.url); });
        row.appendChild(cp);
        bk.appendChild(row);
      });
      card.appendChild(bk);
    }

    // 原始 JSON
    var rawDet = el("details", "raw");
    rawDet.appendChild(el("summary", "", "原始 JSON 响应"));
    var rawPre = el("pre", "", JSON.stringify(raw, null, 2));
    rawDet.appendChild(rawPre);
    var copyRaw = el("button", "btn", "复制 JSON"); copyRaw.type = "button";
    copyRaw.style.marginTop = "10px";
    copyRaw.addEventListener("click", function () { copyText(JSON.stringify(raw, null, 2)); });
    rawDet.appendChild(copyRaw);
    card.appendChild(rawDet);

    resultEl.appendChild(card);
    resultEl.hidden = false;
  }

  function setStatus(kind, text) {
    statusEl.hidden = false;
    statusEl.className = "status" + (kind === "error" ? " error" : "");
    statusEl.innerHTML = "";
    if (kind === "loading") {
      statusEl.appendChild(el("span", "spinner"));
      statusEl.appendChild(el("span", "", text || "解析中…"));
    } else {
      statusEl.appendChild(el("span", "", text || ""));
    }
  }

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem("sv_history_v1") || "[]"); } catch (e) { return []; }
  }
  function saveHistory(item) {
    var list = loadHistory().filter(function (x) { return !(x.input === item.input && x.platform === item.platform); });
    list.unshift(item);
    list = list.slice(0, 8);
    try { localStorage.setItem("sv_history_v1", JSON.stringify(list)); } catch (e) {}
    renderHistory();
  }
  function renderHistory() {
    var list = loadHistory();
    historyEl.innerHTML = "";
    if (!list.length) { historyEl.hidden = true; return; }
    historyEl.hidden = false;
    historyEl.appendChild(el("span", "label", "最近："));
    list.forEach(function (h) {
      var b = el("button", "", (h.title ? h.title.slice(0, 18) + " · " : "") + h.input.slice(0, 42));
      b.type = "button";
      b.title = h.input;
      b.addEventListener("click", function () {
        state.platform = h.platform || "auto";
        renderPlatforms();
        neteaseOpts.hidden = state.platform !== "netease";
        inputEl.value = h.input;
        runParse();
      });
      historyEl.appendChild(b);
    });
  }

  function runParse() {
    if (state.loading) return;
    var input = inputEl.value.trim();
    if (!input) { setStatus("error", "请先粘贴分享链接"); inputEl.focus(); return; }

    state.loading = true;
    btnEl.disabled = true;
    btnEl.textContent = "解析中";
    resultEl.hidden = true;
    resultEl.innerHTML = "";
    setStatus("loading", "正在解析，请稍候…");

    var apiUrl = buildApiUrl(input, state.platform);
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 60000);

    fetch(apiUrl, { signal: controller.signal, headers: { "accept": "application/json" } })
      .then(function (res) {
        return res.text().then(function (text) {
          var data;
          try { data = JSON.parse(text); } catch (e) { throw new Error("接口返回非 JSON（HTTP " + res.status + "）"); }
          return { status: res.status, data: data };
        });
      })
      .then(function (r) {
        var raw = r.data;
        var ok = raw && (raw.code === 200 || raw.status === 200);
        if (!ok) {
          var msg = (raw && (raw.msg || raw.error || raw.message)) || ("解析失败（HTTP " + r.status + "）");
          setStatus("error", msg);
          // 仍然展示原始 JSON 方便排查
          resultEl.innerHTML = "";
          var card = el("div", "card");
          card.appendChild(el("span", "badge", "失败"));
          card.appendChild(el("h2", "title", msg));
          var det = el("details", "raw"); det.open = true;
          det.appendChild(el("summary", "", "原始 JSON 响应"));
          det.appendChild(el("pre", "", JSON.stringify(raw, null, 2)));
          card.appendChild(det);
          resultEl.appendChild(card);
          resultEl.hidden = false;
          return;
        }
        var vm = normalize(raw, state.platform);
        setStatus("done", "解析成功 · " + (vm.title || "已完成"));
        renderResult(vm, raw);
        saveHistory({ platform: state.platform, input: input, title: vm.title || "", ts: Date.now() });
      })
      .catch(function (err) {
        var msg = err && err.name === "AbortError" ? "请求超时（60 秒）" : ("请求失败：" + (err && err.message ? err.message : err));
        setStatus("error", msg);
      })
      .then(function () {
        clearTimeout(timer);
        state.loading = false;
        btnEl.disabled = false;
        btnEl.textContent = "解析";
      });
  }

  btnEl.addEventListener("click", runParse);
  inputEl.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runParse(); }
  });
  renderPlatforms();
  renderHistory();
})();
</script>
</body>
</html>
`;
