import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { adminAuthMiddleware } from '../middleware/auth'
import { UserModel } from '../models/user'
import { OrderModel } from '../models/order'
import { UserSubscriptionModel } from '../models/subscription'
import { ReferralCommissionModel } from '../models/referral'
import { ServerModel } from '../models/server'

const statistics = new Hono()

// 所有统计路由都需要管理员认证
statistics.use('*', adminAuthMiddleware)

// 获取仪表板数据
statistics.get('/dashboard', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  // 获取用户统计
  const userStats = {
    total: 0,
    active: 0,
    today: 0,
    thisMonth: 0,
    lastMonth: 0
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
  
  const userThisMonthResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM users WHERE strftime("%Y-%m", created_at) = strftime("%Y-%m", "now")')
  if (userThisMonthResult.success) {
    userStats.thisMonth = userThisMonthResult.results?.[0]?.count || 0
  }
  
  const userLastMonthResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM users WHERE strftime("%Y-%m", created_at) = strftime("%Y-%m", "now", "-1 month")')
  if (userLastMonthResult.success) {
    userStats.lastMonth = userLastMonthResult.results?.[0]?.count || 0
  }
  
  // 获取订单统计
  const orderStats = {
    total: 0,
    paid: 0,
    pending: 0,
    todayAmount: 0,
    thisMonthAmount: 0,
    lastMonthAmount: 0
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
  
  const orderThisMonthAmountResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM orders WHERE status = 1 AND strftime("%Y-%m", paid_at) = strftime("%Y-%m", "now")')
  if (orderThisMonthAmountResult.success) {
    orderStats.thisMonthAmount = orderThisMonthAmountResult.results?.[0]?.amount || 0
  }
  
  const orderLastMonthAmountResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM orders WHERE status = 1 AND strftime("%Y-%m", paid_at) = strftime("%Y-%m", "now", "-1 month")')
  if (orderLastMonthAmountResult.success) {
    orderStats.lastMonthAmount = orderLastMonthAmountResult.results?.[0]?.amount || 0
  }
  
  // 获取订阅统计
  const subscriptionStats = {
    total: 0,
    active: 0,
    expiring: 0,
    expired: 0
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
  
  const subscriptionExpiredResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM user_subscriptions WHERE status = 1 AND end_date <= datetime("now")')
  if (subscriptionExpiredResult.success) {
    subscriptionStats.expired = subscriptionExpiredResult.results?.[0]?.count || 0
  }
  
  // 获取收入统计
  const revenueStats = {
    total: 0,
    thisMonth: 0,
    lastMonth: 0,
    today: 0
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
  
  const revenueTodayResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM orders WHERE status = 1 AND DATE(paid_at) = DATE("now")')
  if (revenueTodayResult.success) {
    revenueStats.today = revenueTodayResult.results?.[0]?.amount || 0
  }
  
  // 获取推广统计
  const referralStats = {
    totalUsers: 0,
    totalCommissions: 0,
    settledCommissions: 0,
    unsettledCommissions: 0
  }
  
  const referralUsersResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM users WHERE referrer_id IS NOT NULL')
  if (referralUsersResult.success) {
    referralStats.totalUsers = referralUsersResult.results?.[0]?.count || 0
  }
  
  const commissionResult = await ReferralCommissionModel.getGlobalStats(c.env.DB)
  if (commissionResult.success && commissionResult.stats) {
    referralStats.totalCommissions = commissionResult.stats.total_amount || 0
    referralStats.settledCommissions = commissionResult.stats.settled_amount || 0
    referralStats.unsettledCommissions = commissionResult.stats.unsettled_amount || 0
  }
  
  return c.json({
    success: true,
    message: '获取仪表板数据成功',
    data: {
      userStats,
      orderStats,
      subscriptionStats,
      revenueStats,
      referralStats
    }
  })
})

// 获取用户增长趋势
statistics.get('/user-growth', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const period = c.req.query('period') || '30' // 默认30天
  
  // 获取用户增长数据
  const result = await dbQuery(c.env.DB, `
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as count
    FROM users
    WHERE DATE(created_at) >= DATE("now", "-${period} days")
    GROUP BY DATE(created_at)
    ORDER BY DATE(created_at)
  `)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取用户增长趋势失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取用户增长趋势成功',
    data: result.results
  })
})

// 获取收入趋势
statistics.get('/revenue-trend', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const period = c.req.query('period') || '30' // 默认30天
  
  // 获取收入趋势数据
  const result = await dbQuery(c.env.DB, `
    SELECT 
      DATE(paid_at) as date,
      SUM(amount) as amount
    FROM orders
    WHERE status = 1 AND DATE(paid_at) >= DATE("now", "-${period} days")
    GROUP BY DATE(paid_at)
    ORDER BY DATE(paid_at)
  `)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取收入趋势失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取收入趋势成功',
    data: result.results
  })
})

// 获取套餐销售统计
statistics.get('/plan-sales', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const period = c.req.query('period') || '30' // 默认30天
  
  // 获取套餐销售数据
  const result = await dbQuery(c.env.DB, `
    SELECT 
      p.name as plan_name,
      COUNT(o.id) as count,
      SUM(o.amount) as amount
    FROM orders o
    JOIN plans p ON o.plan_id = p.id
    WHERE o.status = 1 AND DATE(o.paid_at) >= DATE("now", "-${period} days")
    GROUP BY o.plan_id
    ORDER BY count DESC
  `)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取套餐销售统计失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取套餐销售统计成功',
    data: result.results
  })
})

// 获取支付方式统计
statistics.get('/payment-methods', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const period = c.req.query('period') || '30' // 默认30天
  
  // 获取支付方式数据
  const result = await dbQuery(c.env.DB, `
    SELECT 
      payment_method,
      COUNT(*) as count,
      SUM(amount) as amount
    FROM orders
    WHERE status = 1 AND DATE(paid_at) >= DATE("now", "-${period} days")
    GROUP BY payment_method
    ORDER BY count DESC
  `)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取支付方式统计失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取支付方式统计成功',
    data: result.results
  })
})

// 获取用户地区分布
statistics.get('/user-distribution', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  // 获取用户地区分布数据
  // 注意：这里需要根据实际的地区字段进行调整
  const result = await dbQuery(c.env.DB, `
    SELECT 
      country,
      COUNT(*) as count
    FROM users
    WHERE country IS NOT NULL
    GROUP BY country
    ORDER BY count DESC
    LIMIT 10
  `)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取用户地区分布失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取用户地区分布成功',
    data: result.results
  })
})

// 获取服务器负载统计
statistics.get('/server-load', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  // 获取服务器列表
  const serversResult = await ServerModel.getActiveServers(c.env.DB)
  
  if (!serversResult.success) {
    return c.json({ success: false, message: '获取服务器列表失败', error: serversResult.error }, 500)
  }
  
  const servers = serversResult.servers || []
  
  // 获取每个服务器的用户数量
  const serverStats = []
  
  for (const server of servers) {
    // 获取订阅该服务器的用户数量
    const userCountResult = await dbQuery(c.env.DB, `
      SELECT COUNT(*) as count
      FROM user_subscriptions us
      JOIN servers s ON us.server_id = s.id
      WHERE us.status = 1 AND s.id = ?
    `, [server.id])
    
    const userCount = userCountResult.success ? (userCountResult.results?.[0]?.count || 0) : 0
    
    serverStats.push({
      id: server.id,
      name: server.name,
      country: server.country,
      protocol: server.protocol,
      userCount,
      loadBalance: server.load_balance
    })
  }
  
  return c.json({
    success: true,
    message: '获取服务器负载统计成功',
    data: serverStats
  })
})

// 导出报表请求验证
const exportSchema = z.object({
  type: z.enum(['users', 'orders', 'subscriptions', 'revenue', 'referrals']),
  format: z.enum(['csv', 'xlsx']),
  startDate: z.string().optional(),
  endDate: z.string().optional()
})

// 导出报表
statistics.post('/export', zValidator('json', exportSchema), async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const { type, format, startDate, endDate } = c.req.valid('json')
  
  // TODO: 实现报表导出功能
  // 这里需要根据不同的报表类型和格式，生成对应的报表文件
  
  return c.json({
    success: true,
    message: '报表导出成功',
    data: {
      downloadUrl: 'report_download_url_placeholder'
    }
  })
})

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

export default statistics