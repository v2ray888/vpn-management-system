#!/bin/bash

# VPN管理系统本地开发环境启动脚本

echo "========================================="
echo "VPN管理系统本地开发环境启动脚本"
echo "========================================="

# 检查Node.js是否安装
if ! command -v node &> /dev/null; then
    echo "错误: Node.js 未安装，请先安装 Node.js 16.0 或更高版本"
    exit 1
fi

# 检查npm是否安装
if ! command -v npm &> /dev/null; then
    echo "错误: npm 未安装，请先安装 npm"
    exit 1
fi

# 检查wrangler是否安装
if ! command -v wrangler &> /dev/null; then
    echo "警告: Wrangler CLI 未安装，正在安装..."
    npm install -g wrangler
fi

# 检查是否已登录Cloudflare
echo "检查Cloudflare登录状态..."
wrangler whoami &> /dev/null
if [ $? -ne 0 ]; then
    echo "请先登录Cloudflare账户:"
    wrangler login
fi

# 检查环境变量文件
if [ ! -f ".env" ]; then
    echo "创建环境变量文件..."
    cp .env.example .env
    echo "请编辑 .env 文件，设置必要的环境变量"
    read -p "按Enter键继续..."
fi

# 进入后端目录
cd backend

echo "========================================="
echo "安装后端依赖..."
echo "========================================="
npm install

echo "========================================="
echo "设置本地数据库..."
echo "========================================="

# 检查数据库是否存在
wrangler d1 execute local-vpn-db --local --command="SELECT name FROM sqlite_master WHERE type='table';" &> /dev/null
if [ $? -ne 0 ]; then
    echo "创建本地D1数据库..."
    wrangler d1 create local-vpn-db --local
    echo "执行数据库初始化脚本..."
    wrangler d1 execute local-vpn-db --local --file=./db/schema.sql
    wrangler d1 execute local-vpn-db --local --file=./db/seed.sql
else
    echo "本地数据库已存在，跳过创建"
fi

echo "========================================="
echo "启动后端服务器..."
echo "========================================="
# 在后台启动后端服务器
npm run dev &
BACKEND_PID=$!

# 等待后端服务器启动
echo "等待后端服务器启动..."
sleep 5

# 返回项目根目录
cd ..

# 进入前端目录
cd frontend

echo "========================================="
echo "安装前端依赖..."
echo "========================================="
npm install

echo "========================================="
echo "启动前端服务器..."
echo "========================================="
# 在后台启动前端服务器
npm run dev &
FRONTEND_PID=$!

echo "========================================="
echo "开发环境启动完成！"
echo "========================================="
echo "前端地址: http://localhost:3000"
echo "后端地址: http://localhost:8787"
echo ""
echo "测试账户:"
echo "管理员: admin / admin123"
echo "普通用户: user / user123"
echo ""
echo "按 Ctrl+C 停止所有服务"
echo "========================================="

# 等待用户中断
trap 'echo "正在停止服务..."; kill $BACKEND_PID $FRONTEND_PID; exit' INT
wait