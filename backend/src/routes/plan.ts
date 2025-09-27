import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { PlanModel } from '../models/plan'
import { OrderModel } from '../models/order'
import { UserSubscriptionModel } from '../models/subscription'
import { optionalAuthMiddleware } from '../middleware/auth'

const plan = new Hono()

// 获取所有激活的套餐
plan.get('/', optionalAuthMiddleware, async (c) => {
  const result = await PlanModel.getActivePlans(c.env.DB)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取套餐列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取套餐列表成功',
    data: result.plans
  })
})

// 获取套餐详情
plan.get('/:id', optionalAuthMiddleware, async (c) => {
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的套餐ID' }, 400)
  }
  
  const result = await PlanModel.findById(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取套餐详情失败', error: result.error }, 500)
  }
  
  if (!result.plan) {
    return c.json({ success: false, message: '套餐不存在' }, 404)
  }
  
  return c.json({
    success: true,
    message: '获取套餐详情成功',
    data: result.plan
  })
})

// 创建订单请求验证
const createOrderSchema = z.object({
  planId: z.number().positive('套餐ID必须为正数'),
  paymentMethod: z.enum(['alipay', 'wechat', 'paypal', 'balance']).optional()
})

// 创建订单
plan.post('/order', zValidator('json', createOrderSchema), async (c) => {
  const { planId, paymentMethod } = c.req.valid('json')
  
  // 检查用户是否已认证
  if (!c.user) {
    return c.json({ success: false, message: '请先登录' }, 401)
  }
  
  // 获取套餐信息
  const planResult = await PlanModel.findById(c.env.DB, planId)
  if (!planResult.success || !planResult.plan) {
    return c.json({ success: false, message: '套餐不存在' }, 404)
  }
  
  const plan = planResult.plan
  
  // 检查套餐是否激活
  if (plan.is_active !== 1) {
    return c.json({ success: false, message: '套餐已下架' }, 400)
  }
  
  // 如果使用余额支付，检查余额是否足够
  if (paymentMethod === 'balance') {
    // TODO: 获取用户余额并检查
    // 这里需要从用户模型中获取余额信息
    // const userBalance = await UserModel.getBalance(c.env.DB, c.user.id)
    // if (userBalance < plan.price) {
    //   return c.json({ success: false, message: '余额不足' }, 400)
    // }
  }
  
  // 创建订单
  const orderData = {
    user_id: c.user.id,
    plan_id: planId,
    amount: plan.price,
    status: 0, // 待支付
    payment_method: paymentMethod
  }
  
  const orderResult = await OrderModel.create(c.env.DB, orderData)
  
  if (!orderResult.success) {
    return c.json({ success: false, message: '创建订单失败', error: orderResult.error }, 500)
  }
  
  // 如果是余额支付，直接标记为已支付
  if (paymentMethod === 'balance') {
    // TODO: 扣除用户余额
    // await UserModel.updateBalance(c.env.DB, c.user.id, -plan.price)
    
    // 标记订单为已支付
    await OrderModel.markAsPaid(c.env.DB, orderResult.id!, 'balance', 'balance_payment')
    
    // 创建用户订阅
    const startDate = new Date().toISOString()
    const endDate = new Date()
    endDate.setDate(endDate.getDate() + plan.duration_days)
    
    const subscriptionData = {
      user_id: c.user.id,
      plan_id: planId,
      status: 1, // 有效
      start_date: startDate,
      end_date: endDate.toISOString(),
      traffic_used: 0,
      traffic_total: plan.traffic_gb * 1024 * 1024 * 1024, // 转换为字节
      device_limit: plan.device_limit
    }
    
    await UserSubscriptionModel.create(c.env.DB, subscriptionData)
    
    return c.json({
      success: true,
      message: '购买成功',
      data: {
        orderId: orderResult.id,
        orderNo: orderResult.order_no,
        status: 'paid'
      }
    })
  }
  
  // TODO: 处理其他支付方式
  // 这里需要集成支付宝、微信、PayPal等支付接口
  
  return c.json({
    success: true,
    message: '订单创建成功',
    data: {
      orderId: orderResult.id,
      orderNo: orderResult.order_no,
      amount: plan.price,
      status: 'pending',
      paymentMethod
    }
  })
})

// 管理员路由 - 需要管理员权限
const adminPlan = new Hono()

// 创建套餐请求验证
const createPlanSchema = z.object({
  name: z.string().min(1, '套餐名称不能为空'),
  description: z.string().optional(),
  price: z.number().positive('价格必须为正数'),
  durationDays: z.number().positive('有效天数必须为正数'),
  trafficGb: z.number().positive('流量必须为正数'),
  deviceLimit: z.number().positive('设备数限制必须为正数'),
  sortOrder: z.number().optional()
})

// 创建套餐
adminPlan.post('/', zValidator('json', createPlanSchema), async (c) => {
  const { name, description, price, durationDays, trafficGb, deviceLimit, sortOrder } = c.req.valid('json')
  
  const planData = {
    name,
    description,
    price,
    duration_days: durationDays,
    traffic_gb: trafficGb,
    device_limit: deviceLimit,
    sort_order: sortOrder || 0,
    is_active: 1
  }
  
  const result = await PlanModel.create(c.env.DB, planData)
  
  if (!result.success) {
    return c.json({ success: false, message: '创建套餐失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '创建套餐成功',
    data: {
      id: result.id
    }
  })
})

// 更新套餐请求验证
const updatePlanSchema = z.object({
  name: z.string().min(1, '套餐名称不能为空').optional(),
  description: z.string().optional(),
  price: z.number().positive('价格必须为正数').optional(),
  durationDays: z.number().positive('有效天数必须为正数').optional(),
  trafficGb: z.number().positive('流量必须为正数').optional(),
  deviceLimit: z.number().positive('设备数限制必须为正数').optional(),
  sortOrder: z.number().optional(),
  isActive: z.number().min(0).max(1).optional()
})

// 更新套餐
adminPlan.put('/:id', zValidator('json', updatePlanSchema), async (c) => {
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的套餐ID' }, 400)
  }
  
  const { name, description, price, durationDays, trafficGb, deviceLimit, sortOrder, isActive } = c.req.valid('json')
  
  const planData: any = {}
  if (name !== undefined) planData.name = name
  if (description !== undefined) planData.description = description
  if (price !== undefined) planData.price = price
  if (durationDays !== undefined) planData.duration_days = durationDays
  if (trafficGb !== undefined) planData.traffic_gb = trafficGb
  if (deviceLimit !== undefined) planData.device_limit = deviceLimit
  if (sortOrder !== undefined) planData.sort_order = sortOrder
  if (isActive !== undefined) planData.is_active = isActive
  
  const result = await PlanModel.update(c.env.DB, id, planData)
  
  if (!result.success) {
    return c.json({ success: false, message: '更新套餐失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '更新套餐成功'
  })
})

// 删除套餐
adminPlan.delete('/:id', async (c) => {
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的套餐ID' }, 400)
  }
  
  const result = await PlanModel.delete(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '删除套餐失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '删除套餐成功'
  })
})

// 获取所有套餐（包括未激活的）
adminPlan.get('/all', async (c) => {
  const result = await PlanModel.getAll(c.env.DB)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取套餐列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取套餐列表成功',
    data: result.plans
  })
})

// 切换套餐状态
adminPlan.put('/:id/toggle', async (c) => {
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的套餐ID' }, 400)
  }
  
  const result = await PlanModel.toggleStatus(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '切换套餐状态失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '切换套餐状态成功',
    data: {
      isActive: result.is_active
    }
  })
})

export { plan, adminPlan }