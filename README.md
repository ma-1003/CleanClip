# short-videos-workers

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/ma-1003/short-videos-workers) [![CI](https://github.com/ma-1003/short-videos-workers/actions/workflows/ci.yml/badge.svg)](https://github.com/ma-1003/short-videos-workers/actions/workflows/ci.yml)

一个运行在 Cloudflare Workers 上的短视频去水印解析服务：单 Worker 多路由，全部为原生 JS 模块，无第三方运行时依赖（仅网易云解析使用 `nodejs_compat` 的 `node:crypto`）。自带一个单页前端，浏览器打开 Worker 地址即可粘贴分享链接、在线播放和下载。

- 支持视频、图集、实况（Live Photo）、背景音乐、网易云歌曲
- 所有接口返回结构化 JSON，方便接入自己的程序
- 不依赖登录 Cookie（可选 Secret 提升清晰度）
- 内置媒体代理，解决防盗链 403

## 支持平台

| 平台 | 路由 | 说明 |
|---|---|---|
| 抖音 | `GET/POST /api/douyin?url=` | 视频 / 图集 / 实况，原画直链、多档备选直链 |
| 小红书 | `GET/POST /api/xiaohongshu?url=` | 视频 / 图集 / 实况（⚠️ CF 上不可用，国内部署可用） |
| 快手 | `GET/POST /api/kuaishou?url=` | 视频 / 图集（⚠️ CF 上不可用，国内部署可用） |
| 微博 | `GET/POST /api/weibo?url=` | 视频，多画质选择，媒体默认经 `/api/proxy` 转发 |
| 今日头条 | `GET/POST /api/toutiao?url=` | 视频 |
| 哔哩哔哩 | `GET/POST /api/bilibili?url=` | 视频、分 P 合集（⚠️ CF 上不可用，国内部署可用） |
| 皮皮搞笑 | `GET/POST /api/pipigx?url=` | 视频 |
| 皮皮虾 | `GET/POST /api/ppxia?url=` | 视频 / 图集 |
| 最右 | `GET/POST /api/zuiyou?url=` | 视频 |
| 即梦 AI | `GET/POST /api/jimeng` | 视频，入参 `id` 或 `url`（JSON / 表单 / 纯文本） |
| 豆包对话 | `GET/POST /api/doubao/duihua?url=` | 对话中的无水印图片 / 视频 |
| 网易云音乐 | `GET/POST /api/netease`（别名 `/api/wyy`） | 参数 `ids` 或 `url` + `level` + `type=text\|down\|json`（⚠️ CF 上不可用，国内部署可用） |
| 聚合入口 | `GET/POST /api/sv?url=` | 按链接关键词自动分发到单平台 |
| 媒体代理 | `GET /api/proxy?proxyurl=&type=&mediatype=&download=` | 流式转发，解决防盗链 403 |

入参 `url` 支持整段分享文案（自动提取其中链接），GET 请求里未编码的 `&` 不会截断分享文本。

需要登录 Cookie 的平台（如抖音主页批量解析、豆包视频、旧版微博爬虫）不包含在本项目中。

## 部署到自己的 Cloudflare

### 方式一：一键部署（推荐）

点击顶部 **Deploy to Cloudflare** 按钮，登录自己的 Cloudflare 账号后按向导操作。Cloudflare 会把仓库克隆到你的 GitHub 并自动构建、部署到你的 Worker，本地无需安装任何东西。部署完成后会得到一个 `https://<worker名>.<你的子域>.workers.dev` 地址。

> 仓库同时包含 `wrangler.jsonc` 和 `cloudflare.config.ts`，Deploy 按钮按官方规则使用 `wrangler.jsonc`，不涉及下方 `cloudflare.config.ts` 里的自定义域名配置。

### 方式二：本地一键脚本

Windows：

```powershell
.\deploy.bat              # 检查依赖 → 跑单测 → 必要时登录 → 部署
.\deploy.bat -DryRun      # 只构建校验，不发布
.\deploy.bat -SkipTest    # 跳过单元测试
```

macOS / Linux / WSL / Git Bash：

```bash
./deploy.sh               # 检查依赖 → 跑单测 → 必要时设备码登录 → 部署
./deploy.sh --dry-run     # 只构建校验，不发布
```

脚本使用 Cloudflare 官方 CLI（`cf`）：未登录时会启动设备码授权（按提示在浏览器输入设备码）；也可以提前设置 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 环境变量免交互。

### 方式三：手动命令

```bash
npm install
npx cf auth login      # 设备码授权：浏览器打开 https://dash.cloudflare.com/oauth2/device/verify 输入设备码
npx cf deploy
```

本地开发 / 测试：

```bash
npx cf dev             # 本地 workerd
npm test               # 单元测试
npm run dry-run        # 只构建不发布
```

### 部署前请改的地方

1. **自定义域名**：`cloudflare.config.ts` 里的 `domains` 是示例域名，部署到自己的账号前请改成你自己的域名，或删掉这一行（删掉后默认走 `workers.dev`）。用 Deploy 按钮部署时不会读取它。
2. **Worker 名称**：`cloudflare.config.ts` 的 `worker.name` 与 `wrangler.jsonc` 的 `name` 默认都是 `short-videos-api`，可以改成你喜欢的名字。
3. **代理白名单**：`PROXY_ALLOWED_SUFFIXES` 已内置常用媒体 CDN 域名，公网部署不要改成 `*`，否则等于开放代理。

### GitHub Actions

仓库自带两个工作流（`.github/workflows/`）：

| 工作流 | 触发 | 内容 |
|---|---|---|
| `ci.yml` | push 到 main、所有 PR | `npm ci` → `npm test` → `npx cf build`，无需任何密钥 |
| `deploy.yml` | PR、push 到 main、手动触发 | 安装 → 单测 → 构建 → `cf deploy --prebuilt --dry-run`；仅 push 到 main 时真正部署 |

启用自动部署，在 GitHub 仓库 **Settings → Secrets and variables → Actions** 添加两个 Repository secrets：

| Secret | 说明 |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare Dashboard → My Profile → API Tokens → Create Token，模板选 **Edit Cloudflare Workers**（需要 Workers Scripts:Edit；使用自定义域名再加 Workers Routes:Edit、Zone:Read） |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Dashboard 账号主页的 Account ID |

或命令行添加（不要把 token 写进仓库）：

```bash
gh secret set CLOUDFLARE_API_TOKEN
gh secret set CLOUDFLARE_ACCOUNT_ID
```

没有配置这两个 secret 的 fork 不会报错：`deploy.yml` 会检测到缺少 token 并跳过部署步骤，CI 仍会跑测试和构建。

## 前端页面

浏览器打开 Worker 根路径即为单页前端：

- 选择平台（或「自动识别」），粘贴分享链接或整段分享文案，点「解析」
- 视频：内置播放器，支持多线路（主线路 → 备选 → 代理线路）自动切换、下载、复制直链
- 图集 / 实况：网格展示，点击查看原图
- 最近解析记录保存在浏览器本地（localStorage）
- **说明**：线上 Cloudflare 前端默认隐藏了受出口 IP 限制的 **小红书、快手、B站、网易云** 四个入口（后端路由仍保留）；部署在国内服务器或接入国内中转后，在 `src/web/page.js` 的 `PLATFORMS` 数组中取消隐藏即可恢复。

`Accept: application/json` 或 curl 访问根路径仍返回 JSON 路由表；`/api` 始终返回 JSON。

## API 说明

### 请求

```bash
# GET
curl "https://<你的域名>/api/douyin?url=https%3A%2F%2Fv.douyin.com%2Fxxxx%2F"

# POST JSON / 表单 / 纯文本分享文案
curl -X POST "https://<你的域名>/api/douyin" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://v.douyin.com/xxxx/"}'

# 聚合入口
curl "https://<你的域名>/api/sv?url=<encodeURIComponent(分享链接)>"
```

### 响应

统一信封：

```json
{
  "code": 200,
  "msg": "解析成功",
  "data": {
    "type": "video",
    "title": "视频标题",
    "author": { "name": "作者", "id": "123", "avatar": "https://..." },
    "cover": "https://...",
    "url": "https://...",
    "quality": "original",
    "duration": 118.7,
    "size": 6076185,
    "size_label": "5.79MB",
    "publish_time": "2025-06-03 17:00:00",
    "video_backup": ["https://..."],
    "images": [],
    "live_photo": [],
    "music": { "title": "", "author": "", "url": "", "cover": "" }
  }
}
```

- `code`：`200` 成功；`400` 参数/链接错误；`404` 未找到有效内容；`500` 上游请求失败
- 各平台字段略有差异（例如 B 站返回 `videos` 分 P 数组、音乐返回 `name`/`ar_name`/`lyric` 等），以实际响应为准；页面会展示完整原始 JSON
- 视频直链有时效性，请解析后尽快使用

## 配置

### 环境变量

`wrangler.jsonc` 的 `vars` / `cloudflare.config.ts` 的 `env`：

| 变量 | 说明 |
|---|---|
| `PROXY_ALLOWED_SUFFIXES` | `/api/proxy` 目标域名后缀白名单，逗号分隔；`*` 表示不限制（不建议） |
| `DOUYIN_VID_MAX` | 可选，抖音实况批量 vid 解析上限，默认 30；免费版子请求上限 50 时建议降到 10 |
| `WEIBO_PROXY_BASE` | 可选，微博媒体代理前缀，默认 `<当前域名>/api/proxy?type=weibo&proxyurl=` |

### 可选 Secrets

不配置也能运行，配置后可提升清晰度或成功率：

| Secret | 说明 |
|---|---|
| `BILI_COOKIE` | B 站 Cookie（如 `SESSDATA=...`），用于 1080P 等高码率 |
| `KS_COOKIE` | 快手 Cookie |
| `XHS_COOKIE` | 小红书 Cookie |
| `NETEASE_COOKIE` | 网易云 `MUSIC_U` |

## 已知问题与限制

### Cloudflare 出口 IP 导致部分平台不可用（重要）

Cloudflare Workers 的请求从 Cloudflare 海外机房 IP 发出，以下平台会按 IP 做风控或地区限制，**部署到 Cloudflare 后无法稳定拿到内容**（本地或国内网络运行正常），因此线上前端已将这 4 个平台暂时屏蔽（后端接口仍保留）：

| 平台 | 线上（Cloudflare） | 本地直接调用 | 实测现象与原因 |
|---|---|---|---|
| 小红书 | ❌（前端已屏蔽） | ✅ | 实测 `xhslink.com/o/3MJKnJwVpCX` 短链跳转失败无法提取笔记 ID；历史测试也出现风控空壳页 |
| 哔哩哔哩 | ❌（前端已屏蔽） | ✅ | 实测 `BV1GJ411x7h7` 返回 `0 解析失败！`（上游对 Cloudflare 出口 IP 返回 HTTP 412） |
| 网易云音乐 | ❌（前端已屏蔽） | ✅ | 实测歌曲 `347230` 返回 `400 信息获取不完整！`（上游判定为不可播放地区，`url: null`） |
| 快手 | ❌（前端已屏蔽） | ✅ | 实测 `3x5645upptz4jyu` 超时约 34s 返回 `500 页面内容获取失败`（修复 UA/Client Hints 矛盾及 `GET` 重定向后仍复现） |

其余平台（抖音、微博、今日头条、皮皮搞笑、皮皮虾、最右、即梦、豆包对话、媒体代理）在 Cloudflare 上可正常使用。

**解决办法**：上述 4 个平台经同一份源码的「CF 线上 vs 本地」对照实测证实属于出口网络/IP 限制，**部署在国内服务器上即可解决**（直接复用现有 `src/platforms/*.js` 模块），或在 Cloudflare Worker 中把这 4 个受限平台的请求转发到国内服务器/国内云函数中转出口；恢复后在 `src/web/page.js` 的 `PLATFORMS` 中重新加回对应入口即可。

### 国内访问速度

- `*.workers.dev` 域名在国内访问慢且不稳定，绑定自定义域名后可达性会改善，但流量仍经 Cloudflare 境外节点，解析耗时仍偏高（跨境多次请求）
- 需要真正的大陆访问速度，请部署到国内服务器 + 备案域名

### 播放与媒体相关

- 抖音原画直链常为 H.265 (HEVC) 编码，部分手机浏览器不支持；前端会自动切换到备选的 H.264 线路，也可手动切换线路
- 抖音等 CDN 拒绝带第三方 Referer 的请求（403）；页面已全局不发送 Referer，并通过 `/api/proxy` 作为兜底线路
- 小红书、皮皮搞笑、最右等部分上游直链是 `http://`，前端会自动经同源 `/api/proxy` 转发，避免 https 页面的混合内容拦截
- 仅作者自己可见或已删除的抖音作品，上游不返回数据，属正常失败
- 小红书笔记链接需要携带有效的 `xsec_token`，否则无法访问
- 视频直链带签名和有效期，过期需重新解析

### 配额与合规

- Workers 免费版：10ms CPU/次、50 子请求/次、10 万请求/天；付费版（$5/月）：30s CPU、1000 子请求/次。解析大页面较多的平台建议使用付费版
- `/api/proxy` 在免费版大量转发视频/大文件可能触及 Cloudflare 服务条款限制，公网部署请配置白名单
- 解析结果版权归原作者及平台所有，请遵守相关平台条款与法律法规，仅用于学习与个人用途

## 目录结构

```
src/
├── index.js              # 路由表 + CORS 预检 + 统一异常处理
├── lib/
│   ├── http.js           # 超时 fetch、手动跟随 302（每跳保留自定义头）
│   ├── input.js          # url 入参解析（GET 原始 query / POST JSON / 表单 / 纯文本）
│   ├── response.js       # 统一 { code, msg, data } 信封与响应头
│   └── text.js           # 大小标签、东八区时间、HTML 实体解码等
├── platforms/            # 每个平台一个模块，导出 handle(request, env)
│   ├── douyin.js  xiaohongshu.js  kuaishou.js  weibo.js  toutiao.js  bilibili.js
│   ├── pipigx.js  ppxia.js  zuiyou.js  jimeng.js  doubao-chat.js  netease.js
│   ├── sv.js             # 聚合入口
│   └── proxy.js          # 媒体代理
└── web/
    └── page.js           # 单页前端（内联 HTML/CSS/JS）
test/                     # node:test 单元测试
.github/workflows/        # CI / 自动部署
```

## 许可

[MIT](LICENSE)
