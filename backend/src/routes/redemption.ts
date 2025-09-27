import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth'
import { RedemptionCodeModel } from '../models/redemption'
import { PlanModel } from '../models/plan'
import { UserSubscriptionModel } from '../models/subscription'
import { UserModel } from '../models/user'

const redemption = new Hono()

// 兑换码请求验证
const redeemSchema = z.object({
  code: z.string().min(1, '兑换码不能为空')
})

// 兑换兑换码
redemption.post('/redeem', zValidator('json', redeemSchema), async (c) => {
  const { code } = c.req.valid('json')
  
  // 检查用户是否已认证
  if (!c.user) {
    return c.json({ success: false, message: '请先登录' }, 401)
  }
  
  const userId = c.user!.id
  
  // 检查兑换码是否有效
  const isValidResult = await RedemptionCodeModel.isValid(c.env.DB, code)
  if (!isValidResult.success) {
    return c.json({ success: false, message: '验证兑换码失败', error: isValidResult.error }, 500)
  }
  
  if (!isValidResult.isValid) {
    return c.json({ success: false, message: '兑换码无效或已过期' }, 400)
  }
  
  // 使用兑换码
  const redeemResult = await RedemptionCodeModel.use(c.env.DB, code, userId)
  if (!redeemResult.success) {
    return c.json({ success: false, message: '兑换失败', error: redeemResult.error }, 500)
  }
  
  const redemptionCode = redeemResult.redemptionCode!
  
  // 获取套餐信息
  const planResult = await PlanModel.findById(c.env.DB, redemptionCode.plan_id)
  if (!planResult.success || !planResult.plan) {
    return c.json({ success: false, message: '获取套餐信息失败', error: planResult.error }, 500)
  }
  
  const plan = planResult.plan
  
  // 检查用户是否有有效订阅
  const currentSubscription = await UserSubscriptionModel.getCurrentByUserId(c.env.DB, userId)
  
  let startDate = new Date().toISOString()
  let endDate = new Date()
  endDate.setDate(endDate.getDate() + plan.duration_days)
  
  // 如果用户有有效订阅，则延长订阅时间
  if (currentSubscription.success && currentSubscription.subscription) {
    const currentEndDate = new Date(currentSubscription.subscription.end_date)
    // 如果当前订阅还未过期，则从当前结束时间开始计算
    if (currentEndDate > new Date()) {
      startDate = currentEndDate.toISOString()
      endDate = new Date(currentEndDate)
      endDate.setDate(endDate.getDate() + plan.duration_days)
    }
  }
  
  // 创建或更新用户订阅
  if (currentSubscription.success && currentSubscription.subscription) {
    // 更新现有订阅
    const updateResult = await UserSubscriptionModel.update(c.env.DB, currentSubscription.subscription.id!, {
      end_date: endDate.toISOString(),
      traffic_total: currentSubscription.subscription.traffic_total + (plan.traffic_gb * 1024 * 1024 * 1024),
      device_limit: Math.max(currentSubscription.subscription.device_limit, plan.device_limit)
    })
    
    if (!updateResult.success) {
      return c.json({ success: false, message: '更新订阅失败', error: updateResult.error }, 500)
    }
  } else {
    // 创建新订阅
    const subscriptionData = {
      user_id: userId,
      plan_id: plan.id!,
      status: 1, // 有效
      start_date: startDate,
      end_date: endDate.toISOString(),
      traffic_used: 0,
      traffic_total: plan.traffic_gb * 1024 * 1024 * 1024, // 转换为字节
      device_limit: plan.device_limit
    }
    
    const createResult = await UserSubscriptionModel.create(c.env.DB, subscriptionData)
    if (!createResult.success) {
      return c.json({ success: false, message: '创建订阅失败', error: createResult.error }, 500)
    }
  }
  
  return c.json({
    success: true,
    message: '兑换成功',
    data: {
      plan_name: plan.name,
      end_date: endDate.toISOString()
    }
  })
})

// 管理员路由 - 需要管理员权限
const adminRedemption = new Hono()

// 所有管理员路由都需要管理员认证
adminRedemption.use('*', authMiddleware)

// 生成兑换码请求验证
const generateSchema = z.object({
  planId: z.number().positive('套餐ID必须为正数'),
  count: z.number().positive('生成数量必须为正数').max(100, '一次最多生成100个'),
  expiresAt: z.string().datetime().optional()
})

// 批量生成兑换码
adminRedemption.post('/generate', zValidator('json', generateSchema), async (c) => {
  const { planId, count, expiresAt } = c.req.valid('json')
  
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const adminId = c.user!.id
  
  // 检查套餐是否存在
  const planResult = await PlanModel.findById(c.env.DB, planId)
  if (!planResult.success || !planResult.plan) {
    return c.json({ success: false, message: '套餐不存在' }, 404)
  }
  
  // 生成兑换码
  const result = await RedemptionCodeModel.bulkCreate(c.env.DB, planId, count, adminId, expiresAt)
  
  if (!result.success) {
    return c.json({ success: false, message: '生成兑换码失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '生成兑换码成功',
    data: {
      codes: result.codes,
      count: result.codes?.length || 0
    }
  })
})

// 获取兑换码列表（分页）
adminRedemption.get('/', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  
  const result = await RedemptionCodeModel.getList(c.env.DB, page, limit)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取兑换码列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取兑换码列表成功',
    data: {
      list: result.data,
      total: result.total,
      page,
      limit
    }
  })
})

// 删除兑换码
adminRedemption.delete('/:id', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的兑换码ID' }, 400)
  }
  
  const result = await RedemptionCodeModel.delete(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '删除兑换码失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '删除兑换码成功'
  })
})

// 标记过期兑换码
adminRedemption.post('/mark-expired', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const result = await RedemptionCodeModel.markExpired(c.env.DB)
  
  if (!result.success) {
    return c.json({ success: false, message: '标记过期兑换码失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '标记过期兑换码成功'
  })
})

// 获取已过期的兑换码
adminRedemption.get('/expired', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const result = await RedemptionCodeModel.getExpired(c.env.DB)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取过期兑换码失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取过期兑换码成功',
    data: result.redemptionCodes
  })
})

export { redemption, adminRedemption }