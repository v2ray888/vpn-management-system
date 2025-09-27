# VPN管理系统本地部署指南

本指南将帮助您在本地环境中部署和调试VPN管理系统。

## 前提条件

在开始之前，请确保您的系统已安装以下软件：

- Node.js 16.0 或更高版本
- npm 或 yarn 包管理器
- Git

## 1. 克隆项目

首先，从GitHub克隆项目到本地：

```bash
git clone https://github.com/your-username/vpn-management-system.git
cd vpn-management-system
```

## 2. 环境配置

### 2.1 复制环境变量文件

```bash
cp .env.example .env
```

### 2.2 编辑环境变量

使用您喜欢的编辑器打开 `.env` 文件，并根据您的实际情况修改以下配置：

```env
# 数据库配置
DB_ID=local-vpn-db

# JWT配置
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# 支付配置（仅用于测试，生产环境请使用真实配置）
ALIPAY_APP_ID=test-alipay-app-id
ALIPAY_PRIVATE_KEY=test-alipay-private-key
WECHAT_APP_ID=test-wechat-app-id
WECHAT_APP_SECRET=test-wechat-app-secret
WECHAT_MCH_ID=test-wechat-mch-id
WECHAT_API_KEY=test-wechat-api-key
PAYPAL_CLIENT_ID=test-paypal-client-id
PAYPAL_CLIENT_SECRET=test-paypal-client-secret

# 站点配置
SITE_URL=http://localhost:3000
```

## 3. 后端部署

### 3.1 安装依赖

```bash
cd backend
npm install
```

### 3.2 设置本地数据库

由于我们使用的是Cloudflare D1数据库，在本地开发时，我们可以使用Wrangler CLI来模拟D1数据库。

#### 3.2.1 安装Wrangler CLI

```bash
npm install -g wrangler
```

#### 3.2.2 登录Cloudflare账户

```bash
wrangler login
```

#### 3.2.3 创建本地D1数据库

```bash
wrangler d1 create local-vpn-db --local
```

#### 3.2.4 执行数据库初始化脚本

```bash
wrangler d1 execute local-vpn-db --local --file=./db/schema.sql
wrangler d1 execute local-vpn-db --local --file=./db/seed.sql
```

### 3.3 配置Wrangler

编辑 `backend/wrangler.toml` 文件，确保有以下配置：

```toml
[[d1_databases]]
binding = "DB"
database_name = "local-vpn-db"
database_id = "local-vpn-db"

# 添加本地开发配置
[env.local]
[[env.local.d1_databases]]
binding = "DB"
database_name = "local-vpn-db"
database_id = "local-vpn-db"
```

### 3.4 启动后端开发服务器

```bash
npm run dev
```

后端服务器将在 `http://localhost:8787` 启动。

## 4. 前端部署

### 4.1 安装依赖

```bash
cd ../frontend
npm install
```

### 4.2 配置API地址

编辑 `frontend/.env` 文件，设置后端API地址：

```env
VITE_API_BASE_URL=http://localhost:8787
```

### 4.3 启动前端开发服务器

```bash
npm run dev
```

前端应用将在 `http://localhost:3000` 启动。

## 5. 调试指南

### 5.1 后端调试

#### 5.1.1 使用VS Code调试

1. 在VS Code中打开项目
2. 在 `backend` 目录下创建 `.vscode/launch.json` 文件：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Backend",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/wrangler",
      "args": ["dev", "--local", "--port", "8787"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen",
      "cwd": "${workspaceFolder}"
    }
  ]
}
```

3. 按F5启动调试

#### 5.1.2 使用Chrome DevTools调试

1. 在 `backend/src/index.ts` 中添加以下代码以启用Chrome DevTools：

```typescript
// 仅在开发环境中启用
if (process.env.NODE_ENV !== 'production') {
  require('inspector').open(9229, '0.0.0.0', true)
}
```

2. 启动后端服务器：

```bash
npm run dev
```

3. 在Chrome浏览器中访问 `chrome://inspect`，点击"Open dedicated DevTools for Node"

### 5.2 前端调试

#### 5.2.1 使用React Developer Tools

1. 在Chrome浏览器中安装React Developer Tools扩展
2. 打开开发者工具（F12），切换到"Components"或"Profiler"选项卡

#### 5.2.2 使用VS Code调试

1. 在 `frontend` 目录下创建 `.vscode/launch.json` 文件：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Frontend",
      "type": "chrome",
      "request": "launch",
      "url": "http://localhost:3000",
      "webRoot": "${workspaceFolder}/src",
      "sourceMapPathOverrides": {
        "webpack:///src/*": "${webRoot}/*"
      }
    }
  ]
}
```

2. 按F5启动调试

### 5.3 数据库调试

#### 5.3.1 查看数据库内容

```bash
# 查看所有表
wrangler d1 execute local-vpn-db --local --command="SELECT name FROM sqlite_master WHERE type='table';"

# 查看用户表
wrangler d1 execute local-vpn-db --local --command="SELECT * FROM users LIMIT 10;"

# 查看套餐表
wrangler d1 execute local-vpn-db --local --command="SELECT * FROM plans LIMIT 10;"
```

#### 5.3.2 重置数据库

```bash
# 删除数据库
wrangler d1 delete local-vpn-db --local

# 重新创建数据库
wrangler d1 create local-vpn-db --local

# 重新执行初始化脚本
wrangler d1 execute local-vpn-db --local --file=./db/schema.sql
wrangler d1 execute local-vpn-db --local --file=./db/seed.sql
```

## 6. 常见问题解决

### 6.1 后端启动失败

**问题**：`Error: Cannot find module 'hono'`

**解决方案**：
```bash
cd backend
npm install
```

**问题**：`Error: D1 database not found`

**解决方案**：
1. 确保已创建本地D1数据库：`wrangler d1 create local-vpn-db --local`
2. 检查 `wrangler.toml` 配置是否正确

### 6.2 前端启动失败

**问题**：`Error: Cannot find module 'react'`

**解决方案**：
```bash
cd frontend
npm install
```

**问题**：`Failed to fetch` API请求失败

**解决方案**：
1. 确保后端服务器已启动：`cd backend && npm run dev`
2. 检查 `frontend/.env` 中的 `VITE_API_BASE_URL` 配置是否正确

### 6.3 数据库连接问题

**问题**：`Error: Database connection failed`

**解决方案**：
1. 确保已登录Cloudflare账户：`wrangler login`
2. 重新创建本地数据库：`wrangler d1 create local-vpn-db --local`

## 7. 测试账户

系统初始化时会创建以下测试账户：

### 管理员账户
- 用户名：admin
- 密码：admin123
- 角色：admin

### 普通用户账户
- 用户名：user
- 密码：user123
- 角色：user

## 8. 开发技巧

### 8.1 热重载

- 后端：修改代码后，服务器会自动重启
- 前端：修改代码后，浏览器会自动刷新

### 8.2 日志查看

- 后端日志会显示在终端中
- 前端日志可以在浏览器开发者工具的Console选项卡中查看

### 8.3 断点调试

- 在VS Code中，可以在代码行号左侧点击设置断点
- 在Chrome DevTools中，可以在Sources选项卡中设置断点

## 9. 部署到生产环境

当您完成本地开发和测试后，可以参考 `PROJECT_SUMMARY.md` 文件中的"部署说明"部分，将系统部署到生产环境。

---

祝您开发愉快！如有任何问题，请随时提问。