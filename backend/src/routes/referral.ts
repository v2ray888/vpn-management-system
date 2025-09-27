import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { authMiddleware } from '../middleware/auth'
import { UserModel } from '../models/user'
import { ReferralCommissionModel } from '../models/referral'
import { SettingModel } from '../models/setting'

const referral = new Hono()

// 所有推广分销路由都需要认证
referral.use('*', authMiddleware)

// 获取推广信息
referral.get('/info', async (c) => {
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
  
  // 获取推广链接
  const baseUrlResult = await SettingModel.getValue(c.env.DB, 'site_url', 'https://example.com')
  const baseUrl = baseUrlResult.value || 'https://example.com'
  const referralLink = `${baseUrl}/register?ref=${user.referral_code}`
  
  // 获取佣金比例
  const commissionRateResult = await SettingModel.getValue(c.env.DB, 'commission_rate', '10')
  const commissionRate = parseFloat(commissionRateResult.value || '10')
  
  // 获取推荐奖励
  const referralBonusResult = await SettingModel.getValue(c.env.DB, 'referral_bonus', '5')
  const referralBonus = parseFloat(referralBonusResult.value || '5')
  
  return c.json({
    success: true,
    message: '获取推广信息成功',
    data: {
      referral_code: user.referral_code,
      referral_link: referralLink,
      total_referrals: stats?.total_count || 0,
      settled_commissions: stats?.settled_amount || 0,
      unsettled_commissions: stats?.unsettled_amount || 0,
      commission_balance: user.commission_balance,
      commission_rate: commissionRate,
      referral_bonus: referralBonus
    }
  })
})

// 获取佣金明细
referral.get('/commissions', async (c) => {
  const userId = c.user!.id
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  const status = c.req.query('status')
  
  let whereClause = 'WHERE referrer_id = ?'
  let params: any[] = [userId]
  
  if (status !== undefined) {
    whereClause += ' AND status = ?'
    params.push(parseInt(status as string, 10))
  }
  
  // 执行分页查询
  const result = await dbPaginate(c.env.DB, 'referral_commissions', page, limit, whereClause, params)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取佣金明细失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取佣金明细成功',
    data: {
      list: result.data,
      total: result.total,
      page,
      limit
    }
  })
})

// 获取推广用户列表
referral.get('/users', async (c) => {
  const userId = c.user!.id
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  
  // 执行分页查询
  const whereClause = 'WHERE referrer_id = ?'
  const params: any[] = [userId]
  
  const result = await dbPaginate(c.env.DB, 'users', page, limit, whereClause, params)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取推广用户列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取推广用户列表成功',
    data: {
      list: result.data,
      total: result.total,
      page,
      limit
    }
  })
})

// 提现佣金请求验证
const withdrawSchema = z.object({
  amount: z.number().positive('提现金额必须为正数'),
  method: z.enum(['alipay', 'wechat', 'bank']),
  account: z.string().min(1, '提现账户不能为空'),
  realName: z.string().min(1, '真实姓名不能为空')
})

// 提现佣金
referral.post('/withdraw', zValidator('json', withdrawSchema), async (c) => {
  const userId = c.user!.id
  const { amount, method, account, realName } = c.req.valid('json')
  
  // 获取用户信息
  const userResult = await UserModel.findById(c.env.DB, userId)
  if (!userResult.success || !userResult.user) {
    return c.json({ success: false, message: '用户不存在' }, 404)
  }
  
  const user = userResult.user
  
  // 检查佣金余额是否足够
  if (user.commission_balance < amount) {
    return c.json({ success: false, message: '佣金余额不足' }, 400)
  }
  
  // 获取最小提现金额
  const minWithdrawResult = await SettingModel.getValue(c.env.DB, 'min_withdraw', '50')
  const minWithdraw = parseFloat(minWithdrawResult.value || '50')
  
  if (amount < minWithdraw) {
    return c.json({ success: false, message: `提现金额不能小于${minWithdraw}` }, 400)
  }
  
  // TODO: 创建提现记录
  // 这里需要创建提现记录，并更新用户佣金余额
  
  return c.json({
    success: true,
    message: '提现申请已提交，请等待审核'
  })
})

// 获取提现记录
referral.get('/withdrawals', async (c) => {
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
const adminReferral = new Hono()

// 所有管理员路由都需要管理员认证
adminReferral.use('*', authMiddleware)

// 获取全局推广统计
adminReferral.get('/stats', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const statsResult = await ReferralCommissionModel.getGlobalStats(c.env.DB)
  
  if (!statsResult.success) {
    return c.json({ success: false, message: '获取推广统计失败', error: statsResult.error }, 500)
  }
  
  const stats = statsResult.stats
  
  // 获取推广用户总数
  const referralUsersResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM users WHERE referrer_id IS NOT NULL')
  const referralUsersCount = referralUsersResult.success ? (referralUsersResult.results?.[0]?.count || 0) : 0
  
  // 获取今日推广用户数
  const todayReferralUsersResult = await dbQuery(c.env.DB, 'SELECT COUNT(*) as count FROM users WHERE referrer_id IS NOT NULL AND DATE(created_at) = DATE("now")')
  const todayReferralUsersCount = todayReferralUsersResult.success ? (todayReferralUsersResult.results?.[0]?.count || 0) : 0
  
  // 获取待结算佣金总额
  const unsettledCommissionsResult = await ReferralCommissionModel.getUnsettled(c.env.DB)
  const unsettledCommissions = unsettledCommissionsResult.success ? unsettledCommissionsResult.commissions || [] : []
  const unsettledCommissionsTotal = unsettledCommissions.reduce((sum, commission) => sum + commission.commission_amount, 0)
  
  return c.json({
    success: true,
    message: '获取推广统计成功',
    data: {
      total_commissions: stats?.total_amount || 0,
      settled_commissions: stats?.settled_amount || 0,
      unsettled_commissions: stats?.unsettled_amount || 0,
      total_referrals: referralUsersCount,
      today_referrals: todayReferralUsersCount,
      unsettled_commissions_total: unsettledCommissionsTotal
    }
  })
})

// 获取佣金列表（分页）
adminReferral.get('/commissions', async (c) => {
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
adminReferral.post('/settle', zValidator('json', settleSchema), async (c) => {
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

// 获取提现列表（分页）
adminReferral.get('/withdrawals', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  const status = c.req.query('status')
  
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
adminReferral.put('/withdrawals/review', zValidator('json', reviewWithdrawalSchema), async (c) => {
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

export { referral, adminReferral }