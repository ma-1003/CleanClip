param(
    [switch]$DryRun,
    [switch]$SkipTest,
    [switch]$Commit,
    [string]$Message = "chore: deploy"
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "==> 项目目录: $PSScriptRoot" -ForegroundColor Cyan

# 1. 检查 Node.js 与依赖
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "未找到 node，请先安装 Node.js"
}
if (-not (Test-Path "node_modules")) {
    Write-Host "==> 未检测到 node_modules，执行 npm install ..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install 失败" }
}

# 1.5 检查 Cloudflare 登录状态（未设置 API Token 且未登录时走设备码授权）
if (-not $DryRun -and -not $env:CLOUDFLARE_API_TOKEN) {
    $who = (npx cf auth whoami 2>$null | Out-String)
    if ($who -notmatch '"authenticated":\s*true') {
        Write-Host "==> 尚未登录 Cloudflare，启动授权（按提示在浏览器输入设备码）..." -ForegroundColor Yellow
        npx cf auth login
        if ($LASTEXITCODE -ne 0) { throw "cf auth login 失败" }
    }
}

# 2. 运行单元测试
if (-not $SkipTest) {
    Write-Host "==> 运行单元测试 (npm test) ..." -ForegroundColor Cyan
    npm test
    if ($LASTEXITCODE -ne 0) { throw "单元测试未通过，已取消部署" }
}

# 3. 可选：提交本地变更
if ($Commit) {
    $dirty = git status --porcelain
    if ($dirty) {
        Write-Host "==> 提交本地变更: $Message" -ForegroundColor Cyan
        git add -A
        git commit -m $Message
        if ($LASTEXITCODE -ne 0) { throw "git commit 失败" }
    } else {
        Write-Host "==> 工作区干净，跳过 git commit" -ForegroundColor DarkGray
    }
}

# 4. 部署到 Cloudflare Workers (使用 cf CLI)
if ($DryRun) {
    Write-Host "==> 执行试运行构建 (npm run dry-run) ..." -ForegroundColor Cyan
    npm run dry-run
    if ($LASTEXITCODE -ne 0) { throw "dry-run 失败" }
    Write-Host "==> dry-run 完成（未实际发布）" -ForegroundColor Green
} else {
    Write-Host "==> 部署到 Cloudflare Workers (npm run deploy) ..." -ForegroundColor Cyan
    npm run deploy
    if ($LASTEXITCODE -ne 0) {
        throw "部署失败。若提示未登录，请先执行: npx cf auth login"
    }
    Write-Host ""
    Write-Host "==> 部署完成！访问地址见上方 Deploy 输出（*.workers.dev 或 cloudflare.config.ts 中配置的自定义域名）" -ForegroundColor Green
}
