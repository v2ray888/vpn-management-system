import { D1Database } from '@cloudflare/workers-types'
import { dbQuery, dbInsert, dbUpdate, dbDelete, dbPaginate } from '../lib/db'

export interface Plan {
  id?: number
  name: string
  description?: string
  price: number
  duration_days: number
  traffic_gb: number
  device_limit: number
  sort_order: number
  is_active: number
  created_at?: string
  updated_at?: string
}

export class PlanModel {
  // 创建套餐
  static async create(db: D1Database, planData: Omit<Plan, 'id' | 'created_at' | 'updated_at'>): Promise<{ success: boolean; id?: number; error?: string }> {
    return dbInsert(db, 'plans', planData)
  }

  // 根据ID获取套餐
  static async findById(db: D1Database, id: number): Promise<{ success: boolean; plan?: Plan; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM plans WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, plan: result.results?.[0] as Plan }
  }

  // 获取所有激活的套餐
  static async getActivePlans(db: D1Database): Promise<{ success: boolean; plans?: Plan[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM plans WHERE is_active = 1 ORDER BY sort_order ASC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, plans: result.results as Plan[] }
  }

  // 获取所有套餐
  static async getAll(db: D1Database): Promise<{ success: boolean; plans?: Plan[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM plans ORDER BY sort_order ASC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, plans: result.results as Plan[] }
  }

  // 更新套餐
  static async update(db: D1Database, id: number, planData: Partial<Plan>): Promise<{ success: boolean; error?: string }> {
    return dbUpdate(db, 'plans', id, planData)
  }

  // 删除套餐
  static async delete(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    return dbDelete(db, 'plans', id)
  }

  // 获取套餐列表（分页）
  static async getList(db: D1Database, page: number = 1, limit: number = 10): Promise<{ success: boolean; data?: Plan[]; total?: number; error?: string }> {
    return dbPaginate(db, 'plans', page, limit)
  }

  // 更新套餐排序
  static async updateSortOrder(db: D1Database, id: number, sortOrder: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE plans SET sort_order = ? WHERE id = ?', [sortOrder, id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 切换套餐状态
  static async toggleStatus(db: D1Database, id: number): Promise<{ success: boolean; is_active?: number; error?: string }> {
    // 先获取当前状态
    const getResult = await this.findById(db, id)
    if (!getResult.success) {
      return { success: false, error: getResult.error }
    }
    
    const currentStatus = getResult.plan?.is_active || 0
    const newStatus = currentStatus === 1 ? 0 : 1
    
    const result = await dbQuery(db, 'UPDATE plans SET is_active = ? WHERE id = ?', [newStatus, id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, is_active: newStatus }
  }
}