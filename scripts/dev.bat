@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo =========================================
echo VPN管理系统本地开发环境启动脚本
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
echo 设置本地数据库...
echo =========================================

REM 检查数据库是否存在
wrangler d1 execute local-vpn-db --local --command="SELECT name FROM sqlite_master WHERE type='table';" >nul 2>&1
if %errorlevel% neq 0 (
    echo 创建本地D1数据库...
    wrangler d1 create local-vpn-db --local
    if %errorlevel% neq 0 (
        echo 错误: 数据库创建失败
        pause
        exit /b 1
    )
    echo 执行数据库初始化脚本...
    wrangler d1 execute local-vpn-db --local --file=./db/schema.sql
    if %errorlevel% neq 0 (
        echo 错误: 数据库初始化失败
        pause
        exit /b 1
    )
    wrangler d1 execute local-vpn-db --local --file=./db/seed.sql
    if %errorlevel% neq 0 (
        echo 错误: 示例数据导入失败
        pause
        exit /b 1
    )
) else (
    echo 本地数据库已存在，跳过创建
)

echo =========================================
echo 启动后端服务器...
echo =========================================
REM 在后台启动后端服务器
start "Backend Server" /min npm run dev

REM 等待后端服务器启动
echo 等待后端服务器启动...
timeout /t 5 /nobreak >nul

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
echo 启动前端服务器...
echo =========================================
REM 在后台启动前端服务器
start "Frontend Server" /min npm run dev

echo =========================================
echo 开发环境启动完成！
echo =========================================
echo 前端地址: http://localhost:3000
echo 后端地址: http://localhost:8787
echo.
echo 测试账户:
echo 管理员: admin / admin123
echo 普通用户: user / user123
echo.
echo 按任意键关闭此窗口...
echo =========================================

pause >nul