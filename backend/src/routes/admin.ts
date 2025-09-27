import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { adminAuthMiddleware } from '../middleware/auth'
import { UserModel } from '../models/user'
import { PlanModel } from '../models/plan'
import { OrderModel } from '../models/order'
import { UserSubscriptionModel } from '../models/subscription'
import { ServerModel } from '../models/server'
import { RedemptionCodeModel } from '../models/redemption'
import { ReferralCommissionModel } from '../models/referral'
import { SettingModel } from '../models/setting'

const admin = new Hono()

// 所有管理员路由都需要管理员认证
admin.use('*', adminAuthMiddleware)

// 获取仪表板数据
admin.get('/dashboard', async (c) => {
  // 获取用户统计
  const userStats = {
    total: 0,
    active: 0,
    today: 0
  }
  
  const userTotalResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM users')
  if (userTotalResult.success) {
    userStats.total = userTotalResult.results?.[0]?.count || 0
  }
  
  const userActiveResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM users WHERE status = 1')
  if (userActiveResult.success) {
    userStats.active = userActiveResult.results?.[0]?.count || 0
  }
  
  const userTodayResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM users WHERE DATE(created_at) = DATE("now")')
  if (userTodayResult.success) {
    userStats.today = userTodayResult.results?.[0]?.count || 0
  }
  
  // 获取订单统计
  const orderStats = {
    total: 0,
    paid: 0,
    pending: 0,
    todayAmount: 0
  }
  
  const orderTotalResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM orders')
  if (orderTotalResult.success) {
    orderStats.total = orderTotalResult.results?.[0]?.count || 0
  }
  
  const orderPaidResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM orders WHERE status = 1')
  if (orderPaidResult.success) {
    orderStats.paid = orderPaidResult.results?.[0]?.count || 0
  }
  
  const orderPendingResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM orders WHERE status = 0')
  if (orderPendingResult.success) {
    orderStats.pending = orderPendingResult.results?.[0]?.count || 0
  }
  
  const orderTodayAmountResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM orders WHERE status = 1 AND DATE(paid_at) = DATE("now")')
  if (orderTodayAmountResult.success) {
    orderStats.todayAmount = orderTodayAmountResult.results?.[0]?.amount || 0
  }
  
  // 获取订阅统计
  const subscriptionStats = {
    total: 0,
    active: 0,
    expiring: 0
  }
  
  const subscriptionTotalResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM user_subscriptions')
  if (subscriptionTotalResult.success) {
    subscriptionStats.total = subscriptionTotalResult.results?.[0]?.count || 0
  }
  
  const subscriptionActiveResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM user_subscriptions WHERE status = 1 AND end_date > datetime("now")')
  if (subscriptionActiveResult.success) {
    subscriptionStats.active = subscriptionActiveResult.results?.[0]?.count || 0
  }
  
  const subscriptionExpiringResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM user_subscriptions WHERE status = 1 AND end_date BETWEEN datetime("now") AND datetime("now", "+7 days")')
  if (subscriptionExpiringResult.success) {
    subscriptionStats.expiring = subscriptionExpiringResult.results?.[0]?.count || 0
  }
  
  // 获取收入统计
  const revenueStats = {
    total: 0,
    thisMonth: 0,
    lastMonth: 0
  }
  
  const revenueTotalResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM orders WHERE status = 1')
  if (revenueTotalResult.success) {
    revenueStats.total = revenueTotalResult.results?.[0]?.amount || 0
  }
  
  const revenueThisMonthResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM orders WHERE status = 1 AND strftime("%Y-%m", paid_at) = strftime("%Y-%m", "now")')
  if (revenueThisMonthResult.success) {
    revenueStats.thisMonth = revenueThisMonthResult.results?.[0]?.amount || 0
  }
  
  const revenueLastMonthResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM orders WHERE status = 1 AND strftime("%Y-%m", paid_at) = strftime("%Y-%m", "now", "-1 month")')
  if (revenueLastMonthResult.success) {
    revenueStats.lastMonth = revenueLastMonthResult.results?.[0]?.amount || 0
  }
  
  return c.json({
    success: true,
    message: '获取仪表板数据成功',
    data: {
      userStats,
      orderStats,
      subscriptionStats,
      revenueStats
    }
  })
})

// 获取用户列表（分页）
admin.get('/users', async (c) => {
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  
  const result = await UserModel.getList(c.env.DB, page, limit)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取用户列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取用户列表成功',
    data: {
      list: result.data,
      total: result.total,
      page,
      limit
    }
  })
})

// 获取用户详情
admin.get('/users/:id', async (c) => {
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的用户ID' }, 400)
  }
  
  const result = await UserModel.findById(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取用户详情失败', error: result.error }, 500)
  }
  
  if (!result.user) {
    return c.json({ success: false, message: '用户不存在' }, 404)
  }
  
  // 获取用户订阅信息
  const subscriptionResult = await UserSubscriptionModel.getCurrentByUserId(c.env.DB, id)
  
  // 获取用户订单数量
  const orderCountResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM orders WHERE user_id = ?', [id])
  const orderCount = orderCountResult.success ? (orderCountResult.results?.[0]?.count || 0) : 0
  
  // 获取推广佣金统计
  const commissionStatsResult = await ReferralCommissionModel.getReferrerStats(c.env.DB, id)
  
  return c.json({
    success: true,
    message: '获取用户详情成功',
    data: {
      user: result.user,
      subscription: subscriptionResult.success ? subscriptionResult.subscription : null,
      orderCount,
      commissionStats: commissionStatsResult.success ? commissionStatsResult.stats : null
    }
  })
})

// 更新用户状态
admin.put('/users/:id/status', async (c) => {
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的用户ID' }, 400)
  }
  
  const { status } = await c.req.json()
  
  if (typeof status !== 'number' || (status !== 0 && status !== 1)) {
    return c.json({ success: false, message: '状态值必须为0或1' }, 400)
  }
  
  const result = await UserModel.update(c.env.DB, id, { status })
  
  if (!result.success) {
    return c.json({ success: false, message: '更新用户状态失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '更新用户状态成功'
  })
})

// 获取订单列表（分页）
admin.get('/orders', async (c) => {
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  const status = c.req.query('status')
  
  let whereClause = ''
  let params: any[] = []
  
  if (status !== undefined) {
    whereClause = 'WHERE status = ?'
    params.push(parseInt(status as string, 10))
  }
  
  const result = await dbPaginate(c.env.DB, 'orders', page, limit, whereClause, params)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取订单列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取订单列表成功',
    data: {
      list: result.data,
      total: result.total,
      page,
      limit
    }
  })
})

// 获取订单详情
admin.get('/orders/:id', async (c) => {
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的订单ID' }, 400)
  }
  
  const result = await OrderModel.findById(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取订单详情失败', error: result.error }, 500)
  }
  
  if (!result.order) {
    return c.json({ success: false, message: '订单不存在' }, 404)
  }
  
  return c.json({
    success: true,
    message: '获取订单详情成功',
    data: result.order
  })
})

// 获取系统设置
admin.get('/settings', async (c) => {
  const result = await SettingModel.getAll(c.env.DB)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取系统设置失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取系统设置成功',
    data: result.settings
  })
})

// 更新系统设置
admin.put('/settings', async (c) => {
  const settings = await c.req.json()
  
  if (typeof settings !== 'object' || settings === null) {
    return c.json({ success: false, message: '设置格式不正确' }, 400)
  }
  
  const result = await SettingModel.updateValues(c.env.DB, settings)
  
  if (!result.success) {
    return c.json({ success: false, message: '更新系统设置失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '更新系统设置成功'
  })
})

// 获取系统日志
admin.get('/logs', async (c) => {
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  const level = c.req.query('level')
  
  let whereClause = ''
  let params: any[] = []
  
  if (level !== undefined) {
    whereClause = 'WHERE level = ?'
    params.push(level)
  }
  
  // 注意：这里需要根据实际的日志表结构进行调整
  const result = await dbPaginate(c.env.DB, 'system_logs', page, limit, whereClause, params)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取系统日志失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取系统日志成功',
    data: {
      list: result.data,
      total: result.total,
      page,
      limit
    }
  })
})

// 辅助函数：执行分页查询
async function dbPaginate(
  db: any,
  table: string,
  page: number = 1,
  limit: number = 10,
  whereClause: string = '',
  params: any[] = []
): Promise<{ success: boolean; data?: any; total?: number; error?: string }> {
  try {
    const offset = (page - 1) * limit
    
    // 获取总数
    const countQuery = `SELECT COUNT(*) as total FROM ${table} ${whereClause}`
    const countResult = await db.prepare(countQuery).bind(...params).all()
    
    // 获取分页数据
    const dataQuery = `SELECT * FROM ${table} ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    const dataResult = await db.prepare(dataQuery).bind(...params, limit, offset).all()
    
    return {
      success: true,
      data: dataResult.results,
      total: countResult.results?.[0]?.total || 0
    }
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message
    }
  }
}

// 辅助函数：执行查询
async function dbQuery(
  db: any,
  query: string,
  params?: any[]
): Promise<{ success: boolean; results?: any; error?: string }> {
  try {
    const stmt = db.prepare(query)
    const results = params ? await stmt.bind(...params).all() : await stmt.all()
    
    return {
      success: true,
      results: results.results
    }
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message
    }
  }
}

export default admin