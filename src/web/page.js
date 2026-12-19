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
<meta name="theme-color" content="#ffffff">
<title>短视频解析</title>
<meta name="description" content="去水印解析工具：支持视频、图集、实况与音乐下载">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='18' fill='%2318181b'/%3E%3Cpath d='M26 20v24l19-12z' fill='%23ffffff'/%3E%3C/svg%3E">
<style>
:root{
  --bg:#ffffff;
  --surface:#f5f5f7;
  --surface-hover:#ededf0;
  --card:#ffffff;
  --line:#e4e4e7;
  --line-soft:#f0f0f2;
  --text:#18181b;
  --text-2:#3f3f46;
  --muted:#71717a;
  --muted-2:#a1a1aa;
  --ink:#18181b;
  --ink-hover:#27272a;
  --ink-text:#ffffff;
  --ok:#15803d;
  --ok-bg:#f0fdf4;
  --ok-line:#dcfce7;
  --err:#b91c1c;
  --err-bg:#fef2f2;
  --err-line:#fee2e2;
  --radius-lg:20px;
  --radius-md:14px;
  --radius-sm:10px;
  --shadow:0 1px 2px rgba(0,0,0,.03), 0 12px 32px -16px rgba(0,0,0,.08);
}

*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none !important}
html{-webkit-text-size-adjust:100%}
body{
  margin:0;
  padding:0;
  min-height:100vh;
  min-height:100dvh;
  background:var(--bg);
  color:var(--text);
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  -webkit-font-smoothing:antialiased;
  -moz-osx-font-smoothing:grayscale;
  line-height:1.55;
  overflow-x:hidden;
}

a{color:var(--text);text-decoration:none}
button,select,textarea{font-family:inherit}
.ic{width:16px;height:16px;display:inline-block;flex:none}

.wrap{
  width:100%;
  max-width:740px;
  margin:0 auto;
  padding:calc(36px + env(safe-area-inset-top)) 20px calc(48px + env(safe-area-inset-bottom));
}

/* ---------- 顶部 ---------- */
header.top{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  margin-bottom:24px;
}
.brand{display:flex;align-items:center;gap:12px}
.logo{
  width:38px;
  height:38px;
  border-radius:11px;
  background:var(--ink);
  color:var(--ink-text);
  display:grid;
  place-items:center;
  flex:none;
}
.logo svg{width:17px;height:17px}
.brand h1{
  margin:0;
  font-size:19px;
  font-weight:700;
  letter-spacing:-0.02em;
  line-height:1.25;
}
.brand p{
  margin:2px 0 0;
  font-size:12.5px;
  color:var(--muted);
  line-height:1.3;
}

/* ---------- 主输入区 ---------- */
.panel{
  background:var(--card);
  border:1px solid var(--line);
  border-radius:var(--radius-lg);
  padding:16px;
  box-shadow:var(--shadow);
}

.platforms{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  margin-bottom:14px;
}
.chip{
  appearance:none;
  border:1px solid transparent;
  background:var(--surface);
  color:var(--text-2);
  padding:6px 12px;
  border-radius:999px;
  font-size:13px;
  font-weight:500;
  line-height:1.3;
  cursor:pointer;
  transition:background .15s,color .15s,border-color .15s;
  white-space:nowrap;
  flex:none;
}
.chip:hover{background:var(--surface-hover);color:var(--text)}
.chip.active{
  background:var(--ink);
  color:var(--ink-text);
  font-weight:600;
}

.input-box{
  display:flex;
  align-items:flex-end;
  gap:8px;
  background:var(--surface);
  border:1px solid var(--line);
  border-radius:var(--radius-md);
  padding:8px 8px 8px 14px;
  transition:border-color .15s,box-shadow .15s,background .15s;
}
.input-box:focus-within{
  background:#ffffff;
  border-color:var(--ink);
  box-shadow:0 0 0 3px rgba(24,24,27,.07);
}
textarea#urlInput{
  flex:1;
  min-width:0;
  min-height:40px;
  max-height:160px;
  resize:none;
  border:none;
  outline:none;
  background:transparent;
  color:var(--text);
  font-size:14.5px;
  line-height:1.5;
  padding:8px 0;
  word-break:break-word;
}
textarea#urlInput::placeholder{color:var(--muted-2)}

.input-tools{
  display:flex;
  align-items:center;
  gap:6px;
  flex:none;
}
.icon-btn{
  appearance:none;
  border:none;
  background:transparent;
  color:var(--muted);
  height:36px;
  min-width:36px;
  padding:0 9px;
  border-radius:9px;
  font-size:12.5px;
  font-weight:500;
  cursor:pointer;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:4px;
  transition:background .15s,color .15s;
  white-space:nowrap;
}
.icon-btn:hover{background:var(--surface-hover);color:var(--text)}

button.primary{
  appearance:none;
  border:none;
  background:var(--ink);
  color:var(--ink-text);
  height:40px;
  padding:0 20px;
  border-radius:var(--radius-sm);
  font-size:14px;
  font-weight:600;
  cursor:pointer;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:6px;
  white-space:nowrap;
  transition:background .15s,transform .08s,opacity .15s;
}
button.primary:hover{background:var(--ink-hover)}
button.primary:active{transform:scale(.98)}
button.primary[disabled]{opacity:.55;cursor:wait}

.row-meta{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  margin-top:10px;
  flex-wrap:wrap;
}
.opts{
  display:flex;
  align-items:center;
  gap:8px;
  font-size:13px;
  color:var(--muted);
}
.opts select{
  appearance:none;
  background:var(--surface);
  color:var(--text);
  border:1px solid var(--line);
  border-radius:9px;
  padding:6px 28px 6px 10px;
  font-size:13px;
  outline:none;
  cursor:pointer;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2371717a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat:no-repeat;
  background-position:right 8px center;
}
.opts select:focus{border-color:var(--ink)}

.history{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:6px;
  margin-top:12px;
  padding-top:12px;
  border-top:1px solid var(--line-soft);
}
.history .label{
  font-size:12px;
  color:var(--muted-2);
  display:inline-flex;
  align-items:center;
  gap:4px;
  margin-right:2px;
  flex:none;
}
.history .label svg{width:13px;height:13px}
.hitem{
  appearance:none;
  border:1px solid var(--line);
  background:var(--bg);
  color:var(--text-2);
  border-radius:999px;
  padding:4px 10px;
  font-size:12px;
  max-width:220px;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
  cursor:pointer;
  transition:border-color .15s,background .15s,color .15s;
}
.hitem:hover{background:var(--surface);border-color:#d4d4d8;color:var(--text)}
.hclear{
  appearance:none;
  border:none;
  background:transparent;
  color:var(--muted-2);
  font-size:12px;
  cursor:pointer;
  padding:4px 6px;
  border-radius:6px;
  margin-left:auto;
}
.hclear:hover{color:var(--err);background:var(--err-bg)}

/* ---------- 状态栏 ---------- */
.status{
  margin-top:16px;
  padding:11px 14px;
  border-radius:var(--radius-sm);
  background:var(--surface);
  border:1px solid var(--line-soft);
  display:flex;
  align-items:center;
  gap:9px;
  font-size:13.5px;
  color:var(--text-2);
  word-break:break-word;
}
.status.error{
  background:var(--err-bg);
  border-color:var(--err-line);
  color:var(--err);
}
.status.done{
  background:var(--ok-bg);
  border-color:var(--ok-line);
  color:var(--ok);
}
.status .st-text{
  min-width:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.spinner{
  width:15px;
  height:15px;
  border-radius:50%;
  border:2px solid var(--line);
  border-top-color:var(--ink);
  animation:spin .75s linear infinite;
  flex:none;
}
@keyframes spin{to{transform:rotate(360deg)}}

/* ---------- 结果卡片 ---------- */
.result{margin-top:16px}
.card{
  background:var(--card);
  border:1px solid var(--line);
  border-radius:var(--radius-lg);
  padding:20px;
  box-shadow:var(--shadow);
  animation:rise .22s ease;
}
@keyframes rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

.card-head{margin-bottom:14px}
.badge{
  display:inline-flex;
  align-items:center;
  gap:5px;
  font-size:12px;
  font-weight:600;
  padding:3px 10px;
  border-radius:999px;
  margin-bottom:10px;
}
.badge.ok{background:var(--ok-bg);color:var(--ok);border:1px solid var(--ok-line)}
.badge.err{background:var(--err-bg);color:var(--err);border:1px solid var(--err-line)}
.badge svg{width:13px;height:13px}

/* 可折叠标题与简介 */
.collapsible{position:relative}
.collapsible-text{
  margin:0;
  word-break:break-word;
  overflow-wrap:anywhere;
  white-space:pre-wrap;
}
.collapsible-text.clamped{
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:3;
  overflow:hidden;
}
.title-text{
  font-size:17.5px;
  font-weight:650;
  line-height:1.45;
  letter-spacing:-0.01em;
  color:var(--text);
}
.desc-text{
  margin-top:6px;
  font-size:13.5px;
  line-height:1.6;
  color:var(--muted);
}
.fold-btn{
  appearance:none;
  border:none;
  background:transparent;
  color:var(--text-2);
  font-size:12.5px;
  font-weight:600;
  padding:3px 0;
  margin-top:2px;
  cursor:pointer;
  display:inline-flex;
  align-items:center;
  gap:3px;
}
.fold-btn:hover{color:var(--ink);text-decoration:underline}

/* 作者 */
.author{
  display:flex;
  align-items:center;
  gap:10px;
  margin-bottom:12px;
}
.avatar{
  width:36px;
  height:36px;
  border-radius:50%;
  object-fit:cover;
  background:var(--surface);
  border:1px solid var(--line);
  flex:none;
}
.author-info{min-width:0}
.author .name{
  display:block;
  font-size:13.5px;
  font-weight:600;
  color:var(--text);
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.author .uid{
  display:block;
  font-size:11.5px;
  color:var(--muted-2);
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}

/* 元信息 */
.meta{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  margin:0 0 16px;
}
.meta span{
  font-size:12px;
  color:var(--muted);
  background:var(--surface);
  padding:3px 9px;
  border-radius:7px;
  line-height:1.4;
}

/* 播放器 */
.player-wrap{
  position:relative;
  border-radius:var(--radius-md);
  overflow:hidden;
  background:#09090b;
  border:1px solid var(--line);
  display:flex;
  align-items:center;
  justify-content:center;
}
video.player{
  display:block;
  width:100%;
  max-height:min(68vh,540px);
  background:#09090b;
  object-fit:contain;
}
.cover{
  display:block;
  width:100%;
  max-height:420px;
  object-fit:contain;
  background:var(--surface);
  border-radius:var(--radius-md);
  border:1px solid var(--line);
}

/* 线路切换 */
.srcbar{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  margin-top:12px;
}
.srcbtn{
  appearance:none;
  border:1px solid var(--line);
  background:var(--bg);
  color:var(--muted);
  padding:5px 12px;
  border-radius:999px;
  font-size:12px;
  font-weight:500;
  cursor:pointer;
  transition:.15s;
}
.srcbtn:hover{border-color:#d4d4d8;color:var(--text)}
.srcbtn.active{
  background:var(--ink);
  border-color:var(--ink);
  color:var(--ink-text);
  font-weight:600;
}
.srchint{
  font-size:12px;
  color:var(--muted-2);
  margin-top:6px;
  min-height:16px;
}

/* 操作按钮 */
.actions{
  display:flex;
  flex-wrap:wrap;
  gap:8px;
  margin-top:14px;
}
.btn{
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:6px;
  min-height:40px;
  padding:0 15px;
  border-radius:var(--radius-sm);
  border:1px solid var(--line);
  background:var(--bg);
  color:var(--text);
  font-size:13.5px;
  font-weight:500;
  cursor:pointer;
  transition:background .15s,border-color .15s,transform .08s;
  white-space:nowrap;
  text-decoration:none;
}
.btn:hover{background:var(--surface);border-color:#d4d4d8;text-decoration:none}
.btn:active{transform:scale(.98)}
.btn.primary-action{
  background:var(--ink);
  border-color:var(--ink);
  color:var(--ink-text);
  font-weight:600;
}
.btn.primary-action:hover{background:var(--ink-hover);border-color:var(--ink-hover)}

/* 分区标题 */
.section-title{
  display:flex;
  align-items:center;
  gap:10px;
  font-size:12.5px;
  font-weight:600;
  color:var(--muted);
  margin:22px 0 10px;
}
.section-title::after{content:"";flex:1;height:1px;background:var(--line-soft)}

/* 图集 */
.gallery{
  display:grid;
  grid-template-columns:repeat(auto-fill,minmax(140px,1fr));
  gap:10px;
}
.gallery a{
  display:block;
  border-radius:12px;
  overflow:hidden;
  border:1px solid var(--line);
  background:var(--surface);
  aspect-ratio:3/4;
  transition:transform .15s,box-shadow .15s;
}
.gallery a:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(0,0,0,.08)}
.gallery img{width:100%;height:100%;object-fit:cover;display:block}

/* 实况 */
.live-grid{
  display:grid;
  grid-template-columns:repeat(auto-fill,minmax(200px,1fr));
  gap:12px;
}
.live-item{
  border:1px solid var(--line);
  border-radius:12px;
  overflow:hidden;
  background:var(--surface);
}
.live-item img{width:100%;display:block;aspect-ratio:3/4;object-fit:cover}
.live-item video{width:100%;display:block;background:#09090b}

/* 分 P */
.parts{display:flex;flex-direction:column;gap:8px}
.part{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  padding:10px 12px;
  border-radius:12px;
  background:var(--surface);
  border:1px solid transparent;
}
.part.active{background:var(--bg);border-color:var(--ink)}
.part .p-left{min-width:0;flex:1}
.part .p-title{
  font-size:13.5px;
  color:var(--text);
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.part .p-dur{font-size:12px;color:var(--muted-2);margin-top:1px}
.part .p-actions{display:flex;align-items:center;gap:6px;flex:none}
.part .btn{min-height:32px;padding:0 10px;font-size:12px;border-radius:8px}

/* 音乐 */
.music-box{
  display:flex;
  gap:14px;
  align-items:center;
  background:var(--surface);
  border:1px solid var(--line-soft);
  border-radius:var(--radius-md);
  padding:14px;
}
.music-box .m-cover{
  width:78px;
  height:78px;
  border-radius:10px;
  object-fit:cover;
  border:1px solid var(--line);
  background:#fff;
  flex:none;
}
.music-box .m-info{flex:1;min-width:0}
.music-box .m-title{
  font-size:15px;
  font-weight:600;
  margin:0 0 2px;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
.music-box .m-sub{
  font-size:12.5px;
  color:var(--muted);
  margin:0 0 8px;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
audio{width:100%;height:34px}

/* 歌词 */
details.lyric{
  margin-top:18px;
  border-top:1px solid var(--line-soft);
  padding-top:12px;
}
details.lyric summary{
  cursor:pointer;
  font-size:13px;
  font-weight:500;
  color:var(--muted);
  user-select:none;
}
details.lyric summary:hover{color:var(--text)}
details.lyric pre{
  margin:10px 0 0;
  max-height:300px;
  overflow:auto;
  background:var(--surface);
  border:1px solid var(--line-soft);
  border-radius:12px;
  padding:12px 14px;
  font-size:12.5px;
  line-height:1.7;
  color:var(--text-2);
  white-space:pre-wrap;
  word-break:break-word;
  font-family:inherit;
}

/* 备用链接 */
.backups{display:flex;flex-direction:column;gap:6px}
.backups .bk{
  display:flex;
  gap:8px;
  align-items:center;
  background:var(--surface);
  border:1px solid var(--line-soft);
  border-radius:10px;
  padding:7px 10px;
  font-size:12.5px;
}
.backups .bk .bk-label{
  flex:none;
  font-size:11.5px;
  font-weight:600;
  color:var(--text-2);
  background:var(--bg);
  border:1px solid var(--line);
  border-radius:999px;
  padding:2px 8px;
}
.backups .bk a{
  flex:1;
  min-width:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
  color:var(--muted);
}
.backups .bk a:hover{color:var(--text);text-decoration:underline}
.backups .bk .btn{min-height:28px;padding:0 9px;font-size:12px;border-radius:7px;flex:none}

/* Toast */
.toast{
  position:fixed;
  left:50%;
  bottom:calc(24px + env(safe-area-inset-bottom));
  transform:translateX(-50%) translateY(8px);
  opacity:0;
  pointer-events:none;
  background:var(--ink);
  color:var(--ink-text);
  padding:9px 18px;
  border-radius:999px;
  font-size:13px;
  font-weight:500;
  transition:opacity .18s,transform .18s;
  z-index:20;
  box-shadow:0 8px 24px rgba(0,0,0,.16);
  max-width:calc(100vw - 32px);
  text-align:center;
}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}

footer{
  margin-top:32px;
  text-align:center;
  font-size:12px;
  color:var(--muted-2);
  line-height:1.6;
}

/* ---------- 手机端适配 ---------- */
@media (max-width:640px){
  .wrap{
    padding:calc(20px + env(safe-area-inset-top)) 14px calc(36px + env(safe-area-inset-bottom));
  }
  header.top{margin-bottom:16px}
  .logo{width:34px;height:34px;border-radius:10px}
  .brand h1{font-size:17px}
  .brand p{font-size:12px}

  .panel{
    padding:14px;
    border-radius:16px;
  }

  /* 平台标签改为单行横向滑动，避免在手机上占满半个屏幕 */
  .platforms{
    flex-wrap:nowrap;
    overflow-x:auto;
    -webkit-overflow-scrolling:touch;
    scrollbar-width:none;
    margin:0 -14px 12px;
    padding:0 14px 2px;
  }
  .platforms::-webkit-scrollbar{display:none}
  .chip{padding:6px 12px;font-size:12.5px}

  .input-box{
    flex-direction:column;
    align-items:stretch;
    padding:10px 12px 10px;
    gap:8px;
  }
  /* 16px 防止 iOS Safari 聚焦自动放大 */
  textarea#urlInput{
    font-size:16px;
    min-height:48px;
    padding:2px 0;
  }
  .input-tools{
    width:100%;
    justify-content:flex-end;
  }
  .icon-btn{
    height:38px;
    background:var(--bg);
    border:1px solid var(--line);
    color:var(--text-2);
  }
  button.primary{
    flex:1;
    height:42px;
    font-size:15px;
  }

  .history{
    flex-wrap:nowrap;
    overflow-x:auto;
    -webkit-overflow-scrolling:touch;
    scrollbar-width:none;
    margin:12px -14px 0;
    padding:12px 14px 0;
  }
  .history::-webkit-scrollbar{display:none}
  .hitem{flex:none;max-width:170px}
  .hclear{flex:none;margin-left:0}

  .card{
    padding:16px;
    border-radius:16px;
  }
  .title-text{font-size:16px}
  .desc-text{font-size:13px}
  video.player{max-height:58vh}

  .actions{
    display:grid;
    grid-template-columns:1fr 1fr;
    gap:8px;
  }
  .actions .btn.primary-action{grid-column:1 / -1;min-height:44px}
  .actions .btn{min-height:42px;width:100%}

  .gallery{grid-template-columns:repeat(2,1fr);gap:8px}
  .live-grid{grid-template-columns:1fr;gap:10px}

  .part{flex-direction:column;align-items:stretch;gap:8px}
  .part .p-title{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .part .p-actions{justify-content:flex-end}

  .music-box{flex-direction:column;align-items:flex-start}
  .music-box .m-cover{width:64px;height:64px}
  .music-box .m-info{width:100%}
  .opts select{font-size:16px}
}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <div class="brand">
      <div class="logo" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>
      </div>
      <div>
        <h1>短视频解析</h1>
        <p>去水印提取 · 视频 / 图集 / 实况 / 音乐</p>
      </div>
    </div>
  </header>

  <main>
    <section class="panel" aria-label="解析输入">
      <div class="platforms" id="platforms" role="tablist" aria-label="平台选择"></div>

      <div class="input-box">
        <textarea id="urlInput" rows="1" placeholder="粘贴分享链接或整段文案…" autocomplete="off" spellcheck="false" enterkeyhint="go"></textarea>
        <div class="input-tools">
          <button type="button" class="icon-btn" id="clearBtn" hidden aria-label="清空输入">清空</button>
          <button type="button" class="icon-btn" id="pasteBtn" aria-label="从剪贴板粘贴">粘贴</button>
          <button type="button" class="primary" id="parseBtn">解析</button>
        </div>
      </div>

      <div class="row-meta" id="neteaseOpts" hidden>
        <div class="opts">
          <label for="levelSel">音质</label>
          <select id="levelSel">
            <option value="standard">标准</option>
            <option value="exhigh">极高</option>
            <option value="lossless">无损</option>
            <option value="hires">Hi-Res</option>
            <option value="sky">沉浸环绕声</option>
            <option value="jyeffect">高清环绕声</option>
            <option value="jymaster">超清母带</option>
          </select>
        </div>
      </div>

      <div class="history" id="history" hidden></div>
    </section>

    <div class="status" id="status" role="status" aria-live="polite" hidden></div>
    <section class="result" id="result" hidden></section>
  </main>

  <footer>解析结果版权归原作者及平台所有</footer>
</div>

<div class="toast" id="toast" role="alert" aria-live="polite"></div>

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
    play: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
    download: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>',
    link: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>',
    copy: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    clock: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    alert: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>'
  };

  var state = { platform: "auto", loading: false };
  var $ = function (id) { return document.getElementById(id); };
  var inputEl = $("urlInput"), btnEl = $("parseBtn"), clearBtn = $("clearBtn"), pasteBtn = $("pasteBtn");
  var statusEl = $("status"), resultEl = $("result");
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
    t._timer = setTimeout(function () { t.classList.remove("show"); }, 1800);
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
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast("已复制"); } catch (e) { toast("复制失败"); }
    document.body.removeChild(ta);
  }

  function autoResizeInput() {
    inputEl.style.height = "auto";
    var next = Math.min(inputEl.scrollHeight, 160);
    inputEl.style.height = (next > 0 ? next : 40) + "px";
    clearBtn.hidden = !inputEl.value.length;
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
  function isHttpUrl(u) { return /^http:\\/\\//i.test(String(u || "")); }
  function safeMediaUrl(u) { return isHttpUrl(u) ? proxyUrl(u, false) : u; }
  function safeImageUrl(u) { return isHttpUrl(u) ? proxyImageUrl(u) : u; }

  function placeholderFor(id) {
    if (id === "netease") return "输入歌曲 ID 或网易云链接…";
    if (id === "jimeng") return "输入即梦作品 ID 或分享链接…";
    if (id === "doubao") return "粘贴豆包对话分享链接…";
    return "粘贴分享链接或整段文案…";
  }

  function renderPlatforms() {
    var box = $("platforms");
    box.innerHTML = "";
    PLATFORMS.forEach(function (p) {
      var b = el("button", "chip" + (state.platform === p.id ? " active" : ""), p.name);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", state.platform === p.id ? "true" : "false");
      b.addEventListener("click", function () {
        state.platform = p.id;
        renderPlatforms();
        neteaseOpts.hidden = p.id !== "netease";
        inputEl.placeholder = placeholderFor(p.id);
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

    // 网易云音乐响应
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

    // 豆包对话响应
    if (raw && (Array.isArray(raw.images) || Array.isArray(raw.videos))) {
      (raw.images || []).forEach(pushImage);
      var vids = raw.videos || [];
      if (vids.length) { vm.videoUrl = safeMediaUrl(vids[0]); vm.kind = "video"; vm.badge = "视频"; }
      for (var vi = 1; vi < vids.length; vi++) pushBackup(vids[vi], "备选 " + vi);
      if (vm.kind === "video" && vm.images.length) { vm.badge = "视频 · 图集"; }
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
    if (d.quality) vm.meta.push(["画质", d.quality]);
    if (d.level) vm.meta.push(["音质", d.level]);
    if (d.duration) vm.meta.push(["时长", d.duration + "秒"]);
    if (d.size_label) vm.meta.push(["大小", d.size_label]);
    else if (d.size) vm.meta.push(["大小", d.size + " B"]);
    if (d.publish_time) vm.meta.push(["发布", d.publish_time]);
    if (d.totalVideos) vm.meta.push(["分P", d.totalVideos]);
    if (d.vod && d.vod.definition) vm.meta.push(["清晰度", d.vod.definition]);
    if (vm.livePhotos.length) vm.meta.push(["实况", vm.livePhotos.length + "个"]);

    return vm;
  }

  function actionLink(label, icon, href, primary, download) {
    var a = el("a", "btn" + (primary ? " primary-action" : ""));
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    if (download) a.setAttribute("download", "");
    if (icon) a.innerHTML = icon;
    a.appendChild(document.createTextNode(label));
    return a;
  }

  function actionButton(label, icon, onClick) {
    var b = el("button", "btn");
    b.type = "button";
    b.addEventListener("click", onClick);
    if (icon) b.innerHTML = icon;
    b.appendChild(document.createTextNode(label));
    return b;
  }

  /**
   * 过长标题/简介自动折叠为 3 行，仅在真实溢出时显示「展开 / 收起」按钮。
   */
  function createCollapsible(tag, cls, text) {
    var wrap = el("div", "collapsible");
    var content = el(tag, "collapsible-text clamped " + cls, text);
    var toggle = el("button", "fold-btn", "展开");
    toggle.type = "button";
    toggle.hidden = true;
    var expanded = false;

    toggle.addEventListener("click", function () {
      expanded = !expanded;
      content.classList.toggle("clamped", !expanded);
      toggle.textContent = expanded ? "收起" : "展开";
    });

    wrap.appendChild(content);
    wrap.appendChild(toggle);
    wrap._checkOverflow = function () {
      if (expanded) return;
      var overflow = content.scrollHeight > content.clientHeight + 2;
      toggle.hidden = !overflow;
    };
    return wrap;
  }

  function renderResult(vm) {
    resultEl.innerHTML = "";
    var card = el("div", "card");

    var head = el("div", "card-head");
    var badge = el("span", "badge ok");
    badge.innerHTML = ICONS.check;
    badge.appendChild(document.createTextNode(vm.badge));
    head.appendChild(badge);

    var foldables = [];
    if (vm.title) {
      var titleNode = createCollapsible("h2", "title-text", vm.title);
      head.appendChild(titleNode);
      foldables.push(titleNode);
    }
    if (vm.desc) {
      var descNode = createCollapsible("p", "desc-text", vm.desc);
      head.appendChild(descNode);
      foldables.push(descNode);
    }
    card.appendChild(head);

    if (vm.authorName || vm.authorAvatar) {
      var au = el("div", "author");
      if (vm.authorAvatar) {
        var av = el("img", "avatar");
        av.src = vm.authorAvatar;
        av.alt = "";
        av.loading = "lazy";
        av.referrerPolicy = "no-referrer";
        av.addEventListener("error", function () { av.style.display = "none"; });
        au.appendChild(av);
      }
      var info = el("div", "author-info");
      info.appendChild(el("span", "name", vm.authorName || "未知作者"));
      if (vm.authorId) info.appendChild(el("span", "uid", "ID " + vm.authorId));
      au.appendChild(info);
      card.appendChild(au);
    }

    if (vm.meta.length) {
      var meta = el("div", "meta");
      vm.meta.forEach(function (m) { meta.appendChild(el("span", "", m[0] + " · " + m[1])); });
      card.appendChild(meta);
    }

    // 播放器与操作按钮
    var lineHint = null, switchTimer = null;
    function isProxyUrl(u) { return String(u || "").indexOf("/api/proxy?") === 0; }
    function downloadUrlFor(u) {
      if (isProxyUrl(u)) return u.replace(/download=(true|false)/, "download=true");
      return proxyUrl(u, true);
    }

    if (vm.videoUrl && vm.kind !== "music") {
      var sources = [];
      (function () {
        function addSource(u, label) {
          if (!u || typeof u !== "string") return;
          for (var si = 0; si < sources.length; si++) if (sources[si].url === u) return;
          sources.push({ url: u, label: label || "" });
        }
        addSource(vm.videoUrl, "主线路");
        vm.backups.forEach(function (b, i) { addSource(b.url, b.label || ("备选 " + (i + 1))); });
        if (vm.videoUrl.indexOf("/api/proxy") !== 0) addSource(proxyUrl(vm.videoUrl, false), "代理线路");
      })();

      var wrap = el("div", "player-wrap");
      var video = el("video", "player");
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.referrerPolicy = "no-referrer";
      if (vm.cover) video.poster = vm.cover;
      wrap.appendChild(video);
      card.appendChild(wrap);

      var srcBar = null, dlLink = null, directLink = null, curIndex = 0;

      function updateActions() {
        var u = sources[curIndex] ? sources[curIndex].url : vm.videoUrl;
        if (dlLink) dlLink.href = downloadUrlFor(u);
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
        if (lineHint) lineHint.textContent = "当前：" + (s.label || ("线路 " + (idx + 1)));
        updateActions();
        if (auto && idx > 0) toast("已自动切换至 " + (s.label || ("备选 " + idx)));
        clearTimeout(switchTimer);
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
          lineHint.textContent = "在线播放失败，可尝试直接下载";
        }
      });

      if (sources.length > 1) {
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
      dlLink = actionLink("下载视频", ICONS.download, downloadUrlFor(vm.videoUrl), true, true);
      var copyBtn = actionButton("复制直链", ICONS.copy, function () { copyText(sources[curIndex] ? sources[curIndex].url : vm.videoUrl); });
      directLink = actionLink("打开直链", ICONS.link, vm.videoUrl, false, false);
      actions.appendChild(dlLink);
      actions.appendChild(copyBtn);
      actions.appendChild(directLink);
      card.appendChild(actions);
      applySource(0, false);
    } else if (vm.videoUrl && vm.kind === "music") {
      var mActions = el("div", "actions");
      mActions.style.marginTop = "0";
      mActions.style.marginBottom = "14px";
      mActions.appendChild(actionLink("下载音频", ICONS.download, downloadUrlFor(vm.videoUrl), true, true));
      mActions.appendChild(actionButton("复制直链", ICONS.copy, function () { copyText(vm.videoUrl); }));
      mActions.appendChild(actionLink("打开直链", ICONS.link, vm.videoUrl, false, false));

      var box = el("div", "music-box");
      if (vm.music && vm.music.cover) {
        var mc = el("img", "m-cover");
        mc.src = vm.music.cover;
        mc.alt = "";
        mc.referrerPolicy = "no-referrer";
        box.appendChild(mc);
      }
      var minfo = el("div", "m-info");
      minfo.appendChild(el("p", "m-title", (vm.music && vm.music.title) || vm.title || "未知歌曲"));
      minfo.appendChild(el("p", "m-sub", [vm.music && vm.music.author, vm.desc].filter(Boolean).join(" · ")));
      var audio = el("audio");
      audio.controls = true;
      audio.preload = "none";
      audio.referrerPolicy = "no-referrer";
      audio.src = vm.videoUrl;
      minfo.appendChild(audio);
      box.appendChild(minfo);
      card.appendChild(box);
      card.appendChild(el("div", "", "")).style.height = "12px";
      card.appendChild(mActions);
    } else if (vm.cover && vm.kind !== "images" && vm.kind !== "live") {
      var cov = el("img", "cover");
      cov.src = vm.cover;
      cov.alt = "";
      cov.loading = "lazy";
      cov.referrerPolicy = "no-referrer";
      card.appendChild(cov);
    }

    // 分 P
    if (vm.parts.length > 1 || (vm.parts.length === 1 && vm.parts[0].url !== vm.videoUrl)) {
      card.appendChild(el("div", "section-title", "分 P 列表"));
      var parts = el("div", "parts");
      var player = card.querySelector("video.player");
      vm.parts.forEach(function (part, idx) {
        var row = el("div", "part" + (part.url === vm.videoUrl ? " active" : ""));
        var left = el("div", "p-left");
        left.appendChild(el("div", "p-title", "P" + (idx + 1) + " · " + part.title));
        if (part.duration) left.appendChild(el("div", "p-dur", part.duration + " 秒"));
        row.appendChild(left);
        var right = el("div", "p-actions");
        var play = actionButton("播放", ICONS.play, function () {
          clearTimeout(switchTimer);
          if (player) {
            player.src = part.url;
            if (vm.cover) player.poster = vm.cover;
            player.load();
            player.play().catch(function () {});
          }
          if (lineHint) lineHint.textContent = "当前：P" + (idx + 1) + " · " + part.title;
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

    // 背景音乐（视频附带）
    if (vm.music && vm.music.url && vm.kind !== "music") {
      card.appendChild(el("div", "section-title", "背景音乐"));
      var mbox = el("div", "music-box");
      if (vm.music.cover) {
        var mcc = el("img", "m-cover");
        mcc.src = vm.music.cover;
        mcc.alt = "";
        mcc.referrerPolicy = "no-referrer";
        mbox.appendChild(mcc);
      }
      var bgInfo = el("div", "m-info");
      bgInfo.appendChild(el("p", "m-title", vm.music.title || "背景音乐"));
      bgInfo.appendChild(el("p", "m-sub", vm.music.author || ""));
      var maudio = el("audio");
      maudio.controls = true;
      maudio.preload = "none";
      maudio.referrerPolicy = "no-referrer";
      maudio.src = vm.music.url;
      bgInfo.appendChild(maudio);
      mbox.appendChild(bgInfo);
      card.appendChild(mbox);
    }

    // 图片
    if (vm.images.length) {
      card.appendChild(el("div", "section-title", "图片 · " + vm.images.length + " 张"));
      var gallery = el("div", "gallery");
      vm.images.forEach(function (img) {
        var a = el("a");
        a.href = img;
        a.target = "_blank";
        a.rel = "noopener";
        var im = el("img");
        im.src = img;
        im.alt = "";
        im.loading = "lazy";
        im.referrerPolicy = "no-referrer";
        a.appendChild(im);
        gallery.appendChild(a);
      });
      card.appendChild(gallery);
    }

    // 实况
    if (vm.livePhotos.length) {
      card.appendChild(el("div", "section-title", "实况 · " + vm.livePhotos.length + " 个"));
      var lg = el("div", "live-grid");
      vm.livePhotos.forEach(function (lp) {
        var item = el("div", "live-item");
        if (lp.image) {
          var li = el("img");
          li.src = lp.image;
          li.alt = "";
          li.loading = "lazy";
          li.referrerPolicy = "no-referrer";
          item.appendChild(li);
        }
        if (lp.video) {
          var lv = el("video");
          lv.controls = true;
          lv.playsInline = true;
          lv.preload = "none";
          lv.referrerPolicy = "no-referrer";
          lv.src = lp.video;
          item.appendChild(lv);
        }
        lg.appendChild(item);
      });
      card.appendChild(lg);
    }

    // 歌词
    if (vm.lyric) {
      var det = el("details", "lyric");
      det.appendChild(el("summary", "", "查看歌词"));
      det.appendChild(el("pre", "", vm.lyric + (vm.tlyric ? "\\n\\n—— 翻译 ——\\n" + vm.tlyric : "")));
      card.appendChild(det);
    }

    // 备用直链
    if (vm.backups.length) {
      card.appendChild(el("div", "section-title", "备用直链"));
      var bk = el("div", "backups");
      vm.backups.forEach(function (b) {
        var row = el("div", "bk");
        row.appendChild(el("span", "bk-label", b.label || "备选"));
        var a = el("a", "", b.url);
        a.href = b.url;
        a.target = "_blank";
        a.rel = "noopener";
        row.appendChild(a);
        row.appendChild(actionButton("复制", "", function () { copyText(b.url); }));
        bk.appendChild(row);
      });
      card.appendChild(bk);
    }

    resultEl.appendChild(card);
    resultEl.hidden = false;

    // 渲染后再检测标题/简介是否溢出 3 行，决定是否显示「展开」按钮
    requestAnimationFrame(function () {
      foldables.forEach(function (f) { f._checkOverflow(); });
    });
  }

  function setStatus(kind, text) {
    statusEl.hidden = false;
    statusEl.className = "status" + (kind === "error" ? " error" : kind === "done" ? " done" : "");
    statusEl.innerHTML = "";
    if (kind === "loading") {
      statusEl.appendChild(el("span", "spinner"));
      statusEl.appendChild(el("span", "st-text", text || "正在解析…"));
    } else if (kind === "error") {
      statusEl.innerHTML = ICONS.alert;
      statusEl.appendChild(el("span", "st-text", text || ""));
    } else {
      statusEl.innerHTML = ICONS.check;
      statusEl.appendChild(el("span", "st-text", text || ""));
    }
  }

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem("sv_history_v1") || "[]"); } catch (e) { return []; }
  }
  function saveHistory(item) {
    var list = loadHistory().filter(function (x) { return !(x.input === item.input && x.platform === item.platform); });
    list.unshift(item);
    list = list.slice(0, 6);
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
      var text = h.title ? h.title.slice(0, 16) : h.input.slice(0, 28);
      var b = el("button", "hitem", text);
      b.type = "button";
      b.title = h.input;
      b.addEventListener("click", function () {
        state.platform = h.platform || "auto";
        renderPlatforms();
        neteaseOpts.hidden = state.platform !== "netease";
        inputEl.placeholder = placeholderFor(state.platform);
        inputEl.value = h.input;
        autoResizeInput();
        runParse();
      });
      historyEl.appendChild(b);
    });
    var clear = el("button", "hclear", "清空");
    clear.type = "button";
    clear.addEventListener("click", function () {
      try { localStorage.removeItem("sv_history_v1"); } catch (e) {}
      renderHistory();
    });
    historyEl.appendChild(clear);
  }

  function runParse() {
    if (state.loading) return;
    var input = inputEl.value.trim();
    if (!input) {
      setStatus("error", "请先粘贴分享链接");
      inputEl.focus();
      return;
    }

    state.loading = true;
    btnEl.disabled = true;
    btnEl.textContent = "解析中…";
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
          try { data = JSON.parse(text); } catch (e) { throw new Error("返回格式异常（HTTP " + res.status + "）"); }
          return { status: res.status, data: data };
        });
      })
      .then(function (r) {
        var raw = r.data;
        var ok = raw && (raw.code === 200 || raw.status === 200);
        if (!ok) {
          var msg = (raw && (raw.msg || raw.error || raw.message)) || ("解析失败（HTTP " + r.status + "）");
          setStatus("error", msg);
          return;
        }
        var vm = normalize(raw, state.platform);
        setStatus("done", "解析成功");
        renderResult(vm);
        saveHistory({ platform: state.platform, input: input, title: vm.title || "", ts: Date.now() });
      })
      .catch(function (err) {
        var msg = err && err.name === "AbortError" ? "请求超时，请重试" : ("请求失败：" + (err && err.message ? err.message : err));
        setStatus("error", msg);
      })
      .then(function () {
        clearTimeout(timer);
        state.loading = false;
        btnEl.disabled = false;
        btnEl.textContent = "解析";
      });
  }

  clearBtn.addEventListener("click", function () {
    inputEl.value = "";
    autoResizeInput();
    inputEl.focus();
  });

  pasteBtn.addEventListener("click", function () {
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (text) {
        if (text) {
          inputEl.value = text.trim();
          autoResizeInput();
          toast("已粘贴");
        } else {
          toast("剪贴板为空");
        }
      }, function () {
        inputEl.focus();
        toast("请长按或 Ctrl+V 粘贴");
      });
    } else {
      inputEl.focus();
      toast("请长按或 Ctrl+V 粘贴");
    }
  });

  inputEl.addEventListener("input", autoResizeInput);
  inputEl.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      runParse();
    }
  });
  btnEl.addEventListener("click", runParse);

  renderPlatforms();
  renderHistory();
  autoResizeInput();
})();
</script>
</body>
</html>
`;
