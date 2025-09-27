
import { D1Database } from '@cloudflare/workers-types'
import { dbQuery, dbInsert, dbUpdate, dbDelete } from '../lib/db'

export interface Setting {
  id?: number
  key: string
  value?: string
  description?: string
  created_at?: string
  updated_at?: string
}

export class SettingModel {
  // 创建设置
  static async create(db: D1Database, settingData: Omit<Setting, 'id' | 'created_at' | 'updated_at'>): Promise<{ success: boolean; id?: number; error?: string }> {
    return dbInsert(db, 'settings', settingData)
  }

  // 根据ID获取设置
  static async findById(db: D1Database, id: number): Promise<{ success: boolean; setting?: Setting; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM settings WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, setting: result.results?.[0] as Setting }
  }

  // 根据键获取设置
  static async findByKey(db: D1Database, key: string): Promise<{ success: boolean; setting?: Setting; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM settings WHERE key = ?', [key])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, setting: result.results?.[0] as Setting }
  }

  // 获取所有设置
  static async getAll(db: D1Database): Promise<{ success: boolean; settings?: Setting[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM settings ORDER BY key ASC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, settings: result.results as Setting[] }
  }

  // 更新设置
  static async update(db: D1Database, id: number, settingData: Partial<Setting>): Promise<{ success: boolean; error?: string }> {
    return dbUpdate(db, 'settings', id, settingData)
  }

  // 删除设置
  static async delete(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    return dbDelete(db, 'settings', id)
  }

  // 根据键更新设置
  static async updateByKey(db: D1Database, key: string, value: string): Promise<{ success: boolean; error?: string }> {
    // 先检查是否存在
    const getResult = await this.findByKey(db, key)
    if (!getResult.success) {
      return { success: false, error: getResult.error }
    }
    
    if (getResult.setting) {
      // 存在则更新
      const result = await dbQuery(
        db, 
        'UPDATE settings SET value = ?, updated_at = datetime("now") WHERE key = ?', 
        [value, key]
      )
      if (!result.success) {
        return { success: false, error: result.error }
      }
    } else {
      // 不存在则创建
      const result = await this.create(db, { key, value })
      if (!result.success) {
        return { success: false, error: result.error }
      }
    }
    
    return { success: true }
  }

  // 根据键获取设置值
  static async getValue(db: D1Database, key: string, defaultValue?: string): Promise<{ success: boolean; value?: string; error?: string }> {
    const result = await this.findByKey(db, key)
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    const value = result.setting?.value || defaultValue
    return { success: true, value }
  }

  // 批量获取设置值
  static async getValues(db: D1Database, keys: string[]): Promise<{ success: boolean; values?: Record<string, string>; error?: string }> {
    if (keys.length === 0) {
      return { success: true, values: {} }
    }
    
    const placeholders = keys.map(() => '?').join(',')
    const result = await dbQuery(db, `SELECT key, value FROM settings WHERE key IN (${placeholders})`, keys)
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    const values: Record<string, string> = {}
    result.results?.forEach((setting: Setting) => {
      values[setting.key] = setting.value || ''
    })
    
    return { success: true, values }
  }

  // 批量更新设置
  static async updateValues(db: D1Database, settings: Record<string, string>): Promise<{ success: boolean; error?: string }> {
    const keys = Object.keys(settings)
    if (keys.length === 0) {
      return { success: true }
    }
    
    for (const key of keys) {
      const result = await this.updateByKey(db, key, settings[key])
      if (!result.success) {
        return { success: false, error: result.error }
      }
    }
    
    return { success: true }
  }

  // 初始化默认设置
  static async initDefaults(db: D1Database): Promise<{ success: boolean; error?: string }> {
    const defaultSettings: Record<string, { value: string; description?: string }> = {
      'site_name': { value: 'VPN销售管理系统', description: '网站名称' },
      'site_description': { value: '专业的VPN服务销售平台', description: '网站描述' },
      'site_keywords': { value: 'VPN,代理,科学上网,翻墙', description: '网站关键词' },
      'site_logo': { value: '/logo.png', description: '网站Logo' },
      'site_favicon': { value: '/favicon.ico', description: '网站图标' },
      'contact_email': { value: 'support@example.com', description: '联系邮箱' },
      '