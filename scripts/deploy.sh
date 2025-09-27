#!/bin/bash

# VPN管理系统Cloudflare部署脚本

echo "========================================="
echo "VPN管理系统Cloudflare部署脚本"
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
echo "构建后端..."
echo "========================================="
npm run build

echo "========================================="
echo "设置生产数据库..."
echo "========================================="

# 检查数据库是否存在
wrangler d1 execute vpn-db --command="SELECT name FROM sqlite_master WHERE type='table';" &> /dev/null
if [ $? -ne 0 ]; then
    echo "创建生产D1数据库..."
    wrangler d1 create vpn-db
    echo "执行数据库初始化脚本..."
    wrangler d1 execute vpn-db --file=./db/schema.sql
    wrangler d1 execute vpn-db --file=./db/seed.sql
else
    echo "生产数据库已存在，跳过创建"
fi

echo "========================================="
echo "部署后端到Cloudflare Workers..."
echo "========================================="
wrangler deploy

# 获取Workers域名
WORKERS_DOMAIN=$(wrangler whoami | grep -o 'https://[^ ]*' | head -1)
echo "后端部署成功，访问地址: $WORKERS_DOMAIN"

# 返回项目根目录
cd ..

# 进入前端目录
cd frontend

echo "========================================="
echo "安装前端依赖..."
echo "========================================="
npm install

echo "========================================="
echo "构建前端..."
echo "========================================="
npm run build

echo "========================================="
echo "部署前端到Cloudflare Pages..."
echo "========================================="

# 检查是否已创建Pages项目
wrangler pages project list | grep -q "vpn-management-system-frontend"
if [ $? -ne 0 ]; then
    echo "创建Pages项目..."
    npx wrangler pages project create vpn-management-system-frontend --production-branch main
fi

# 部署静态文件
npx wrangler pages deploy dist --project-name vpn-management-system-frontend

# 获取Pages域名
PAGES_DOMAIN=$(wrangler pages project list | grep -A 2 "vpn-management-system-frontend" | grep -o 'https://[^ ]*' | head -1)
echo "前端部署成功，访问地址: $PAGES_DOMAIN"

echo "========================================="
echo "部署完成！"
echo "========================================="
echo "前端地址: $PAGES_DOMAIN"
echo "后端地址: $WORKERS_DOMAIN"
echo ""
echo "测试账户:"
echo "管理员: admin / admin123"
echo "普通用户: user / user123"
echo ""
echo "请更新前端环境变量 VITE_API_BASE_URL 为后端地址"
echo "========================================="