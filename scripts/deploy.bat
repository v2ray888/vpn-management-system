@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo =========================================
echo VPN管理系统Cloudflare部署脚本
echo =========================================

REM 检查Node.js是否安装
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误: Node.js 未安装，请先安装 Node.js 16.0 或更高版本
    pause
    exit /b 1
)

REM 检查npm是否安装
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误: npm 未安装，请先安装 npm
    pause
    exit /b 1
)

REM 检查wrangler是否安装
wrangler --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 警告: Wrangler CLI 未安装，正在安装...
    npm install -g wrangler
)

REM 检查是否已登录Cloudflare
echo 检查Cloudflare登录状态...
wrangler whoami >nul 2>&1
if %errorlevel% neq 0 (
    echo 请先登录Cloudflare账户:
    wrangler login
)

REM 检查环境变量文件
if not exist ".env" (
    echo 创建环境变量文件...
    copy .env.example .env
    echo 请编辑 .env 文件，设置必要的环境变量
    pause
)

REM 进入后端目录
cd backend

echo =========================================
echo 安装后端依赖...
echo =========================================
npm install
if %errorlevel% neq 0 (
    echo 错误: 后端依赖安装失败
    pause
    exit /b 1
)

echo =========================================
echo 构建后端...
echo =========================================
npm run build
if %errorlevel% neq 0 (
    echo 错误: 后端构建失败
    pause
    exit /b 1
)

echo =========================================
echo 设置生产数据库...
echo =========================================

REM 检查数据库是否存在
wrangler d1 execute vpn-db --command="SELECT name FROM sqlite_master WHERE type='table';" >nul 2>&1
if %errorlevel% neq 0 (
    echo 创建生产D1数据库...
    wrangler d1 create vpn-db
    if %errorlevel% neq 0 (
        echo 错误: 数据库创建失败
        pause
        exit /b 1
    )
    echo 执行数据库初始化脚本...
    wrangler d1 execute vpn-db --file=./db/schema.sql
    if %errorlevel% neq 0 (
        echo 错误: 数据库初始化失败
        pause
        exit /b 1
    )
    wrangler d1 execute vpn-db --file=./db/seed.sql
    if %errorlevel% neq 0 (
        echo 错误: 示例数据导入失败
        pause
        exit /b 1
    )
) else (
    echo 生产数据库已存在，跳过创建
)

echo =========================================
echo 部署后端到Cloudflare Workers...
echo =========================================
wrangler deploy
if %errorlevel% neq 0 (
    echo 错误: 后端部署失败
    pause
    exit /b 1
)

REM 获取Workers域名
for /f "tokens=*" %%a in ('wrangler whoami ^| findstr /r "https://"') do set WORKERS_DOMAIN=%%a
echo 后端部署成功，访问地址: %WORKERS_DOMAIN%

REM 返回项目根目录
cd ..

REM 进入前端目录
cd frontend

echo =========================================
echo 安装前端依赖...
echo =========================================
npm install
if %errorlevel% neq 0 (
    echo 错误: 前端依赖安装失败
    pause
    exit /b 1
)

echo =========================================
echo 构建前端...
echo =========================================
npm run build
if %errorlevel% neq 0 (
    echo 错误: 前端构建失败
    pause
    exit /b 1
)

echo =========================================
echo 部署前端到Cloudflare Pages...
echo =========================================

REM 检查是否已创建Pages项目
wrangler pages project list | findstr /C:"vpn-management-system-frontend" >nul
if %errorlevel% neq 0 (
    echo 创建Pages项目...
    npx wrangler pages project create vpn-management-system-frontend --production-branch main
    if %errorlevel% neq 0 (
        echo 错误: Pages项目创建失败
        pause
        exit /b 1
    )
)

REM 部署静态文件
npx wrangler pages deploy dist --project-name vpn-management-system-frontend
if %errorlevel% neq 0 (
    echo 错误: 前端部署失败
    pause
    exit /b 1
)

REM 获取Pages域名
for /f "tokens=*" %%a in ('wrangler pages project list ^| findstr /C:"vpn-management-system-frontend" ^| findstr /r "https://"') do set PAGES_DOMAIN=%%a
echo 前端部署成功，访问地址: %PAGES_DOMAIN%

echo =========================================
echo 部署完成！
echo =========================================
echo 前端地址: %PAGES_DOMAIN%
echo 后端地址: %WORKERS_DOMAIN%
echo.
echo 测试账户:
echo 管理员: admin / admin123
echo 普通用户: user / user123
echo.
echo 请更新前端环境变量 VITE_API_BASE_URL 为后端地址
echo =========================================

pause