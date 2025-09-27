import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { authMiddleware } from '../middleware/auth'
import { OrderModel } from '../models/order'
import { UserModel } from '../models/user'
import { ReferralCommissionModel } from '../models/referral'
import { SettingModel } from '../models/setting'

const finance = new Hono()

// 所有财务路由都需要认证
finance.use('*', authMiddleware)

// 获取财务概览
finance.get('/overview', async (c) => {
  const userId = c.user!.id
  
  // 获取用户信息
  const userResult = await UserModel.findById(c.env.DB, userId)
  if (!userResult.success || !userResult.user) {
    return c.json({ success: false, message: '用户不存在' }, 404)
  }
  
  const user = userResult.user
  
  // 获取用户订单统计
  const orderStats = {
    total: 0,
    paid: 0,
    totalAmount: 0
  }
  
  const orderTotalResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM orders WHERE user_id = ?', [userId])
  if (orderTotalResult.success) {
    orderStats.total = orderTotalResult.results?.[0]?.count || 0
  }
  
  const orderPaidResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as amount FROM orders WHERE user_id = ? AND status = 1', [userId])
  if (orderPaidResult.success) {
    orderStats.paid = orderPaidResult.results?.[0]?.count || 0
    orderStats.totalAmount = orderPaidResult.results?.[0]?.amount || 0
  }
  
  // 获取佣金统计
  const commissionStats = {
    total: 0,
    settled: 0,
    unsettled: 0
  }
  
  const commissionResult = await ReferralCommissionModel.getReferrerStats(c.env.DB, userId)
  if (commissionResult.success && commissionResult.stats) {
    commissionStats.total = commissionResult.stats.total_amount || 0
    commissionStats.settled = commissionResult.stats.settled_amount || 0
    commissionStats.unsettled = commissionResult.stats.unsettled_amount || 0
  }
  
  return c.json({
    success: true,
    message: '获取财务概览成功',
    data: {
      balance: user.balance,
      commission_balance: user.commission_balance,
      orderStats,
      commissionStats
    }
  })
})

// 获取交易记录
finance.get('/transactions', async (c) => {
  const userId = c.user!.id
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  const type = c.req.query('type') // order, commission, withdrawal
  
  let whereClause = 'WHERE user_id = ?'
  let params: any[] = [userId]
  
  if (type !== undefined) {
    whereClause += ' AND type = ?'
    params.push(type)
  }
  
  // TODO: 获取交易记录
  // 这里需要根据实际的交易记录表进行查询
  
  return c.json({
    success: true,
    message: '获取交易记录成功',
    data: {
      list: [],
      total: 0,
      page,
      limit
    }
  })
})

// 充值请求验证
const rechargeSchema = z.object({
  amount: z.number().positive('充值金额必须为正数'),
  paymentMethod: z.enum(['alipay', 'wechat', 'paypal'])
})

// 充值
finance.post('/recharge', zValidator('json', rechargeSchema), async (c) => {
  const userId = c.user!.id
  const { amount, paymentMethod } = c.req.valid('json')
  
  // 获取最小充值金额
  const minRechargeResult = await SettingModel.getValue(c.env.DB, 'min_recharge', '10')
  const minRecharge = parseFloat(minRechargeResult.value || '10')
  
  if (amount < minRecharge) {
    return c.json({ success: false, message: `充值金额不能小于${minRecharge}` }, 400)
  }
  
  // TODO: 创建充值订单
  // 这里需要创建充值订单，并调用支付接口
  
  return c.json({
    success: true,
    message: '充值订单创建成功',
    data: {
      orderId: 0, // 充值订单ID
      amount,
      paymentMethod,
      qrCode: 'payment_qr_code_placeholder', // 支付二维码
      url: 'payment_url_placeholder' // 支付链接
    }
  })
})

// 提现请求验证
const withdrawSchema = z.object({
  amount: z.number().positive('提现金额必须为正数'),
  method: z.enum(['alipay', 'wechat', 'bank']),
  account: z.string().min(1, '提现账户不能为空'),
  realName: z.string().min(1, '真实姓名不能为空')
})

// 提现
finance.post('/withdraw', zValidator('json', withdrawSchema), async (c) => {
  const userId = c.user!.id
  const { amount, method, account, realName } = c.req.valid('json')
  
  // 获取用户信息
  const userResult = await UserModel.findById(c.env.DB, userId)
  if (!userResult.success || !userResult.user) {
    return c.json({ success: false, message: '用户不存在' }, 404)
  }
  
  const user = userResult.user
  
  // 检查余额是否足够
  if (user.balance < amount) {
    return c.json({ success: false, message: '余额不足' }, 400)
  }
  
  // 获取最小提现金额
  const minWithdrawResult = await SettingModel.getValue(c.env.DB, 'min_withdraw', '50')
  const minWithdraw = parseFloat(minWithdrawResult.value || '50')
  
  if (amount < minWithdraw) {
    return c.json({ success: false, message: `提现金额不能小于${minWithdraw}` }, 400)
  }
  
  // TODO: 创建提现记录
  // 这里需要创建提现记录，并更新用户余额
  
  return c.json({
    success: true,
    message: '提现申请已提交，请等待审核'
  })
})

// 获取提现记录
finance.get('/withdrawals', async (c) => {
  const userId = c.user!.id
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  
  // TODO: 获取提现记录
  // 这里需要根据实际的提现记录表进行查询
  
  return c.json({
    success: true,
    message: '获取提现记录成功',
    data: {
      list: [],
      total: 0,
      page,
      limit
    }
  })
})

// 管理员路由 - 需要管理员权限
const adminFinance = new Hono()

// 所有管理员路由都需要管理员认证
adminFinance.use('*', authMiddleware)

// 获取财务统计
adminFinance.get('/stats', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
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
  
  // 获取提现统计
  const withdrawalStats = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  }
  
  const withdrawalTotalResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM withdrawals')
  if (withdrawalTotalResult.success) {
    withdrawalStats.total = withdrawalTotalResult.results?.[0]?.amount || 0
  }
  
  const withdrawalPendingResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM withdrawals WHERE status = 0')
  if (withdrawalPendingResult.success) {
    withdrawalStats.pending = withdrawalPendingResult.results?.[0]?.amount || 0
  }
  
  const withdrawalApprovedResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM withdrawals WHERE status = 1')
  if (withdrawalApprovedResult.success) {
    withdrawalStats.approved = withdrawalApprovedResult.results?.[0]?.amount || 0
  }
  
  const withdrawalRejectedResult = await dbQuery(c.env.DB, 'SELECT COALESCE(SUM(amount), 0) as amount FROM withdrawals WHERE status = 2')
  if (withdrawalRejectedResult.success) {
    withdrawalStats.rejected = withdrawalRejectedResult.results?.[0]?.amount || 0
  }
  
  // 获取佣金统计
  const commissionStats = {
    total: 0,
    settled: 0,
    unsettled: 0
  }
  
  const commissionResult = await ReferralCommissionModel.getGlobalStats(c.env.DB)
  if (commissionResult.success && commissionResult.stats) {
    commissionStats.total = commissionResult.stats.total_amount || 0
    commissionStats.settled = commissionResult.stats.settled_amount || 0
    commissionStats.unsettled = commissionResult.stats.unsettled_amount || 0
  }
  
  return c.json({
    success: true,
    message: '获取财务统计成功',
    data: {
      revenueStats,
      withdrawalStats,
      commissionStats
    }
  })
})

// 获取订单列表（分页）
adminFinance.get('/orders', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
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

// 获取提现列表（分页）
adminFinance.get('/withdrawals', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  const status = c.req.query('status')
  
  let whereClause = ''
  let params: any[] = []
  
  if (status !== undefined) {
    whereClause = 'WHERE status = ?'
    params.push(parseInt(status as string, 10))
  }
  
  // TODO: 获取提现记录
  // 这里需要根据实际的提现记录表进行查询
  
  return c.json({
    success: true,
    message: '获取提现记录成功',
    data: {
      list: [],
      total: 0,
      page,
      limit
    }
  })
})

// 审核提现请求验证
const reviewWithdrawalSchema = z.object({
  id: z.number().positive('提现ID必须为正数'),
  status: z.enum(['approved', 'rejected']),
  remark: z.string().optional()
})

// 审核提现
adminFinance.put('/withdrawals/review', zValidator('json', reviewWithdrawalSchema), async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const { id, status, remark } = c.req.valid('json')
  
  // TODO: 审核提现
  // 这里需要根据实际的提现记录表进行更新
  
  return c.json({
    success: true,
    message: '审核提现成功'
  })
})

// 获取佣金列表（分页）
adminFinance.get('/commissions', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  const status = c.req.query('status')
  
  let whereClause = ''
  let params: any[] = []
  
  if (status !== undefined) {
    whereClause = 'WHERE status = ?'
    params.push(parseInt(status as string, 10))
  }
  
  const result = await dbPaginate(c.env.DB, 'referral_commissions', page, limit, whereClause, params)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取佣金列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取佣金列表成功',
    data: {
      list: result.data,
      total: result.total,
      page,
      limit
    }
  })
})

// 结算佣金请求验证
const settleSchema = z.object({
  ids: z.array(z.number().positive('佣金ID必须为正数'))
})

// 批量结算佣金
adminFinance.post('/commissions/settle', zValidator('json', settleSchema), async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const { ids } = c.req.valid('json')
  
  if (ids.length === 0) {
    return c.json({ success: false, message: '请选择要结算的佣金' }, 400)
  }
  
  const result = await ReferralCommissionModel.bulkSettle(c.env.DB, ids)
  
  if (!result.success) {
    return c.json({ success: false, message: '结算佣金失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '结算佣金成功'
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

export { finance, adminFinance }