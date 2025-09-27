import { D1Database } from '@cloudflare/workers-types'
import { dbQuery, dbInsert, dbUpdate, dbDelete, dbPaginate } from '../lib/db'

export interface RedemptionCode {
  id?: number
  code: string
  plan_id: number
  status: number // 0:未使用 1:已使用 2:已过期
  used_by?: number
  used_at?: string
  expires_at?: string
  created_by: number
  created_at?: string
}

export class RedemptionCodeModel {
  // 生成兑换码
  static generateCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 12; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }

  // 创建兑换码
  static async create(db: D1Database, codeData: Omit<RedemptionCode, 'id' | 'created_at'>): Promise<{ success: boolean; id?: number; error?: string }> {
    return dbInsert(db, 'redemption_codes', codeData)
  }

  // 批量创建兑换码
  static async bulkCreate(
    db: D1Database, 
    planId: number, 
    count: number, 
    createdBy: number, 
    expiresAt?: string
  ): Promise<{ success: boolean; codes?: string[]; error?: string }> {
    const codes: string[] = []
    const errors: string[] = []
    
    for (let i = 0; i < count; i++) {
      const code = this.generateCode()
      const data = {
        code,
        plan_id: planId,
        status: 0,
        created_by: createdBy,
        expires_at: expiresAt
      }
      
      const result = await this.create(db, data)
      if (result.success) {
        codes.push(code)
      } else {
        errors.push(result.error || 'Unknown error')
      }
    }
    
    if (errors.length > 0) {
      return { success: false, error: errors.join(', ') }
    }
    
    return { success: true, codes }
  }

  // 根据ID获取兑换码
  static async findById(db: D1Database, id: number): Promise<{ success: boolean; redemptionCode?: RedemptionCode; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM redemption_codes WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, redemptionCode: result.results?.[0] as RedemptionCode }
  }

  // 根据兑换码获取兑换码信息
  static async findByCode(db: D1Database, code: string): Promise<{ success: boolean; redemptionCode?: RedemptionCode; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM redemption_codes WHERE code = ?', [code])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, redemptionCode: result.results?.[0] as RedemptionCode }
  }

  // 获取所有兑换码
  static async getAll(db: D1Database): Promise<{ success: boolean; redemptionCodes?: RedemptionCode[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM redemption_codes ORDER BY created_at DESC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, redemptionCodes: result.results as RedemptionCode[] }
  }

  // 更新兑换码
  static async update(db: D1Database, id: number, redemptionCodeData: Partial<RedemptionCode>): Promise<{ success: boolean; error?: string }> {
    return dbUpdate(db, 'redemption_codes', id, redemptionCodeData)
  }

  // 删除兑换码
  static async delete(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    return dbDelete(db, 'redemption_codes', id)
  }

  // 获取兑换码列表（分页）
  static async getList(db: D1Database, page: number = 1, limit: number = 10): Promise<{ success: boolean; data?: RedemptionCode[]; total?: number; error?: string }> {
    return dbPaginate(db, 'redemption_codes', page, limit)
  }

  // 使用兑换码
  static async use(db: D1Database, code: string, userId: number): Promise<{ success: boolean; redemptionCode?: RedemptionCode; error?: string }> {
    // 先检查兑换码是否存在且有效
    const getResult = await this.findByCode(db, code)
    if (!getResult.success) {
      return { success: false, error: getResult.error }
    }
    
    const redemptionCode = getResult.redemptionCode
    if (!redemptionCode) {
      return { success: false, error: '兑换码不存在' }
    }
    
    if (redemptionCode.status !== 0) {
      return { success: false, error: '兑换码已被使用或已过期' }
    }
    
    if (redemptionCode.expires_at && new Date(redemptionCode.expires_at) < new Date()) {
      return { success: false, error: '兑换码已过期' }
    }
    
    // 更新兑换码状态
    const updateResult = await this.update(db, redemptionCode.id!, {
      status: 1,
      used_by: userId,
      used_at: new Date().toISOString()
    })
    
    if (!updateResult.success) {
      return { success: false, error: updateResult.error }
    }
    
    return { success: true, redemptionCode }
  }

  // 检查兑换码是否有效
  static async isValid(db: D1Database, code: string): Promise<{ success: boolean; isValid: boolean; error?: string }> {
    const result = await this.findByCode(db, code)
    if (!result.success) {
      return { success: false, isValid: false, error: result.error }
    }
    
    const redemptionCode = result.redemptionCode
    if (!redemptionCode) {
      return { success: true, isValid: false }
    }
    
    if (redemptionCode.status !== 0) {
      return { success: true, isValid: false }
    }
    
    if (redemptionCode.expires_at && new Date(redemptionCode.expires_at) < new Date()) {
      return { success: true, isValid: false }
    }
    
    return { success: true, isValid: true }
  }

  // 获取已过期的兑换码
  static async getExpired(db: D1Database): Promise<{ success: boolean; redemptionCodes?: RedemptionCode[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM redemption_codes WHERE status = 0 AND expires_at < datetime("now")')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, redemptionCodes: result.results as RedemptionCode[] }
  }

  // 标记过期兑换码
  static async markExpired(db: D1Database): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE redemption_codes SET status = 2 WHERE status = 0 AND expires_at < datetime("now")')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }
}