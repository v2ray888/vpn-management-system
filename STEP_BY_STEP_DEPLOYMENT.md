# VPN管理系统Cloudflare分步部署指南

本指南提供了将VPN管理系统部署到Cloudflare的详细步骤，包括所有必要的命令和配置。

## 第1步：准备工作

### 1.1 安装必要的软件

确保您的系统已安装以下软件：

```bash
# 检查Node.js版本（需要16.0+）
node --version

# 检查npm版本
npm --version
```

如果未安装Node.js，请从 [Node.js官网](https://nodejs.org/) 下载并安装。

### 1.2 安装Wrangler CLI

```bash
# 全局安装Wrangler CLI
npm install -g wrangler

# 验证安装
wrangler --version
```

### 1.3 登录Cloudflare账户

```bash
# 登录Cloudflare账户
wrangler login
```

这将在浏览器中打开一个页面，请按照提示完成登录。

### 1.4 验证登录

```bash
# 验证登录状态
wrangler whoami
```

如果显示了您的Cloudflare账户信息，说明登录成功。

## 第2步：准备项目

### 2.1 克隆项目（如果尚未克隆）

```bash
# 克隆项目
git clone https://github.com/your-username/vpn-management-system.git

# 进入项目目录
cd vpn-management-system
```

### 2.2 安装后端依赖

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install

# 返回项目根目录
cd ..
```

### 2.3 安装前端依赖

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 返回项目根目录
cd ..
```

## 第3步：配置环境变量

### 3.1 创建环境变量文件

```bash
# 复制环境变量示例文件
cp .env.example .env
```

### 3.2 编辑环境变量文件

使用您喜欢的编辑器打开 `.env` 文件，并根据以下说明配置环境变量：

```bash
# 使用nano编辑器（Linux/Mac）
nano .env

# 或使用VS Code（需要已安装）
code .env
```

#### 环境变量说明

```env
# 数据库配置（将在步骤4中设置）
DB_ID=your-database-id-here

# JWT配置（请使用强密码）
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# 支付配置（请使用您的实际支付应用配置）
ALIPAY_APP_ID=your-alipay-app-id
ALIPAY_PRIVATE_KEY=your-alipay-private-key
WECHAT_APP_ID=your-wechat-app-id
WECHAT_APP_SECRET=your-wechat-app-secret
WECHAT_MCH_ID=your-wechat-mch-id
WECHAT_API_KEY=your-wechat-api-key
PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret

# 站点配置（请使用您的实际域名）
SITE_URL=https://your-domain.com
```

### 3.3 保存环境变量文件

保存并关闭编辑器。

## 第4步：设置D1数据库

### 4.1 创建D1数据库

```bash
# 进入后端目录
cd backend

# 创建D1数据库
wrangler d1 create vpn-db
```

执行后，您将看到类似以下的输出：

```
✅ Successfully created DB 'vpn-db'
[[d1_databases]]
binding = "DB" # i.e. available in your Worker on env.DB
database_name = "vpn-db"
database_id = "your-database-id-here"
```

请记下 `database_id` 的值，将其更新到 `.env` 文件中的 `DB_ID`。

### 4.2 更新环境变量

重新编辑 `.env` 文件，将步骤4.1中获取的 `database_id` 更新到 `DB_ID`：

```env
DB_ID=your-database-id-here
```

### 4.3 执行数据库初始化脚本

```bash
# 执行数据库结构初始化脚本
wrangler d1 execute vpn-db --file=./db/schema.sql

# 执行示例数据初始化脚本
wrangler d1 execute vpn-db --file=./db/seed.sql
```

## 第5步：配置Wrangler

### 5.1 编辑wrangler.toml文件

```bash
# 编辑wrangler.toml文件
nano wrangler.toml
```

### 5.2 更新wrangler.toml配置

将文件内容更新为以下配置（请根据您的实际情况修改）：

```toml
name = "vpn-management-system"
main = "src/index.ts"
compatibility_date = "2023-01-01"

# D1数据库绑定
[[d1_databases]]
binding = "DB"
database_name = "vpn-db"
database_id = "your-database-id-here"  # 请替换为您的实际数据库ID

# 环境变量
[env.production]
[env.production.vars]
JWT_SECRET = "your-super-secret-jwt-key-change-this-in-production"  # 请替换为您的实际JWT密钥
SITE_URL = "https://your-domain.com"  # 请替换为您的实际域名

# 支付配置
[env.production.vars]
ALIPAY_APP_ID = "your-alipay-app-id"  # 请替换为您的实际支付宝应用ID
ALIPAY_PRIVATE_KEY = "your-alipay-private-key"  # 请替换为您的实际支付宝私钥
WECHAT_APP_ID = "your-wechat-app-id"  # 请替换为您的实际微信应用ID
WECHAT_APP_SECRET = "your-wechat-app-secret"  # 请替换为您的实际微信应用密钥
WECHAT_MCH_ID = "your-wechat-mch-id"  # 请替换为您的实际微信商户ID
WECHAT_API_KEY = "your-wechat-api-key"  # 请替换为您的实际微信API密钥
PAYPAL_CLIENT_ID = "your-paypal-client-id"  # 请替换为您的实际PayPal客户端ID
PAYPAL_CLIENT_SECRET = "your-paypal-client-secret"  # 请替换为您的实际PayPal客户端密钥
```

### 5.3 保存wrangler.toml文件

保存并关闭编辑器。

## 第6步：构建和部署后端

### 6.1 构建后端

```bash
# 构建后端项目
npm run build
```

### 6.2 部署后端到Cloudflare Workers

```bash
# 部署到Cloudflare Workers
wrangler deploy
```

部署成功后，您将看到类似以下的输出：

```
Uploaded vpn-management-system (2.34 sec)
Deployed vpn-management-system (3.52 sec)
  https://vpn-management-system.your-subdomain.workers.dev
  [current date]
```

请记下Workers域名（例如：`https://vpn-management-system.your-subdomain.workers.dev`），这将是您的后端API地址。

## 第7步：构建和部署前端

### 7.1 进入前端目录

```bash
# 返回项目根目录
cd ..

# 进入前端目录
cd frontend
```

### 7.2 创建生产环境变量文件

```bash
# 创建生产环境变量文件
echo "VITE_API_BASE_URL=https://vpn-management-system.your-subdomain.workers.dev" > .env.production
```

请将 `https://vpn-management-system.your-subdomain.workers.dev` 替换为您在第6步中获取的实际Workers域名。

### 7.3 构建前端

```bash
# 构建前端项目
npm run build
```

构建完成后，静态文件将位于 `dist` 目录中。

### 7.4 创建Cloudflare Pages项目

```bash
# 创建Cloudflare Pages项目
npx wrangler pages project create vpn-management-system-frontend --production-branch main
```

### 7.5 部署前端到Cloudflare Pages

```bash
# 部署静态文件到Cloudflare Pages
npx wrangler pages deploy dist --project-name vpn-management-system-frontend
```

部署成功后，您将看到类似以下的输出：

```
✨ Success! Uploaded 17 files (XXX sec)

  https://vpn-management-system-frontend.pages.dev
  https://vpn-management-system-frontend.pages.dev
```

请记下Pages域名（例如：`https://vpn-management-system-frontend.pages.dev`），这将是您的前端访问地址。

## 第8步：配置自定义域名（可选）

### 8.1 配置Workers自定义域名

```bash
# 添加Workers自定义域名
wrangler routes replace vpn-management-system your-domain.com/* "https://vpn-management-system.your-subdomain.workers.dev/*"
```

请将 `your-domain.com` 替换为您的实际域名。

### 8.2 配置Pages自定义域名

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 选择 "Pages" 服务
3. 选择您的项目 `vpn-management-system-frontend`
4. 点击 "自定义域" 选项卡
5. 添加您的自定义域名
6. 按照提示完成DNS配置

### 8.3 更新前端环境变量

如果配置了自定义域名，需要更新前端环境变量并重新部署：

```bash
# 更新前端环境变量
echo "VITE_API_BASE_URL=https://your-domain.com" > .env.production

# 重新构建前端
npm run build

# 重新部署前端
npx wrangler pages deploy dist --project-name vpn-management-system-frontend
```

请将 `https://your-domain.com` 替换为您的实际域名。

## 第9步：验证部署

### 9.1 测试后端API

```bash
# 测试后端健康检查API
curl https://your-domain.com/api/health
```

如果返回类似 `{"success":true,"message":"API is running"}` 的响应，说明后端部署成功。

### 9.2 测试前端

在浏览器中访问您的前端地址（例如：`https://your-domain.com`），确保前端正常加载。

### 9.3 测试用户登录

使用以下测试账户登录系统：

- 管理员账户：
  - 用户名：admin
  - 密码：admin123

- 普通用户账户：
  - 用户名：user
  - 密码：user123

### 9.4 测试主要功能

登录后，测试以下主要功能：

1. 用户个人资料管理
2. 套餐列表和详情查看
3. 订单管理
4. 节点管理
5. 推广分销功能
6. 财务管理
7. 数据统计

## 第10步：监控和维护

### 10.1 监控Workers性能

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 选择 "Workers & Pages" 服务
3. 选择您的Workers应用
4. 查看"分析"选项卡中的性能数据

### 10.2 监控D1数据库性能

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 选择 "D1" 服务
3. 选择您的数据库
4. 查看性能指标

### 10.3 监控Pages性能

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 选择 "Pages" 服务
3. 选择您的Pages项目
4. 查看"分析"选项卡中的性能数据

### 10.4 更新应用

当需要更新应用时，请按照以下步骤操作：

```bash
# 拉取最新代码
git pull origin main

# 更新后端
cd backend
npm install
npm run build
wrangler deploy

# 更新前端
cd ../frontend
npm install
npm run build
npx wrangler pages deploy dist --project-name vpn-management-system-frontend
```

## 常见问题解决

### 问题1：部署失败

**错误信息**：`Error: Failed to deploy`

**解决方案**：
1. 检查Wrangler配置是否正确
2. 确保已登录Cloudflare账户
3. 检查环境变量是否正确设置
4. 查看详细的错误日志

### 问题2：数据库连接失败

**错误信息**：`Error: Database connection failed`

**解决方案**：
1. 确保D1数据库已正确创建
2. 检查数据库ID是否正确
3. 检查数据库绑定配置

### 问题3：前端无法访问后端API

**错误信息**：`Failed to fetch`

**解决方案**：
1. 检查CORS配置
2. 确保API地址正确
3. 检查Workers是否正常运行
4. 检查环境变量是否正确设置

### 问题4：自定义域名不工作

**错误信息**：自定义域名无法访问

**解决方案**：
1. 检查DNS配置是否正确
2. 确保SSL证书已正确配置
3. 检查路由配置是否正确
4. 等待DNS传播完成（可能需要24-48小时）

---

恭喜！您已成功将VPN管理系统部署到Cloudflare平台。如果您在部署过程中遇到任何问题，请参考上述常见问题解决部分或查阅Cloudflare官方文档。