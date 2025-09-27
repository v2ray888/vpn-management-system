import { D1Database } from '@cloudflare/workers-types'
import { dbQuery, dbInsert, dbUpdate, dbDelete, dbPaginate } from '../lib/db'

export interface ReferralCommission {
  id?: number
  referrer_id: number
  referee_id: number
  order_id: number
  commission_rate: number
  commission_amount: number
  status: number // 0:待结算 1:已结算
  settled_at?: string
  created_at?: string
}

export class ReferralCommissionModel {
  // 创建推广佣金
  static async create(db: D1Database, commissionData: Omit<ReferralCommission, 'id' | 'created_at'>): Promise<{ success: boolean; id?: number; error?: string }> {
    return dbInsert(db, 'referral_commissions', commissionData)
  }

  // 根据ID获取推广佣金
  static async findById(db: D1Database, id: number): Promise<{ success: boolean; commission?: ReferralCommission; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM referral_commissions WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, commission: result.results?.[0] as ReferralCommission }
  }

  // 根据推荐人ID获取佣金列表
  static async getByReferrerId(db: D1Database, referrerId: number): Promise<{ success: boolean; commissions?: ReferralCommission[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM referral_commissions WHERE referrer_id = ? ORDER BY created_at DESC', [referrerId])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, commissions: result.results as ReferralCommission[] }
  }

  // 根据被推荐人ID获取佣金列表
  static async getByRefereeId(db: D1Database, refereeId: number): Promise<{ success: boolean; commissions?: ReferralCommission[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM referral_commissions WHERE referee_id = ? ORDER BY created_at DESC', [refereeId])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, commissions: result.results as ReferralCommission[] }
  }

  // 获取所有佣金
  static async getAll(db: D1Database): Promise<{ success: boolean; commissions?: ReferralCommission[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM referral_commissions ORDER BY created_at DESC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, commissions: result.results as ReferralCommission[] }
  }

  // 更新佣金
  static async update(db: D1Database, id: number, commissionData: Partial<ReferralCommission>): Promise<{ success: boolean; error?: string }> {
    return dbUpdate(db, 'referral_commissions', id, commissionData)
  }

  // 删除佣金
  static async delete(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    return dbDelete(db, 'referral_commissions', id)
  }

  // 获取佣金列表（分页）
  static async getList(db: D1Database, page: number = 1, limit: number = 10): Promise<{ success: boolean; data?: ReferralCommission[]; total?: number; error?: string }> {
    return dbPaginate(db, 'referral_commissions', page, limit)
  }

  // 结算佣金
  static async settle(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(
      db, 
      'UPDATE referral_commissions SET status = 1, settled_at = datetime("now") WHERE id = ? AND status = 0', 
      [id]
    )
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 批量结算佣金
  static async bulkSettle(db: D1Database, ids: number[]): Promise<{ success: boolean; error?: string }> {
    if (ids.length === 0) {
      return { success: true }
    }
    
    const placeholders = ids.map(() => '?').join(',')
    const result = await dbQuery(
      db, 
      `UPDATE referral_commissions SET status = 1, settled_at = datetime("now") WHERE id IN (${placeholders}) AND status = 0`, 
      ids
    )
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 获取待结算佣金
  static async getUnsettled(db: D1Database): Promise<{ success: boolean; commissions?: ReferralCommission[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM referral_commissions WHERE status = 0 ORDER BY created_at ASC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, commissions: result.results as ReferralCommission[] }
  }

  // 获取已结算佣金
  static async getSettled(db: D1Database): Promise<{ success: boolean; commissions?: ReferralCommission[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM referral_commissions WHERE status = 1 ORDER BY settled_at DESC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, commissions: result.results as ReferralCommission[] }
  }

  // 获取推荐人佣金统计
  static async getReferrerStats(db: D1Database, referrerId: number): Promise<{ success: boolean; stats?: any; error?: string }> {
    const result = await dbQuery(
      db, 
      `SELECT 
        COUNT(*) as total_count,
        SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as unsettled_count,
        SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as settled_count,
        SUM(commission_amount) as total_amount,
        SUM(CASE WHEN status = 0 THEN commission_amount ELSE 0 END) as unsettled_amount,
        SUM(CASE WHEN status = 1 THEN commission_amount ELSE 0 END) as settled_amount
       FROM referral_commissions 
       WHERE referrer_id = ?`, 
      [referrerId]
    )
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, stats: result.results?.[0] }
  }

  // 获取全局佣金统计
  static async getGlobalStats(db: D1Database): Promise<{ success: boolean; stats?: any; error?: string }> {
    const result = await dbQuery(
      db, 
      `SELECT 
        COUNT(*) as total_count,
        SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as unsettled_count,
        SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as settled_count,
        SUM(commission_amount) as total_amount,
        SUM(CASE WHEN status = 0 THEN commission_amount ELSE 0 END) as unsettled_amount,
        SUM(CASE WHEN status = 1 THEN commission_amount ELSE 0 END) as settled_amount
       FROM referral_commissions`
    )
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, stats: result.results?.[0] }
  }
}