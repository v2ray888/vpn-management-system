import { D1Database } from '@cloudflare/workers-types'
import { dbQuery, dbInsert, dbUpdate, dbDelete, dbPaginate } from '../lib/db'

export interface User {
  id?: number
  email: string
  password_hash: string
  username?: string
  phone?: string
  avatar_url?: string
  status: number // 1:正常 0:禁用
  referrer_id?: number
  referral_code?: string
  balance: number
  commission_balance: number
  created_at?: string
  updated_at?: string
}

export class UserModel {
  // 创建用户
  static async create(db: D1Database, userData: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<{ success: boolean; id?: number; error?: string }> {
    return dbInsert(db, 'users', userData)
  }

  // 根据ID获取用户
  static async findById(db: D1Database, id: number): Promise<{ success: boolean; user?: User; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM users WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, user: result.results?.[0] as User }
  }

  // 根据邮箱获取用户
  static async findByEmail(db: D1Database, email: string): Promise<{ success: boolean; user?: User; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM users WHERE email = ?', [email])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, user: result.results?.[0] as User }
  }

  // 根据推广码获取用户
  static async findByReferralCode(db: D1Database, referralCode: string): Promise<{ success: boolean; user?: User; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM users WHERE referral_code = ?', [referralCode])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, user: result.results?.[0] as User }
  }

  // 更新用户信息
  static async update(db: D1Database, id: number, userData: Partial<User>): Promise<{ success: boolean; error?: string }> {
    return dbUpdate(db, 'users', id, userData)
  }

  // 删除用户
  static async delete(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    return dbDelete(db, 'users', id)
  }

  // 获取用户列表（分页）
  static async getList(db: D1Database, page: number = 1, limit: number = 10): Promise<{ success: boolean; data?: User[]; total?: number; error?: string }> {
    return dbPaginate(db, 'users', page, limit)
  }

  // 更新用户余额
  static async updateBalance(db: D1Database, id: number, amount: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE users SET balance = balance + ? WHERE id = ?', [amount, id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 更新用户佣金余额
  static async updateCommissionBalance(db: D1Database, id: number, amount: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE users SET commission_balance = commission_balance + ? WHERE id = ?', [amount, id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 生成推广码
  static generateReferralCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }

  // 检查推广码是否唯一
  static async isReferralCodeUnique(db: D1Database, code: string): Promise<boolean> {
    const result = await dbQuery(db, 'SELECT COUNT(*) as count FROM users WHERE referral_code = ?', [code])
    if (!result.success) {
      return false
    }
    
    return (result.results?.[0]?.count || 0) === 0
  }
}