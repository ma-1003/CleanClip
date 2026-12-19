# short-videos-workers

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/ma-1003/short-videos-workers) [![CI](https://github.com/ma-1003/short-videos-workers/actions/workflows/ci.yml/badge.svg)](https://github.com/ma-1003/short-videos-workers/actions/workflows/ci.yml)

[jiuhunwl/short_videos](https://github.com/jiuhunwl/short_videos) 中**免 Cookie** 解析接口的 Cloudflare Workers 移植版。
单 Worker 多路由，全部为 JS 模块，零第三方运行时依赖（网易云解析使用 `nodejs_compat` 的 `node:crypto`）。

浏览器直接打开 `https://sv.littlepony.tech/` 即为单页前端：选平台 / 粘贴分享链接 → 播放视频、看图集、听音乐并下载；`Accept: application/json` 或 curl 访问根路径仍返回 JSON 路由表。

## 接口列表

| 路由 | 来源 | 说明 |
|---|---|---|
| `GET/POST /api/douyin?url=` | `api/douyin-cloudflare workers/workers.js` | 抖音视频/图集/实况，免 Cookie，原画直链 |
| `GET /api/proxy?proxyurl=&type=&mediatype=&download=` | `cf_sv_proxy/worker.js` | 媒体直链防盗链代理（流式转发） |
| `GET/POST /api/sv?url=` | `api/sv.php` | 聚合入口，按关键词自动分发到单平台 |
| `GET/POST /api/jimeng` | `api/jimengai/` | 即梦 AI 视频，入参 `id` 或 `url`（JSON/表单/纯文本） |
| `GET/POST /api/doubao/duihua?url=` | `api/doubao/duihua/duihua.php` | 豆包对话无水印图片/视频提取 |
| `GET/POST /api/pipigx?url=` | `api/pipigx.php` | 皮皮搞笑 |
| `GET/POST /api/ppxia?url=` | `api/ppxia.php` | 皮皮虾 |
| `GET/POST /api/zuiyou?url=` | `api/zuiyou.php` | 最右 |
| `GET/POST /api/toutiao?url=` | `api/toutiao.php` | 今日头条 |
| `GET/POST /api/weibo?url=` | `api/weibo.php` | 微博视频（媒体地址默认走本 Worker `/api/proxy`） |
| `GET/POST /api/bilibili?url=` | `api/bilibili/BilibiliParser.php` | B 站视频 & 分 P 合集 |
| `GET/POST /api/kuaishou?url=` | `api/kuaishou/` | 快手视频/图集 |
| `GET/POST /api/xiaohongshu?url=` | `api/xiaohongshu/` | 小红书视频/图集/实况 |
| `GET/POST /api/netease`（别名 `/api/wyy`） | `api/wyy.py` | 网易云音乐，参数 `ids`/`url` + `level` + `type=text\|down\|json` |

入参 `url` 支持整段分享文案；GET 请求沿用源项目的原始 query 截取逻辑，未编码的 `&` 不会截断分享文本。

### 未移植（需要 Cookie / 登录态）

- `api/douyin-home/`：抖音主页批量解析，必须登录 Cookie
- `api/doubao/video/`：豆包视频，代码硬编码 `ttwid` Cookie
- `api/weibo_v.php`：硬编码 Cookie 的旧版微博爬虫，功能已被 `/api/weibo` 覆盖

## 目录结构

```
src/
├── index.js              # 路由表 + CORS 预检 + 统一异常处理
├── lib/
│   ├── http.js           # 超时 fetch、手动跟随 302（每跳保留自定义头）
│   ├── input.js          # url 入参解析（GET 原始 query / POST JSON / 表单 / 纯文本）
│   ├── response.js       # 统一 { code, msg, data } 信封与响应头
│   └── text.js           # 大小标签、东八区时间、HTML 实体解码等
└── platforms/            # 每个平台一个模块，导出 handle(request, env)
```

## 部署

### 方式一：一键部署到自己的 Cloudflare（推荐）

点击上面的 **Deploy to Cloudflare** 按钮，登录自己的 Cloudflare 账号后按向导操作：Cloudflare 会把仓库克隆到你的 GitHub 并自动构建部署到你的 Worker，无需本地安装任何东西。

- 仓库同时包含 `wrangler.jsonc` 和 `cloudflare.config.ts`，Deploy 按钮按官方规则使用 `wrangler.jsonc`，不涉及下面的自定义域名问题
- 部署完成后会得到一个 `https://<你的worker名>.<你的子域>.workers.dev` 地址，页面和全部接口直接可用
- 可选：在 Cloudflare 后台给 Worker 添加自己的自定义域名

### 方式二：本地一键脚本

Windows：

```powershell
.\deploy.bat              # 等价于 .\deploy.ps1：检查依赖 → 跑单测 → 必要时登录 → cf deploy
.\deploy.bat -DryRun      # 只构建校验不发布
.\deploy.bat -SkipTest    # 跳过单元测试
```

macOS / Linux / WSL / Git Bash：

```bash
./deploy.sh               # 检查依赖 → 跑单测 → 必要时设备码登录 → cf deploy
./deploy.sh --dry-run     # 只构建校验不发布
```

脚本内部使用 Cloudflare 官方 CLI（`cf`）：未登录时会启动设备码授权（浏览器打开提示的地址输入设备码）；也可以提前设置 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 环境变量免交互。

### 方式三：手动命令

```bash
npm install
npx cf auth login      # 设备授权：浏览器打开 https://dash.cloudflare.com/oauth2/device/verify 输入设备码
npx cf deploy
```

本地开发 / 测试：

```bash
npx cf dev                # 本地 workerd
npm test                  # node:test 单元测试
npm run dry-run           # 只构建不发布，检查产物
```

### Fork / 自己部署时注意

1. **自定义域名**：`cloudflare.config.ts` 里的 `domains: ["sv.littlepony.tech"]` 是作者账号下的域名。用 `cf deploy` 部署到自己的账号前，请把它改成你自己的域名，或删掉这一行（删掉后默认走 `workers.dev`）。
2. **Worker 名称**：`cloudflare.config.ts` 的 `worker.name` 和 `wrangler.jsonc` 的 `name` 都是 `short-videos-api`，想避免和已有 Worker 冲突可以改掉。
3. **可选 Secrets**：`BILI_COOKIE` / `KS_COOKIE` / `XHS_COOKIE` / `NETEASE_COOKIE`，不配也能跑；配了用 `npx cf workers secrets put <NAME>` 或 Dashboard 添加。
4. **免费版配额**：免费版 10ms CPU、50 子请求/次；抖音实况批量建议设 `DOUYIN_VID_MAX=10`，解析大页面较多的平台建议上付费版（$5/月）。

### GitHub Actions

仓库自带两个工作流（`.github/workflows/`）：

| 工作流 | 触发 | 内容 |
|---|---|---|
| `ci.yml` | push 到 main、所有 PR | `npm ci` → `npm test` → `npx cf build`，不需要任何密钥 |
| `deploy.yml` | PR、push 到 main、手动触发 | 安装 → 单测 → `cf build` → `cf deploy --prebuilt --dry-run`；仅 push 到 main 时真正 `cf deploy --prebuilt` |

启用自动部署只需要在 GitHub 仓库 **Settings → Secrets and variables → Actions** 添加两个 Repository secrets：

| Secret | 说明 |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare Dashboard → My Profile → API Tokens → Create Token，模板选 **Edit Cloudflare Workers**（需包含 Workers Scripts:Edit；用自定义域名再加 Workers Routes:Edit / Zone:Read） |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Dashboard 账号主页右侧的 Account ID |

也可以命令行添加（不要把 token 写进仓库）：

```bash
gh secret set CLOUDFLARE_API_TOKEN
gh secret set CLOUDFLARE_ACCOUNT_ID
```

没配置这两个 secret 的 fork 不会报错：`deploy.yml` 会检测到缺少 token 并跳过部署步骤，CI 仍会跑测试和构建。

线上地址（作者部署）：`https://sv.littlepony.tech`（自定义域，子域名绑定在 `littlepony.tech` 下）；备用 workers.dev：`https://short-videos-api.1262571564.workers.dev`

## 环境变量

`wrangler.jsonc` 的 `vars`：

| 变量 | 说明 |
|---|---|
| `PROXY_ALLOWED_SUFFIXES` | `/api/proxy` 目标域名后缀白名单，逗号分隔；`*` 表示不限制（不建议公网开放） |
| `DOUYIN_VID_MAX` | 可选，抖音实况批量 vid 解析上限，默认 30；免费版子请求上限 50 时建议降到 10 |
| `WEIBO_PROXY_BASE` | 可选，微博媒体代理前缀，默认 `<当前域名>/api/proxy?type=weibo&proxyurl=` |

可选 Secrets（不配置也能跑，只是清晰度/成功率受限）：

| Secret | 说明 |
|---|---|
| `BILI_COOKIE` | B 站 Cookie（如 `SESSDATA=...`），用于 1080P 等高码率 |
| `KS_COOKIE` | 快手 Cookie，源码中默认传空 |
| `XHS_COOKIE` | 小红书 Cookie |
| `NETEASE_COOKIE` | 网易云 `MUSIC_U`，默认空（免登录） |

```bash
npx wrangler secret put BILI_COOKIE
```

## 与 PHP 原版的差异

- **运行环境**：Workers fetch 自动解压，不发送 `Accept-Encoding`；`Connection`/`Content-Length`/`Host` 等头无效已移除；`toutiao.php` 中非 ASCII 的占位 `Cookie: 自行更新` 无法通过 fetch 头校验，已去掉。
- **重定向**：统一改为 `redirect: "manual"` 手动跟随，保证每跳保留 `Referer`/`Cookie`（Workers 自动 follow 跨域会丢自定义头）。
- **抖音**：`workers.js` 原样迁移，仅把实况批量上限改为可由 `DOUYIN_VID_MAX` 配置。
- **代理**：`cf_sv_proxy` 原样迁移，白名单默认取 `PROXY_ALLOWED_SUFFIXES`。
- **微博**：原版拼接的第三方代理 `svproxy.168299.xyz` 改为本 Worker `/api/proxy`。
- **聚合**：`/api/sv` 直接调用平台模块 handler，不再 HTTP 自请求。
- **网易云**：Flask 路由 → Worker handler；`cryptography` 的 AES-ECB → `node:crypto` 的 `aes-128-ecb`；响应结构保持一致。
- **JSON 数字类型**：PHP 的 `json_encode(..., 480)` 含 `JSON_NUMERIC_CHECK`，会把数字字符串转成数字；JS 版保留原始类型，个别字段（如 `author.id`）可能仍是字符串。
- **HTML 解析**：豆包对话用 `HTMLRewriter` 替代 `DOMDocument`；小红书/快手沿用正则提取 `window.__INITIAL_STATE__` 等页面状态。

## 配额与风险提示

- Workers 免费版：10ms CPU/次、50 子请求/次、10 万请求/天；付费版（$5/月）：30s CPU、1000 子请求/次。小红书/快手/豆包对话/抖音实况批量建议用付费版。
- Cloudflare 出口为共享数据中心 IP，小红书、快手、B 站、网易云可能触发风控或地区限制，需线上实测；被卡时可让 Worker 转发到自有 VPS 中转。
- `/api/proxy` 在免费版大量转发视频/大文件可能触及 Cloudflare 服务条款限制，公网部署请配置白名单。

## 线上实测记录（2026-12-19）

部署地址 `https://short-videos-api.1262571564.workers.dev`，用真实分享链接逐平台验证：

| 接口 | 线上（Cloudflare 出口） | 本地 workerd | 备注 |
|---|---|---|---|
| `/api/douyin` | ✅ | ✅ | 公开可访问的作品可解析；`status_self_see`（仅作者可见）作品上游本身无 `aweme_detail` |
| `/api/weibo` | ✅ | ✅ | 已加 Sina Visitor 匿名 cookie（`genvisitor2`，非登录），否则 302 到访客校验页 |
| `/api/toutiao` | ✅ | ✅ | 桌面页已改为 JS 挑战页；改用 `m.toutiao.com` + 移动 UA 解析 `articleInfo` 再调 VOD `GetPlayInfo` |
| `/api/pipigx` | ✅ | ✅ | 上游 `videos` 现在是以视频 id 为 key 的对象，已兼容 |
| `/api/ppxia` | ✅ | — | |
| `/api/zuiyou` | ✅ | — | 注意接口返回的是明文 http 视频/封面地址 |
| `/api/kuaishou` | ⚠️ 时好时坏 | ✅ | 边缘节点到快手页面偶发被风控（`页面内容获取失败`），需重试或中转 |
| `/api/xiaohongshu` | ❌ | ✅ | Cloudflare 出口拿到的是 10KB 左右的空壳页（无 `__INITIAL_STATE__`），本地正常；代码已加重试与 `xsec_token` 兜底 |
| `/api/bilibili` | ❌ | ✅ | Cloudflare 出口 IP 对 `api.bilibili.com` 直接 412（`biliapi.net/.com` 同样） |
| `/api/netease` | ❌ | ✅ | Cloudflare 出口 IP 被网易云判定为不可播放地区（`url:null, code:404`） |

小红书 / B 站 / 网易云（以及快手偶发）属于 Cloudflare 出口 IP 的线路问题，代码层面无法绕过，需国内中转。

### 媒体直链下载验证（2026-12-19）

不只验证 JSON，把各接口返回的视频直链实际下载下来检查了 MP4 结构（ftyp / mvhd / trak 编码器）：

| 接口 | 下载结果 | 时长 | 编码 | 分辨率 |
|---|---|---|---|---|
| `/api/douyin` | 完整下载 6,076,185 B | 118.70s | hvc1 + mp4a | 720x1280 |
| `/api/weibo`（经 `/api/proxy`） | 完整下载 2,426,542 B | 18.00s | avc1 + mp4a | 1080x1920 |
| `/api/toutiao` | 完整下载 7,693,290 B | 75.44s | avc1 + mp4a | 576x1024 |
| `/api/kuaishou` | 完整下载 2,769,082 B | 9.47s | avc1 + mp4a | 720x1280 |
| `/api/ppxia` | 完整下载 747,469 B | 11.60s | avc1 + mp4a | 540x960 |
| `/api/pipigx` | Range 206，总长 80,325,800 B | — | video/mp4 | — |
| `/api/zuiyou` | Range 206，总长 14,357,257 B | — | video/mp4 | — |

- 所有视频 `ftyp` 为 `isom`，含 `vide`/`soun` 轨道；封面图实测 `image/jpeg` / `image/webp` 可下载。
- 微博直链（`f.video.weibocdn.com`）不带 Referer 返回 403，经 `/api/proxy` 带 `Referer: https://weibo.com/` 正常；白名单已补 `weibocdn.com`。
- 抖音/头条/快手/皮皮虾/最右直链无需 Referer 即可下载。
- 皮皮搞笑 `thumb` 可能是负数导致旧封面地址 404，已改为优先使用上游 `cover_urls[0]`。
