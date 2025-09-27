# VPN管理系统

一个基于Cloudflare Workers和D1的完整VPN管理系统，采用前后端分离架构。

## 功能特性

- 🔐 用户认证与授权
- 💳 多种支付方式支持（支付宝、微信、PayPal）
- 📊 完整的数据统计和报表
- 🌐 多语言支持
- 📱 移动端适配
- 🔒 高级安全功能
- 📈 推广分销系统
- 💰 财务管理
- 🖥️ 管理员后台
- 🚀 高性能优化
- 📝 完善的日志和监控系统

## 技术栈

### 前端
- React 18
- TypeScript
- Vite
- Tailwind CSS

### 后端
- Cloudflare Workers
- Hono框架
- TypeScript
- D1数据库

## 快速开始

### 环境要求
- Node.js 16+
- npm 或 yarn
- Git

### 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 环境配置

1. 复制环境变量示例文件：
```bash
cp .env.example .env
```

2. 根据实际情况修改环境变量配置。

### 开发环境启动

```bash
# 使用启动脚本（推荐）
# Linux/Mac: chmod +x scripts/dev.sh && ./scripts/dev.sh
# Windows: scripts\dev.bat

# 或手动启动
# 启动后端开发服务器
cd backend
npm run dev

# 启动前端开发服务器
cd ../frontend
npm run dev
```

## Git推送

### 快速推送到GitHub

```bash
# 使用Git推送脚本（推荐）
# Linux/Mac: chmod +x scripts/git-push.sh && ./scripts/git-push.sh
# Windows: scripts\git-push.bat
```

详细的Git推送说明请参考 [GIT_PUSH_GUIDE.md](./GIT_PUSH_GUIDE.md) 文档。

## 项目结构

```
vpn-management-system/
├── backend/                 # 后端代码
├── frontend/               # 前端代码
├── scripts/                # 部署脚本
│   ├── dev.sh             # Linux/Mac开发环境启动脚本
│   ├── dev.bat            # Windows开发环境启动脚本
│   ├── deploy.sh          # Linux/Mac Cloudflare部署脚本
│   ├── deploy.bat         # Windows Cloudflare部署脚本
│   ├── git-push.sh        # Linux/Mac Git推送脚本
│   └── git-push.bat       # Windows Git推送脚本
├── .vscode/               # VS Code配置
│   ├── launch.json        # 调试配置
│   ├── tasks.json         # 任务配置
│   └── extensions.json    # 扩展推荐
├── .env.example           # 环境变量示例
├── .gitignore
├── README.md
├── PROJECT_SUMMARY.md     # 项目详细文档
├── LOCAL_DEPLOYMENT_GUIDE.md  # 本地部署指南
├── CLOUDFLARE_DEPLOYMENT_GUIDE.md  # Cloudflare部署指南
├── STEP_BY_STEP_DEPLOYMENT.md  # 分步部署指南
├── GIT_PUSH_GUIDE.md     # Git推送指南
└── api_tests.http         # API测试文件
```

## 部署

### 本地部署

详细的本地部署说明请参考 [LOCAL_DEPLOYMENT_GUIDE.md](./LOCAL_DEPLOYMENT_GUIDE.md) 文档。

### Cloudflare部署

详细的Cloudflare部署说明请参考 [CLOUDFLARE_DEPLOYMENT_GUIDE.md](./CLOUDFLARE_DEPLOYMENT_GUIDE.md) 文档。

#### 快速部署到Cloudflare

```bash
# 使用部署脚本（推荐）
# Linux/Mac: chmod +x scripts/deploy.sh && ./scripts/deploy.sh
# Windows: scripts\deploy.bat
```

### 分步部署指南

详细的分步部署说明请参考 [STEP_BY_STEP_DEPLOYMENT.md](./STEP_BY_STEP_DEPLOYMENT.md) 文档。

## 贡献

欢迎提交Issue和Pull Request。

## 许可证

MIT