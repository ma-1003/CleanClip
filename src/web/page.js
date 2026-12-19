/**
 * 单页前端（内联 HTML/CSS/JS，无外部依赖）。
 * 放在 JS 模板字符串里由 Worker 直接返回，避免额外静态资源绑定。
 * 注意：内联脚本中不使用反引号与 ${}，避免与模板字符串冲突。
 */
export const PAGE_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- 抖音等 CDN 会拒绝第三方 Referer（403），全局不带 Referer；video.referrerPolicy 在部分浏览器不生效 -->
<meta name="referrer" content="no-referrer">
<title>短视频解析 · short-videos-workers</title>
<meta name="description" content="短视频去水印解析：抖音、小红书、快手、微博、头条、B站、皮皮搞笑、皮皮虾、最右、即梦、豆包、网易云">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ff4d6d'/%3E%3Cstop offset='1' stop-color='%23ff9f43'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='18' fill='url(%23g)'/%3E%3Cpath d='M25 19v26l21-13z' fill='%23120c14'/%3E%3C/svg%3E">
<style>
:root{
  --bg:#0b0e15; --bg-2:#111622; --panel:#141a27; --panel-2:#1a2131; --line:rgba(255,255,255,.075);
  --text:#f3f5fa; --muted:#8c95aa; --muted-2:#626b80;
  --accent:#ff4d6d; --accent-2:#ff9f43; --accent-soft:rgba(255,77,109,.14);
  --ok:#3ddc97; --err:#ff6b81; --radius:18px;
  --shadow:0 18px 50px rgba(0,0,0,.45);
}
*{box-sizing:border-box}
[hidden]{display:none !important}
html,body{margin:0;padding:0}
body{
  background:var(--bg); color:var(--text); min-height:100vh;
  font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  -webkit-font-smoothing:antialiased; line-height:1.55; letter-spacing:.1px;
}
body::before{
  content:""; position:fixed; inset:0; pointer-events:none; z-index:0;
  background:
    radial-gradient(720px 420px at 8% -10%, rgba(255,77,109,.20), transparent 62%),
    radial-gradient(620px 380px at 96% 0%, rgba(255,159,67,.13), transparent 60%),
    radial-gradient(800px 500px at 50% 110%, rgba(86,120,255,.10), transparent 65%);
}
a{color:var(--accent-2); text-decoration:none}
a:hover{text-decoration:underline}
.ic{width:16px; height:16px; display:inline-block; vertical-align:-3px; flex:none}
.wrap{position:relative; z-index:1; max-width:1000px; margin:0 auto; padding:26px 20px 60px}

/* ---------- 顶部 ---------- */
header.top{display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:22px}
.brand{display:flex; align-items:center; gap:12px}
.logo{
  width:44px; height:44px; border-radius:14px; display:grid; place-items:center; flex:none;
  background:linear-gradient(135deg,var(--accent),var(--accent-2)); color:#170c12; font-size:18px; font-weight:900;
  box-shadow:0 10px 28px rgba(255,77,109,.32), inset 0 1px 0 rgba(255,255,255,.35);
}
.brand h1{margin:0; font-size:20px; letter-spacing:.3px; line-height:1.25}
.brand p{margin:3px 0 0; color:var(--muted); font-size:12.5px}
.top-links{display:flex; align-items:center; gap:8px}
.top-btn{
  display:inline-flex; align-items:center; gap:6px; font-size:13px; color:var(--muted);
  padding:6px 12px; border-radius:999px; border:1px solid var(--line); background:rgba(255,255,255,.02);
  transition:.15s; cursor:pointer; font-family:inherit;
}
.top-btn:hover{color:var(--text); border-color:rgba(255,255,255,.22); text-decoration:none}

/* ---------- 主面板 ---------- */
.panel{
  position:relative; background:linear-gradient(180deg, rgba(255,255,255,.035), rgba(255,255,255,0) 55%), var(--panel);
  border:1px solid var(--line); border-radius:var(--radius); padding:18px; box-shadow:var(--shadow);
}
.panel-head{display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px}
.platforms{
  display:flex; flex-wrap:wrap; gap:7px; flex:1;
  max-height:none;
}
.chip{
  appearance:none; border:1px solid var(--line); background:var(--panel-2); color:var(--muted);
  padding:6px 13px; border-radius:999px; font-size:13px; cursor:pointer; transition:.15s;
  font-family:inherit; display:inline-flex; align-items:center; gap:6px; line-height:1.4;
}
.chip .dot{width:6px; height:6px; border-radius:50%; background:var(--muted-2); transition:.15s}
.chip:hover{color:var(--text); border-color:rgba(255,255,255,.2)}
.chip.active{
  color:#170c12; border-color:transparent; font-weight:700;
  background:linear-gradient(135deg,var(--accent),var(--accent-2));
  box-shadow:0 6px 18px rgba(255,77,109,.28);
}
.chip.active .dot{background:#170c12}
.input-row{
  display:flex; gap:10px; align-items:stretch; background:#0c1019; border:1px solid var(--line);
  border-radius:14px; padding:6px; transition:border-color .15s, box-shadow .15s;
}
.input-row:focus-within{border-color:rgba(255,77,109,.55); box-shadow:0 0 0 4px rgba(255,77,109,.10)}
.input-icon{display:grid; place-items:center; width:38px; color:var(--muted-2); flex:none}
textarea#urlInput{
  flex:1; min-height:46px; resize:vertical; background:transparent; color:var(--text);
  border:none; outline:none; padding:10px 4px; font-size:14.5px; font-family:inherit; line-height:1.5;
}
textarea#urlInput::placeholder{color:var(--muted-2)}
button.primary{
  appearance:none; border:none; cursor:pointer; font-family:inherit; font-size:15px; font-weight:800;
  padding:0 24px; border-radius:11px; color:#170c12; min-height:46px;
  background:linear-gradient(135deg,var(--accent),var(--accent-2));
  transition:transform .1s, filter .15s; white-space:nowrap; display:inline-flex; align-items:center; gap:7px;
  box-shadow:0 8px 22px rgba(255,77,109,.25);
}
button.primary:hover{filter:brightness(1.08)}
button.primary:active{transform:translateY(1px)}
button.primary[disabled]{opacity:.55; cursor:wait; filter:grayscale(.3)}
.row-meta{display:flex; align-items:center; justify-content:space-between; gap:12px; margin-top:10px; flex-wrap:wrap}
.opts{display:flex; align-items:center; gap:8px; font-size:13px; color:var(--muted)}
.opts select{
  background:#0c1019; color:var(--text); border:1px solid var(--line); border-radius:9px; padding:5px 10px;
  font-family:inherit; font-size:13px; outline:none;
}
.hint{font-size:12.5px; color:var(--muted-2); display:flex; align-items:center; gap:6px; flex-wrap:wrap}
.pill{display:inline-flex; align-items:center; gap:4px; font-size:11.5px; color:var(--muted); background:rgba(255,255,255,.04); border:1px solid var(--line); padding:1px 8px; border-radius:999px}
.history{display:flex; flex-wrap:wrap; gap:7px; align-items:center; margin-top:14px; padding-top:14px; border-top:1px dashed var(--line)}
.history .label{font-size:12px; color:var(--muted-2); display:inline-flex; align-items:center; gap:5px}
.hitem{
  appearance:none; border:1px solid var(--line); background:var(--panel-2); color:var(--muted);
  border-radius:999px; padding:4px 11px; font-size:12px; cursor:pointer; font-family:inherit; max-width:250px;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; transition:.15s; display:inline-flex; align-items:center; gap:5px;
}
.hitem:hover{color:var(--text); border-color:rgba(255,255,255,.22); background:#202839}
.hclear{appearance:none; background:none; border:none; color:var(--muted-2); font-size:12px; cursor:pointer; font-family:inherit; padding:4px 6px}
.hclear:hover{color:var(--err)}

/* ---------- 状态 ---------- */
.status{margin-top:18px; display:flex; align-items:center; gap:10px; font-size:14px; color:var(--muted)}
.status.error{color:var(--err)}
.spinner{
  width:16px; height:16px; border-radius:50%; border:2px solid rgba(255,255,255,.15);
  border-top-color:var(--accent); animation:spin .8s linear infinite; flex:none;
}
@keyframes spin{to{transform:rotate(360deg)}}

/* ---------- 结果卡片 ---------- */
.result{margin-top:18px}
.card{
  background:linear-gradient(180deg, rgba(255,255,255,.03), rgba(255,255,255,0) 40%), var(--panel);
  border:1px solid var(--line); border-radius:var(--radius); padding:20px; box-shadow:var(--shadow);
  animation:rise .25s ease;
}
@keyframes rise{from{opacity:0; transform:translateY(8px)}to{opacity:1; transform:none}}
.badge{
  display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:700; letter-spacing:.4px; padding:3px 10px;
  border-radius:999px; background:var(--accent-soft); color:#ffb3c1; border:1px solid rgba(255,77,109,.32); margin-bottom:10px;
}
.badge.ok{background:rgba(61,220,151,.12); color:#8ff0c4; border-color:rgba(61,220,151,.3)}
.badge.err{background:rgba(255,107,129,.14); color:#ffb3be; border-color:rgba(255,107,129,.35)}
.title{margin:0 0 12px; font-size:19px; line-height:1.45; word-break:break-word; font-weight:700}
.author{display:flex; align-items:center; gap:11px; margin-bottom:14px}
.avatar{width:40px; height:40px; border-radius:50%; object-fit:cover; background:#1d2230; border:1px solid var(--line); flex:none}
.author .name{font-size:14px; font-weight:600}
.author .uid{font-size:12px; color:var(--muted); margin-left:6px}
.meta{display:flex; flex-wrap:wrap; gap:6px; margin:0 0 16px}
.meta span{
  display:inline-flex; align-items:center; gap:4px; font-size:12px; color:var(--muted); background:var(--panel-2);
  border:1px solid var(--line); padding:3px 9px; border-radius:8px;
}
.player-wrap{position:relative; border-radius:14px; overflow:hidden; background:#000; border:1px solid var(--line)}
video.player{display:block; width:100%; max-height:70vh; background:#000}
.srcbar{display:flex; flex-wrap:wrap; gap:6px; margin-top:12px}
.srcbtn{
  appearance:none; border:1px solid var(--line); background:var(--panel-2); color:var(--muted);
  padding:5px 12px; border-radius:999px; font-size:12px; cursor:pointer; font-family:inherit; transition:.15s;
  display:inline-flex; align-items:center; gap:5px;
}
.srcbtn:hover{color:var(--text); border-color:rgba(255,255,255,.25)}
.srcbtn.active{color:#170c12; background:linear-gradient(135deg,var(--accent),var(--accent-2)); border-color:transparent; font-weight:700}
.srchint{font-size:12px; color:var(--muted); margin-top:7px; min-height:16px}
.cover{width:100%; max-height:420px; object-fit:contain; background:#0c1019; border-radius:14px; border:1px solid var(--line)}
.actions{display:flex; flex-wrap:wrap; gap:8px; margin-top:14px}
.btn{
  display:inline-flex; align-items:center; gap:6px; font-size:13px; padding:8px 13px; border-radius:10px;
  background:var(--panel-2); color:var(--text); border:1px solid var(--line); cursor:pointer; font-family:inherit;
  text-decoration:none; transition:.15s; line-height:1.3;
}
.btn:hover{border-color:rgba(255,255,255,.25); text-decoration:none; color:var(--text); background:#202839}
.btn.accent{background:linear-gradient(135deg,var(--accent),var(--accent-2)); color:#170c12; border-color:transparent; font-weight:800; box-shadow:0 6px 18px rgba(255,77,109,.22)}
.btn.accent:hover{filter:brightness(1.06); color:#170c12}
.section-title{
  display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--muted); margin:20px 0 9px;
  letter-spacing:.4px; font-weight:600;
}
.section-title::after{content:""; flex:1; height:1px; background:var(--line)}
.gallery{display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px}
.gallery a{display:block; border-radius:12px; overflow:hidden; border:1px solid var(--line); background:#0c1019; aspect-ratio:3/4; transition:.15s}
.gallery a:hover{border-color:rgba(255,77,109,.5); transform:translateY(-1px)}
.gallery img{width:100%; height:100%; object-fit:cover; display:block}
.live-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:12px}
.live-item{border:1px solid var(--line); border-radius:12px; overflow:hidden; background:#0c1019}
.live-item img{width:100%; display:block; aspect-ratio:3/4; object-fit:cover}
.live-item video{width:100%; display:block; background:#000}
.parts{display:flex; flex-direction:column; gap:6px}
.part{
  display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px; border-radius:11px;
  background:var(--panel-2); border:1px solid var(--line); font-size:13px;
}
.part.active{border-color:rgba(255,77,109,.55); background:rgba(255,77,109,.06)}
.part .p-title{overflow:hidden; text-overflow:ellipsis; white-space:nowrap}
.part .p-meta{color:var(--muted); font-size:12px; white-space:nowrap; display:flex; align-items:center; gap:6px}
.music-box{
  display:flex; gap:15px; align-items:center; background:var(--panel-2); border:1px solid var(--line);
  border-radius:14px; padding:14px;
}
.music-box .m-cover{width:92px; height:92px; border-radius:12px; object-fit:cover; border:1px solid var(--line); background:#0c1019; flex:none}
.music-box .m-info{flex:1; min-width:0}
.music-box .m-title{font-size:16px; font-weight:700; margin:0 0 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
.music-box .m-sub{font-size:13px; color:var(--muted); margin:0 0 10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
audio{width:100%; height:36px}
.backups{display:flex; flex-direction:column; gap:6px}
.backups .bk{
  display:flex; gap:8px; align-items:center; font-size:12.5px; color:var(--muted); word-break:break-all;
  background:var(--panel-2); border:1px solid var(--line); border-radius:10px; padding:7px 10px;
}
.backups .bk .bk-label{flex:none; font-size:11.5px; color:#ffb3c1; background:var(--accent-soft); border-radius:999px; padding:1px 8px}
.backups .bk a{flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--muted)}
.backups .bk a:hover{color:var(--text)}
.backups .bk .btn{padding:4px 9px; font-size:12px}
details.raw{margin-top:18px; border-top:1px solid var(--line); padding-top:14px}
details.raw summary{cursor:pointer; font-size:13px; color:var(--muted); user-select:none; display:flex; align-items:center; gap:6px}
details.raw summary:hover{color:var(--text)}
details.raw pre{
  margin:10px 0 0; max-height:340px; overflow:auto; background:#0a0d14; border:1px solid var(--line);
  border-radius:11px; padding:13px; font-size:12px; line-height:1.55; color:#c9d4f5; white-space:pre-wrap; word-break:break-all;
  font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
}
.empty{padding:34px 18px; text-align:center; color:var(--muted-2); font-size:13px}
.empty .big{font-size:34px; margin-bottom:8px; opacity:.7}
.toast{
  position:fixed; left:50%; bottom:26px; transform:translateX(-50%) translateY(10px); opacity:0; pointer-events:none;
  background:#1e2536; border:1px solid var(--line); color:var(--text); padding:9px 16px; border-radius:999px;
  font-size:13px; transition:.2s; z-index:9; box-shadow:0 12px 32px rgba(0,0,0,.55);
}
.toast.show{opacity:1; transform:translateX(-50%)}
footer{margin-top:30px; text-align:center; font-size:12px; color:var(--muted-2); line-height:1.8}
footer a{color:var(--muted)}
@media (max-width:640px){
  .wrap{padding:16px 12px 44px}
  .input-row{flex-wrap:wrap}
  .input-icon{display:none}
  textarea#urlInput{min-height:44px; padding:10px 8px; flex:1 1 100%}
  button.primary{width:100%; justify-content:center}
  .brand p{display:none}
  .card{padding:16px}
  .title{font-size:17px}
  .music-box{flex-direction:column; align-items:flex-start}
  .top-btn span{display:none}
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
    <div class="top-links">
      <a class="top-btn" id="apiBtn" href="/api" target="_blank" rel="noopener"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg><span>接口</span></a>
      <a class="top-btn" href="https://github.com/jiuhunwl/short_videos" target="_blank" rel="noopener"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg><span>源项目</span></a>
    </div>
  </header>

  <section class="panel">
    <div class="panel-head">
      <div class="platforms" id="platforms"></div>
    </div>
    <div class="input-row">
      <div class="input-icon"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></div>
      <textarea id="urlInput" rows="1" placeholder="粘贴分享链接或整段分享文案，例如 https://v.douyin.com/xxxx/ …" autocomplete="off" spellcheck="false"></textarea>
      <button class="primary" id="parseBtn"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 5l7 7-7 7"/></svg>解析</button>
    </div>
    <div class="row-meta">
      <div class="hint" id="hint">支持抖音、小红书、快手、微博、今日头条、B站、皮皮搞笑、皮皮虾、最右、即梦 AI、豆包对话、网易云音乐；自动识别覆盖前 9 个视频平台。</div>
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
    </div>
    <div class="history" id="history" hidden></div>
  </section>

  <div class="status" id="status" hidden></div>
  <section class="result" id="result" hidden></section>

  <footer>
    short-videos-workers · Cloudflare Workers · 解析结果版权归原作者及平台所有<br>
    <a href="/api" target="_blank" rel="noopener">/api</a> · <a href="https://github.com/jiuhunwl/short_videos" target="_blank" rel="noopener">short_videos</a>
  </footer>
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

  var ICONS = {
    play: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    download: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>',
    link: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    copy: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    proxy: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    code: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 18l6-6-6-6"/><path d="M8 6l-6 6 6 6"/></svg>',
    clock: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    music: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    image: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    alert: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>'
  };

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
  function elHtml(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    e.innerHTML = html;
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

  function placeholderFor(id) {
    if (id === "netease") return "输入歌曲 ID 或网易云链接，例如 347230 或 https://music.163.com/song?id=347230";
    if (id === "jimeng") return "输入即梦作品 ID 或分享链接，例如 1234567890123456";
    if (id === "doubao") return "粘贴豆包对话分享链接";
    return "粘贴分享链接或整段分享文案，例如 https://v.douyin.com/xxxx/ …";
  }

  function renderPlatforms() {
    var box = $("platforms");
    box.innerHTML = "";
    PLATFORMS.forEach(function (p) {
      var b = el("button", "chip" + (state.platform === p.id ? " active" : ""));
      b.type = "button";
      b.appendChild(el("span", "dot"));
      b.appendChild(document.createTextNode(p.name));
      b.addEventListener("click", function () {
        state.platform = p.id;
        renderPlatforms();
        neteaseOpts.hidden = p.id !== "netease";
        inputEl.placeholder = placeholderFor(p.id);
        $("hint").hidden = p.id === "netease";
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
      vm.music = { title: raw.name || "", author: raw.ar_name || "", url: safeMediaUrl(raw.url || ""), cover: raw.pic || "" };
      vm.videoUrl = safeMediaUrl(raw.url || "");
      if (raw.level) vm.meta.push(["音质", raw.level]);
      if (raw.size) vm.meta.push(["大小", raw.size]);
      vm.lyric = raw.lyric || ""; vm.tlyric = raw.tlyric || "";
      return vm;
    }

    // 豆包对话：{code,msg,images:[],videos:[]}
    if (raw && (Array.isArray(raw.images) || Array.isArray(raw.videos))) {
      (raw.images || []).forEach(pushImage);
      var vids = raw.videos || [];
      if (vids.length) { vm.videoUrl = safeMediaUrl(vids[0]); vm.kind = "video"; vm.badge = "视频"; }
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
        if (v && v.url) vm.parts.push({ title: v.title || ("P" + (v.index || "")), duration: v.duration || 0, url: safeMediaUrl(v.url) });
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

  function actionLink(label, icon, href, accent, download) {
    var a = el("a", "btn" + (accent ? " accent" : ""));
    a.href = href; a.target = "_blank"; a.rel = "noopener";
    if (download) a.setAttribute("download", "");
    if (icon) a.innerHTML = icon;
    a.appendChild(document.createTextNode(label));
    return a;
  }

  function actionButton(label, icon, onClick) {
    var b = el("button", "btn");
    b.type = "button"; b.addEventListener("click", onClick);
    if (icon) b.innerHTML = icon;
    b.appendChild(document.createTextNode(label));
    return b;
  }

  function renderResult(vm, raw) {
    resultEl.innerHTML = "";
    var card = el("div", "card");

    var head = el("div");
    var badge = el("span", "badge ok");
    badge.innerHTML = ICONS.check;
    badge.appendChild(document.createTextNode(vm.badge));
    head.appendChild(badge);
    if (vm.title) head.appendChild(el("h2", "title", vm.title));
    if (vm.desc) {
      var p = el("p", "", vm.desc);
      p.style.cssText = "margin:0 0 12px;color:var(--muted);font-size:13.5px;white-space:pre-wrap;word-break:break-word";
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
        dlLink = actionLink("下载视频", ICONS.download, downloadUrlFor(vm.videoUrl), true, true);
        proxyPlayLink = actionLink("代理播放", ICONS.proxy, proxyPlayFor(vm.videoUrl), false);
        directLink = actionLink("直链打开", ICONS.link, vm.videoUrl, false);
        copyLinkBtn = actionButton("复制直链", ICONS.copy, function () { copyText(sources[curIndex] ? sources[curIndex].url : vm.videoUrl); });
        actions.appendChild(dlLink);
        actions.appendChild(proxyPlayLink);
        actions.appendChild(directLink);
        actions.appendChild(copyLinkBtn);
      } else {
        dlLink = actionLink("下载音频", ICONS.download, downloadUrlFor(vm.videoUrl), true, true);
        directLink = actionLink("直链打开", ICONS.link, vm.videoUrl, false);
        copyLinkBtn = actionButton("复制直链", ICONS.copy, function () { copyText(vm.videoUrl); });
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
        var play = actionButton("播放", ICONS.play, function () {
          clearTimeout(switchTimer);
          if (player) { player.src = part.url; if (vm.cover) player.poster = vm.cover; player.load(); player.play().catch(function () {}); }
          if (lineHint) lineHint.textContent = "当前播放：P" + (idx + 1) + " · " + part.title;
          Array.prototype.forEach.call(parts.children, function (c) { c.classList.remove("active"); });
          row.classList.add("active");
        });
        var dl = actionLink("下载", ICONS.download, downloadUrlFor(part.url), false, true);
        right.appendChild(play);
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
        row.appendChild(el("span", "bk-label", b.label || "备选"));
        var a = el("a", "", b.url); a.href = b.url; a.target = "_blank"; a.rel = "noopener";
        row.appendChild(a);
        var cp = actionButton("复制", ICONS.copy, function () { copyText(b.url); });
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
    var copyRaw = actionButton("复制 JSON", ICONS.code, function () { copyText(JSON.stringify(raw, null, 2)); });
    copyRaw.style.marginTop = "10px";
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
    } else if (kind === "error") {
      statusEl.innerHTML = ICONS.alert;
      statusEl.appendChild(el("span", "", text || ""));
    } else {
      statusEl.innerHTML = ICONS.check;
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
    var label = el("span", "label");
    label.innerHTML = ICONS.clock;
    label.appendChild(document.createTextNode("最近"));
    historyEl.appendChild(label);
    list.forEach(function (h) {
      var b = el("button", "hitem", (h.title ? h.title.slice(0, 18) + " · " : "") + h.input.slice(0, 42));
      b.type = "button";
      b.title = h.input;
      b.addEventListener("click", function () {
        state.platform = h.platform || "auto";
        renderPlatforms();
        neteaseOpts.hidden = state.platform !== "netease";
        inputEl.placeholder = placeholderFor(state.platform);
        inputEl.value = h.input;
        runParse();
      });
      historyEl.appendChild(b);
    });
    var clear = el("button", "hclear", "清空");
    clear.type = "button";
    clear.addEventListener("click", function () { try { localStorage.removeItem("sv_history_v1"); } catch (e) {} renderHistory(); });
    historyEl.appendChild(clear);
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
          resultEl.innerHTML = "";
          var card = el("div", "card");
          var badge = el("span", "badge err");
          badge.innerHTML = ICONS.alert;
          badge.appendChild(document.createTextNode("解析失败"));
          card.appendChild(badge);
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
        btnEl.innerHTML = ICONS.play.replace('<svg class="ic"', '<svg class="ic" style="width:14px;height:14px"') + "解析";
      });
  }

  btnEl.addEventListener("click", runParse);
  inputEl.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runParse(); }
  });
  renderPlatforms();
  renderHistory();

  // 空状态占位
  (function emptyHint() {
    var e = el("div", "empty");
    e.innerHTML = '<div class="big">▶</div>粘贴任意平台的分享链接或整段分享文案，点击「解析」<br>视频将直接在下方播放，并可直接下载';
    resultEl.appendChild(e);
    resultEl.hidden = false;
  })();
})();
</script>
</body>
</html>
`;
