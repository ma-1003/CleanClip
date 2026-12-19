#!/usr/bin/env bash
# 一键部署到自己的 Cloudflare 账号（macOS / Linux / WSL / Git Bash）
# 用法: ./deploy.sh            正常测试并部署
#       ./deploy.sh --dry-run  只构建校验，不发布
#       SKIP_TEST=1 ./deploy.sh 跳过单元测试
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "未找到 node，请先安装 Node.js 18+：https://nodejs.org/" >&2
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "==> 安装依赖 (npm install)"
  npm install
fi

if [ "${SKIP_TEST:-0}" != "1" ]; then
  echo "==> 运行单元测试"
  npm test
fi

# 未提供 API Token 且本机未登录时，走浏览器设备码授权
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  if ! npx cf auth whoami 2>/dev/null | grep -q '"authenticated": true'; then
    echo "==> 尚未登录 Cloudflare，启动授权（按提示在浏览器输入设备码）"
    npx cf auth login
  fi
fi

echo "==> 部署到 Cloudflare Workers"
npx cf deploy "$@"
