import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { prettyJSON } from 'hono/pretty-json'
import { handle } from 'hono/vercel'

import authRoutes from './routes/auth'
import userRoutes from './routes/user'
import planRoutes from './routes/plan'
import orderRoutes from './routes/order'
import serverRoutes from './routes/server'
import redemptionRoutes from './routes/redemption'
import adminRoutes from './routes/admin'

const app = new Hono()

// 中间件
app.use('*', cors({
  origin: ['http://localhost:3000', 'https://your-domain.com'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))
app.use('*', logger())
app.use('*', prettyJSON())

// 健康检查
app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 路由
app.route('/api/auth', authRoutes)
app.route('/api/user', userRoutes)
app.route('/api/plans', planRoutes)
app.route('/api/orders', orderRoutes)
app.route('/api/servers', serverRoutes)
app.route('/api/redemption', redemptionRoutes)
app.route('/api/admin', adminRoutes)

// 404处理
app.notFound((c) => {
  return c.json({ message: 'Not Found' }, 404)
})

// 错误处理
app.onError((err, c) => {
  console.error(`${err}`)
  return c.json({ message: 'Internal Server Error' }, 500)
})

export default app
export const config = {
  path: '/api'
}