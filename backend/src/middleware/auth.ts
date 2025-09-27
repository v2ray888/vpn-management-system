import { Context, Next } from 'hono'
import { verifyJWT, getTokenFromHeader } from '../lib/jwt'
import { UserModel } from '../models/user'

// 扩展Context类型以包含用户信息
declare module 'hono' {
  interface Context {
    user?: {
      id: number
      email: string
      username?: string
      status: number
      role?: string
    }
  }
}

// 认证中间件
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization')
  const token = getTokenFromHeader(authHeader)
  
  if (!token) {
    return c.json({ success: false, message: '缺少认证令牌' }, 401)
  }
  
  const payload = await verifyJWT(c, token)
  if (!payload) {
    return c.json({ success: false, message: '无效的认证令牌' }, 401)
  }
  
  // 检查令牌是否包含用户ID
  if (!payload.sub || !payload.userId) {
    return c.json({ success: false, message: '令牌中缺少用户信息' }, 401)
  }
  
  const userId = parseInt(payload.userId as string, 10)
  
  // 从数据库获取用户信息
  const userResult = await UserModel.findById(c.env.DB, userId)
  if (!userResult.success) {
    return c.json({ success: false, message: '获取用户信息失败' }, 500)
  }
  
  const user = userResult.user
  if (!user) {
    return c.json({ success: false, message: '用户不存在' }, 401)
  }
  
  // 检查用户状态
  if (user.status !== 1) {
    return c.json({ success: false, message: '用户账户已被禁用' }, 403)
  }
  
  // 将用户信息添加到上下文中
  c.user = {
    id: user.id!,
    email: user.email,
    username: user.username,
    status: user.status,
    role: payload.role
  }
  
  await next()
}

// 管理员认证中间件
export async function adminAuthMiddleware(c: Context, next: Next) {
  // 先执行普通认证
  await authMiddleware(c, async () => {
    // 检查用户角色
    if (c.user?.role !== 'admin') {
      return c.json({ success: false, message: '需要管理员权限' }, 403)
    }
    
    await next()
  })
}

// 可选认证中间件（不强制要求认证，但如果提供了令牌则验证）
export async function optionalAuthMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization')
  const token = getTokenFromHeader(authHeader)
  
  if (token) {
    const payload = await verifyJWT(c, token)
    
    if (payload && payload.sub && payload.userId) {
      const userId = parseInt(payload.userId as string, 10)
      const userResult = await UserModel.findById(c.env.DB, userId)
      
      if (userResult.success && userResult.user && userResult.user.status === 1) {
        const user = userResult.user
        c.user = {
          id: user.id!,
          email: user.email,
          username: user.username,
          status: user.status,
          role: payload.role
        }
      }
    }
  }
  
  await next()
}