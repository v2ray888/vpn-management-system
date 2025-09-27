# VPN管理系统Cloudflare部署指南

本指南将帮助您将VPN管理系统部署到Cloudflare Workers和D1平台。

## 前提条件

在开始之前，请确保您已准备好以下内容：

1. **Cloudflare账户** - 如果您没有Cloudflare账户，请先注册一个
2. **Cloudflare Workers计划** - 确保您的账户有Workers配额
3. **Node.js 16.0+** - 用于构建项目
4. **npm或yarn** - 包管理器
5. **Wrangler CLI** - Cloudflare Workers命令行工具

## 1. 安装Wrangler CLI

如果您尚未安装Wrangler CLI，请运行以下命令：

```bash
npm install -g wrangler
```

## 2. 登录Cloudflare账户

使用您的Cloudflare账户登录：

```bash
wrangler login
```

按照提示完成登录流程。

## 3. 准备项目

### 3.1 克隆项目

如果您还没有项目代码，请先克隆项目：

```bash
git clone https://github.com/your-username/vpn-management-system.git
cd vpn-management-system
```

### 3.2 安装依赖

安装后端依赖：

```bash
cd backend
npm install
```

安装前端依赖：

```bash
cd ../frontend
npm install
```

### 3.3 构建前端

构建前端项目以生成静态文件：

```bash
npm run build
```

构建完成后，静态文件将位于 `frontend/dist` 目录中。

## 4. 配置环境变量

### 4.1 创建环境变量文件

在项目根目录创建 `.env` 文件：

```bash
cp .env.example .env
```

### 4.2 编辑环境变量

使用您喜欢的编辑器打开 `.env` 文件，并根据您的实际情况修改以下配置：

```env
# 数据库配置
DB_ID=your-production-database-id

# JWT配置
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# 支付配置
ALIPAY_APP_ID=your-alipay-app-id
ALIPAY_PRIVATE_KEY=your-alipay-private-key
WECHAT_APP_ID=your-wechat-app-id
WECHAT_APP_SECRET=your-wechat-app-secret
WECHAT_MCH_ID=your-wechat-mch-id
WECHAT_API_KEY=your-wechat-api-key
PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret

# 站点配置
SITE_URL=https://your-domain.com
```

## 5. 设置D1数据库

### 5.1 创建D1数据库

```bash
cd backend
wrangler d1 create vpn-db
```

记下输出的数据库ID，将其更新到 `.env` 文件中的 `DB_ID`。

### 5.2 执行数据库初始化脚本

```bash
wrangler d1 execute vpn-db --file=./db/schema.sql
wrangler d1 execute vpn-db --file=./db/seed.sql
```

## 6. 配置Wrangler

编辑 `backend/wrangler.toml` 文件，确保有以下配置：

```toml
name = "vpn-management-system"
main = "src/index.ts"
compatibility_date = "2023-01-01"

# D1数据库绑定
[[d1_databases]]
binding = "DB"
database_name = "vpn-db"
database_id = "your-production-database-id"

# 环境变量
[env.production]
[env.production.vars]
JWT_SECRET = "your-super-secret-jwt-key-change-this-in-production"
SITE_URL = "https://your-domain.com"

# 支付配置
[env.production.vars]
ALIPAY_APP_ID = "your-alipay-app-id"
ALIPAY_PRIVATE_KEY = "your-alipay-private-key"
WECHAT_APP_ID = "your-wechat-app-id"
WECHAT_APP_SECRET = "your-wechat-app-secret"
WECHAT_MCH_ID = "your-wechat-mch-id"
WECHAT_API_KEY = "your-wechat-api-key"
PAYPAL_CLIENT_ID = "your-paypal-client-id"
PAYPAL_CLIENT_SECRET = "your-paypal-client-secret"
```

## 7. 部署后端

### 7.1 构建后端

```bash
cd backend
npm run build
```

### 7.2 部署到Cloudflare Workers

```bash
wrangler deploy
```

部署成功后，您将获得一个Workers域名，例如：`https://vpn-management-system.your-subdomain.workers.dev`

## 8. 部署前端

### 8.1 准备静态文件

确保前端已构建完成，静态文件位于 `frontend/dist` 目录中。

### 8.2 部署到Cloudflare Pages

#### 8.2.1 创建Pages项目

```bash
npx wrangler pages project create vpn-management-system-frontend --production-branch main
```

#### 8.2.2 部署静态文件

```bash
cd ../frontend
npx wrangler pages deploy dist --project-name vpn-management-system-frontend
```

部署成功后，您将获得一个Pages域名，例如：`https://vpn-management-system-frontend.pages.dev`

## 9. 配置自定义域名

### 9.1 配置Workers自定义域名

```bash
wrangler routes list vpn-management-system
wrangler routes replace vpn-management-system your-domain.com/* "https://vpn-management-system.your-subdomain.workers.dev/*"
```

### 9.2 配置Pages自定义域名

1. 登录Cloudflare Dashboard
2. 选择Pages项目
3. 在"自定义域"部分添加您的域名
4. 按照提示完成DNS配置

## 10. 更新前端API地址

编辑 `frontend/.env.production` 文件，设置后端API地址：

```env
VITE_API_BASE_URL=https://your-domain.com
```

重新构建并部署前端：

```bash
npm run build
npx wrangler pages deploy dist --project-name vpn-management-system-frontend
```

## 11. 验证部署

### 11.1 测试后端API

使用curl或Postman测试后端API：

```bash
curl https://your-domain.com/api/health
```

### 11.2 测试前端

在浏览器中访问您的域名，确保前端正常加载。

### 11.3 测试完整功能

1. 使用测试账户登录：
   - 管理员: admin / admin123
   - 普通用户: user / user123

2. 测试主要功能：
   - 用户认证
   - 套餐购买
   - 订单管理
   - 节点管理
   - 推广分销
   - 财务管理
   - 数据统计

## 12. 监控和日志

### 12.1 Workers监控

登录Cloudflare Dashboard，查看Workers的监控数据：
- 请求量
- 错误率
- 响应时间
- CPU使用率

### 12.2 D1数据库监控

登录Cloudflare Dashboard，查看D1数据库的监控数据：
- 查询次数
- 查询时间
- 存储使用量

### 12.3 Pages监控

登录Cloudflare Dashboard，查看Pages的监控数据：
- 访问量
- 带宽使用
- 错误率

## 13. 常见问题解决

### 13.1 部署失败

**问题**：`Error: Failed to deploy`

**解决方案**：
1. 检查Wrangler配置是否正确
2. 确保已登录Cloudflare账户
3. 检查环境变量是否正确设置

### 13.2 数据库连接失败

**问题**：`Error: Database connection failed`

**解决方案**：
1. 确保D1数据库已正确创建
2. 检查数据库ID是否正确
3. 检查数据库绑定配置

### 13.3 前端无法访问后端API

**问题**：`Failed to fetch`

**解决方案**：
1. 检查CORS配置
2. 确保API地址正确
3. 检查Workers是否正常运行

### 13.4 自定义域名不工作

**问题**：自定义域名无法访问

**解决方案**：
1. 检查DNS配置是否正确
2. 确保SSL证书已正确配置
3. 检查路由配置是否正确

## 14. 生产环境最佳实践

### 14.1 安全性

1. 使用强密码和安全的JWT密钥
2. 定期更新依赖包
3. 启用WAF规则
4. 配置适当的CORS策略

### 14.2 性能优化

1. 使用缓存策略
2. 优化数据库查询
3. 使用CDN加速静态资源
4. 监控性能指标

### 14.3 备份和恢复

1. 定期备份数据库
2. 保存部署配置
3. 制定灾难恢复计划

### 14.4 监控和告警

1. 设置性能告警
2. 监控错误率
3. 设置自动扩展规则

## 15. 更新和维护

### 15.1 更新后端

```bash
cd backend
git pull origin main
npm install
npm run build
wrangler deploy
```

### 15.2 更新前端

```bash
cd frontend
git pull origin main
npm install
npm run build
npx wrangler pages deploy dist --project-name vpn-management-system-frontend
```

### 15.3 更新数据库

```bash
cd backend
wrangler d1 execute vpn-db --file=./db/migrations/xxx.sql
```

---

恭喜！您已成功将VPN管理系统部署到Cloudflare平台。如有任何问题，请参考上述常见问题解决部分或查阅Cloudflare官方文档。