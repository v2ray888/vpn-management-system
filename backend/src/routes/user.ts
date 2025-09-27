import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { authMiddleware } from '../middleware/auth'
import { UserModel } from '../models/user'
import { UserSubscriptionModel } from '../models/subscription'
import { OrderModel } from '../models/order'
import { ReferralCommissionModel } from '../models/referral'
import { hashPassword, verifyPassword, checkPasswordStrength } from '../lib/password'

const user = new Hono()

// 所有用户路由都需要认证
user.use('*', authMiddleware)

// 获取用户信息
user.get('/profile', async (c) => {
  const userId = c.user!.id
  
  const result = await UserModel.findById(c.env.DB, userId)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取用户信息失败', error: result.error }, 500)
  }
  
  if (!result.user) {
    return c.json({ success: false, message: '用户不存在' }, 404)
  }
  
  const user = result.user
  
  // 返回用户信息（不包含密码）
  return c.json({
    success: true,
    message: '获取用户信息成功',
    data: {
      id: user.id,
      email: user.email,
      username: user.username,
      phone: user.phone,
      avatar_url: user.avatar_url,
      status: user.status,
      referral_code: user.referral_code,
      balance: user.balance,
      commission_balance: user.commission_balance,
      created_at: user.created_at
    }
  })
})

// 更新用户信息请求验证
const updateProfileSchema = z.object({
  username: z.string().min(2, '用户名长度至少为2个字符').optional(),
  phone: z.string().optional(),
  avatar_url: z.string().url('头像URL格式不正确').optional()
})

// 更新用户信息
user.put('/profile', zValidator('json', updateProfileSchema), async (c) => {
  const userId = c.user!.id
  const { username, phone, avatar_url } = c.req.valid('json')
  
  const updateData: any = {}
  if (username !== undefined) updateData.username = username
  if (phone !== undefined) updateData.phone = phone
  if (avatar_url !== undefined) updateData.avatar_url = avatar_url
  
  const result = await UserModel.update(c.env.DB, userId, updateData)
  
  if (!result.success) {
    return c.json({ success: false, message: '更新用户信息失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '更新用户信息成功'
  })
})

// 修改密码请求验证
const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, '原密码不能为空'),
  newPassword: z.string().min(8, '新密码长度至少为8个字符')
})

// 修改密码
user.put('/password', zValidator('json', changePasswordSchema), async (c) => {
  const userId = c.user!.id
  const { oldPassword, newPassword } = c.req.valid('json')
  
  // 获取用户信息
  const userResult = await UserModel.findById(c.env.DB, userId)
  if (!userResult.success || !userResult.user) {
    return c.json({ success: false, message: '用户不存在' }, 404)
  }
  
  const user = userResult.user
  
  // 验证原密码
  const isOldPasswordValid = await verifyPassword(oldPassword, user.password_hash)
  if (!isOldPasswordValid) {
    return c.json({ success: false, message: '原密码不正确' }, 400)
  }
  
  // 检查新密码强度
  const passwordStrength = checkPasswordStrength(newPassword)
  if (passwordStrength.score < 3) {
    return c.json({ 
      success: false, 
      message: '新密码强度不足', 
      data: { strength: passwordStrength.message } 
    }, 400)
  }
  
  // 加密新密码
  const newPasswordHash = await hashPassword(newPassword)
  
  // 更新密码
  const updateResult = await UserModel.update(c.env.DB, userId, {
    password_hash: newPasswordHash
  })
  
  if (!updateResult.success) {
    return c.json({ success: false, message: '修改密码失败', error: updateResult.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '修改密码成功'
  })
})

// 获取用户订阅信息
user.get('/subscription', async (c) => {
  const userId = c.user!.id
  
  const result = await UserSubscriptionModel.getCurrentByUserId(c.env.DB, userId)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取订阅信息失败', error: result.error }, 500)
  }
  
  if (!result.subscription) {
    return c.json({
      success: true,
      message: '当前没有有效的订阅',
      data: null
    })
  }
  
  const subscription = result.subscription
  
  // 计算流量使用百分比
  const trafficPercentage = Math.round((subscription.traffic_used / subscription.traffic_total) * 100)
  
  // 计算剩余天数
  const endDate = new Date(subscription.end_date)
  const now = new Date()
  const diffTime = Math.max(0, endDate.getTime() - now.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  return c.json({
    success: true,
    message: '获取订阅信息成功',
    data: {
      id: subscription.id,
      plan_id: subscription.plan_id,
      status: subscription.status,
      start_date: subscription.start_date,
      end_date: subscription.end_date,
      traffic_used: subscription.traffic_used,
      traffic_total: subscription.traffic_total,
      traffic_percentage: trafficPercentage,
      device_limit: subscription.device_limit,
      remaining_days: diffDays
    }
  })
})

// 获取用户订单列表
user.get('/orders', async (c) => {
  const userId = c.user!.id
  
  const result = await OrderModel.getByUserId(c.env.DB, userId)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取订单列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取订单列表成功',
    data: result.orders
  })
})

// 获取订单详情
user.get('/orders/:id', async (c) => {
  const userId = c.user!.id
  const orderId = parseInt(c.req.param('id'), 10)
  
  if (isNaN(orderId)) {
    return c.json({ success: false, message: '无效的订单ID' }, 400)
  }
  
  const result = await OrderModel.findById(c.env.DB, orderId)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取订单详情失败', error: result.error }, 500)
  }
  
  if (!result.order) {
    return c.json({ success: false, message: '订单不存在' }, 404)
  }
  
  // 检查订单是否属于当前用户
  if (result.order.user_id !== userId) {
    return c.json({ success: false, message: '无权访问此订单' }, 403)
  }
  
  return c.json({
    success: true,
    message: '获取订单详情成功',
    data: result.order
  })
})

// 取消订单
user.put('/orders/:id/cancel', async (c) => {
  const userId = c.user!.id
  const orderId = parseInt(c.req.param('id'), 10)
  
  if (isNaN(orderId)) {
    return c.json({ success: false, message: '无效的订单ID' }, 400)
  }
  
  // 获取订单信息
  const orderResult = await OrderModel.findById(c.env.DB, orderId)
  if (!orderResult.success || !orderResult.order) {
    return c.json({ success: false, message: '订单不存在' }, 404)
  }
  
  const order = orderResult.order
  
  // 检查订单是否属于当前用户
  if (order.user_id !== userId) {
    return c.json({ success: false, message: '无权访问此订单' }, 403)
  }
  
  // 检查订单状态是否可以取消
  if (order.status !== 0) { // 只有待支付的订单才能取消
    return c.json({ success: false, message: '订单状态不允许取消' }, 400)
  }
  
  // 取消订单
  const cancelResult = await OrderModel.cancel(c.env.DB, orderId)
  
  if (!cancelResult.success) {
    return c.json({ success: false, message: '取消订单失败', error: cancelResult.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '取消订单成功'
  })
})

// 获取推广信息
user.get('/referral', async (c) => {
  const userId = c.user!.id
  
  // 获取用户信息
  const userResult = await UserModel.findById(c.env.DB, userId)
  if (!userResult.success || !userResult.user) {
    return c.json({ success: false, message: '用户不存在' }, 404)
  }
  
  const user = userResult.user
  
  // 获取推广佣金统计
  const statsResult = await ReferralCommissionModel.getReferrerStats(c.env.DB, userId)
  if (!statsResult.success) {
    return c.json({ success: false, message: '获取推广统计失败', error: statsResult.error }, 500)
  }
  
  const stats = statsResult.stats
  
  return c.json({
    success: true,
    message: '获取推广信息成功',
    data: {
      referral_code: user.referral_code,
      total_referrals: stats?.total_count || 0,
      settled_commissions: stats?.settled_amount || 0,
      unsettled_commissions: stats?.unsettled_amount || 0,
      commission_balance: user.commission_balance
    }
  })
})

// 获取佣金明细
user.get('/commissions', async (c) => {
  const userId = c.user!.id
  
  const result = await ReferralCommissionModel.getByReferrerId(c.env.DB, userId)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取佣金明细失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取佣金明细成功',
    data: result.commissions
  })
})

export default user