import { D1Database } from '@cloudflare/workers-types'
import { dbQuery, dbInsert, dbUpdate, dbDelete, dbPaginate } from '../lib/db'

export interface UserSubscription {
  id?: number
  user_id: number
  plan_id: number
  status: number // 1:有效 0:过期 2:暂停
  start_date: string
  end_date: string
  traffic_used: number
  traffic_total: number
  device_limit: number
  created_at?: string
}

export class UserSubscriptionModel {
  // 创建用户订阅
  static async create(db: D1Database, subscriptionData: Omit<UserSubscription, 'id' | 'created_at'>): Promise<{ success: boolean; id?: number; error?: string }> {
    return dbInsert(db, 'user_subscriptions', subscriptionData)
  }

  // 根据ID获取用户订阅
  static async findById(db: D1Database, id: number): Promise<{ success: boolean; subscription?: UserSubscription; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM user_subscriptions WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, subscription: result.results?.[0] as UserSubscription }
  }

  // 根据用户ID获取当前有效订阅
  static async getCurrentByUserId(db: D1Database, userId: number): Promise<{ success: boolean; subscription?: UserSubscription; error?: string }> {
    const result = await dbQuery(
      db, 
      'SELECT * FROM user_subscriptions WHERE user_id = ? AND status = 1 AND end_date > datetime("now") ORDER BY created_at DESC LIMIT 1', 
      [userId]
    )
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, subscription: result.results?.[0] as UserSubscription }
  }

  // 根据用户ID获取所有订阅
  static async getByUserId(db: D1Database, userId: number): Promise<{ success: boolean; subscriptions?: UserSubscription[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM user_subscriptions WHERE user_id = ? ORDER BY created_at DESC', [userId])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, subscriptions: result.results as UserSubscription[] }
  }

  // 更新用户订阅
  static async update(db: D1Database, id: number, subscriptionData: Partial<UserSubscription>): Promise<{ success: boolean; error?: string }> {
    return dbUpdate(db, 'user_subscriptions', id, subscriptionData)
  }

  // 删除用户订阅
  static async delete(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    return dbDelete(db, 'user_subscriptions', id)
  }

  // 获取用户订阅列表（分页）
  static async getList(db: D1Database, page: number = 1, limit: number = 10): Promise<{ success: boolean; data?: UserSubscription[]; total?: number; error?: string }> {
    return dbPaginate(db, 'user_subscriptions', page, limit)
  }

  // 更新流量使用情况
  static async updateTrafficUsed(db: D1Database, id: number, trafficUsed: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE user_subscriptions SET traffic_used = ? WHERE id = ?', [trafficUsed, id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 检查订阅是否过期
  static async checkExpiration(db: D1Database): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE user_subscriptions SET status = 0 WHERE status = 1 AND end_date < datetime("now")')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 暂停订阅
  static async pause(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE user_subscriptions SET status = 2 WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 恢复订阅
  static async resume(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE user_subscriptions SET status = 1 WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 获取即将过期的订阅
  static async getExpiringSoon(db: D1Database, days: number = 7): Promise<{ success: boolean; subscriptions?: UserSubscription[]; error?: string }> {
    const result = await dbQuery(
      db, 
      'SELECT * FROM user_subscriptions WHERE status = 1 AND end_date BETWEEN datetime("now") AND datetime("now", "+" || ? || " days")', 
      [days]
    )
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, subscriptions: result.results as UserSubscription[] }
  }
}