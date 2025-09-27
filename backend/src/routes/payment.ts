import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { authMiddleware } from '../middleware/auth'
import { OrderModel } from '../models/order'
import { UserModel } from '../models/user'
import { UserSubscriptionModel } from '../models/subscription'
import { PlanModel } from '../models/plan'
import { SettingModel } from '../models/setting'

const payment = new Hono()

// 所有支付路由都需要认证
payment.use('*', authMiddleware)

// 创建支付请求验证
const createPaymentSchema = z.object({
  orderId: z.number().positive('订单ID必须为正数'),
  paymentMethod: z.enum(['alipay', 'wechat', 'paypal'])
})

// 创建支付
payment.post('/create', zValidator('json', createPaymentSchema), async (c) => {
  const { orderId, paymentMethod } = c.req.valid('json')
  const userId = c.user!.id
  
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
  
  // 检查订单状态是否可以支付
  if (order.status !== 0) { // 只有待支付的订单才能支付
    return c.json({ success: false, message: '订单状态不允许支付' }, 400)
  }
  
  // 根据支付方式创建支付
  let paymentResult: any
  
  switch (paymentMethod) {
    case 'alipay':
      paymentResult = await createAlipayPayment(c, order)
      break
    case 'wechat':
      paymentResult = await createWechatPayment(c, order)
      break
    case 'paypal':
      paymentResult = await createPaypalPayment(c, order)
      break
    default:
      return c.json({ success: false, message: '不支持的支付方式' }, 400)
  }
  
  if (!paymentResult.success) {
    return c.json({ success: false, message: '创建支付失败', error: paymentResult.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '创建支付成功',
    data: paymentResult.data
  })
})

// 支付回调验证
const callbackSchema = z.object({
  orderId: z.number().positive('订单ID必须为正数'),
  paymentId: z.string().min(1, '支付ID不能为空'),
  status: z.enum(['success', 'failed'])
})

// 支付回调
payment.post('/callback', zValidator('json', callbackSchema), async (c) => {
  const { orderId, paymentId, status } = c.req.valid('json')
  
  // 获取订单信息
  const orderResult = await OrderModel.findById(c.env.DB, orderId)
  if (!orderResult.success || !orderResult.order) {
    return c.json({ success: false, message: '订单不存在' }, 404)
  }
  
  const order = orderResult.order
  
  // 检查订单状态是否可以更新
  if (order.status !== 0) { // 只有待支付的订单才能更新
    return c.json({ success: false, message: '订单状态不允许更新' }, 400)
  }
  
  if (status === 'success') {
    // 标记订单为已支付
    const markPaidResult = await OrderModel.markAsPaid(c.env.DB, orderId, order.payment_method!, paymentId)
    
    if (!markPaidResult.success) {
      return c.json({ success: false, message: '更新订单状态失败', error: markPaidResult.error }, 500)
    }
    
    // 获取套餐信息
    const planResult = await PlanModel.findById(c.env.DB, order.plan_id)
    if (!planResult.success || !planResult.plan) {
      return c.json({ success: false, message: '获取套餐信息失败', error: planResult.error }, 500)
    }
    
    const plan = planResult.plan
    
    // 检查用户是否有有效订阅
    const currentSubscription = await UserSubscriptionModel.getCurrentByUserId(c.env.DB, order.user_id)
    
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
        user_id: order.user_id,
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
    
    // 处理推广佣金
    if (order.user_id) {
      const userResult = await UserModel.findById(c.env.DB, order.user_id)
      if (userResult.success && userResult.user && userResult.user.referrer_id) {
        // 获取佣金比例
        const commissionRateResult = await SettingModel.getValue(c.env.DB, 'commission_rate', '10')
        const commissionRate = parseFloat(commissionRateResult.value || '10') / 100
        
        const commissionAmount = order.amount * commissionRate
        
        // 创建推广佣金记录
        const commissionData = {
          referrer_id: userResult.user.referrer_id,
          referee_id: order.user_id,
          order_id: order.id!,
          commission_rate: commissionRate * 100,
          commission_amount: commissionAmount,
          status: 0 // 待结算
        }
        
        // TODO: 创建推广佣金记录
        // await ReferralCommissionModel.create(c.env.DB, commissionData)
      }
    }
    
    return c.json({
      success: true,
      message: '支付成功'
    })
  } else {
    // 标记订单为支付失败
    const updateResult = await OrderModel.update(c.env.DB, orderId, { status: 2 }) // 2: 已取消
    
    if (!updateResult.success) {
      return c.json({ success: false, message: '更新订单状态失败', error: updateResult.error }, 500)
    }
    
    return c.json({
      success: true,
      message: '支付失败'
    })
  }
})

// 查询支付状态
payment.get('/status/:orderId', async (c) => {
  const orderId = parseInt(c.req.param('orderId'), 10)
  const userId = c.user!.id
  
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
  
  return c.json({
    success: true,
    message: '获取支付状态成功',
    data: {
      orderId: order.id,
      orderNo: order.order_no,
      status: order.status,
      paymentMethod: order.payment_method,
      paymentId: order.payment_id,
      paidAt: order.paid_at
    }
  })
})

// 创建支付宝支付
async function createAlipayPayment(c: any, order: any): Promise<{ success: boolean; data?: any; error?: string }> {
  // 获取支付宝配置
  const appIdResult = await SettingModel.getValue(c.env.DB, 'alipay_app_id', '')
  const privateKeyResult = await SettingModel.getValue(c.env.DB, 'alipay_private_key', '')
  
  if (!appIdResult.value || !privateKeyResult.value) {
    return { success: false, error: '支付宝配置不完整' }
  }
  
  // TODO: 集成支付宝SDK创建支付
  // 这里需要根据实际的支付宝SDK进行实现
  
  return {
    success: true,
    data: {
      paymentMethod: 'alipay',
      orderId: order.id,
      amount: order.amount,
      qrCode: 'alipay_qr_code_placeholder', // 支付宝二维码
      url: 'alipay_payment_url_placeholder' // 支付宝支付链接
    }
  }
}

// 创建微信支付
async function createWechatPayment(c: any, order: any): Promise<{ success: boolean; data?: any; error?: string }> {
  // 获取微信配置
  const appIdResult = await SettingModel.getValue(c.env.DB, 'wechat_app_id', '')
  const appSecretResult = await SettingModel.getValue(c.env.DB, 'wechat_app_secret', '')
  const mchIdResult = await SettingModel.getValue(c.env.DB, 'wechat_mch_id', '')
  const apiKeyResult = await SettingModel.getValue(c.env.DB, 'wechat_api_key', '')
  
  if (!appIdResult.value || !appSecretResult.value || !mchIdResult.value || !apiKeyResult.value) {
    return { success: false, error: '微信配置不完整' }
  }
  
  // TODO: 集成微信SDK创建支付
  // 这里需要根据实际的微信SDK进行实现
  
  return {
    success: true,
    data: {
      paymentMethod: 'wechat',
      orderId: order.id,
      amount: order.amount,
      qrCode: 'wechat_qr_code_placeholder', // 微信二维码
      url: 'wechat_payment_url_placeholder' // 微信支付链接
    }
  }
}

// 创建PayPal支付
async function createPaypalPayment(c: any, order: any): Promise<{ success: boolean; data?: any; error?: string }> {
  // 获取PayPal配置
  const clientIdResult = await SettingModel.getValue(c.env.DB, 'paypal_client_id', '')
  const clientSecretResult = await SettingModel.getValue(c.env.DB, 'paypal_client_secret', '')
  
  if (!clientIdResult.value || !clientSecretResult.value) {
    return { success: false, error: 'PayPal配置不完整' }
  }
  
  // TODO: 集成PayPal SDK创建支付
  // 这里需要根据实际的PayPal SDK进行实现
  
  return {
    success: true,
    data: {
      paymentMethod: 'paypal',
      orderId: order.id,
      amount: order.amount,
      url: 'paypal_payment_url_placeholder' // PayPal支付链接
    }
  }
}

export default payment