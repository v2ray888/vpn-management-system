import { D1Database } from '@cloudflare/workers-types'
import { dbQuery, dbInsert, dbUpdate, dbDelete, dbPaginate } from '../lib/db'

export interface Server {
  id?: number
  name: string
  host: string
  port: number
  protocol: string // ss, v2ray, trojan, hysteria
  method?: string
  password?: string
  uuid?: string
  path?: string
  country?: string
  city?: string
  load_balance: number
  is_active: number
  created_at?: string
}

export class ServerModel {
  // 创建服务器节点
  static async create(db: D1Database, serverData: Omit<Server, 'id' | 'created_at'>): Promise<{ success: boolean; id?: number; error?: string }> {
    return dbInsert(db, 'servers', serverData)
  }

  // 根据ID获取服务器节点
  static async findById(db: D1Database, id: number): Promise<{ success: boolean; server?: Server; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM servers WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, server: result.results?.[0] as Server }
  }

  // 获取所有激活的服务器节点
  static async getActiveServers(db: D1Database): Promise<{ success: boolean; servers?: Server[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM servers WHERE is_active = 1 ORDER BY load_balance DESC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, servers: result.results as Server[] }
  }

  // 获取所有服务器节点
  static async getAll(db: D1Database): Promise<{ success: boolean; servers?: Server[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM servers ORDER BY load_balance DESC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, servers: result.results as Server[] }
  }

  // 更新服务器节点
  static async update(db: D1Database, id: number, serverData: Partial<Server>): Promise<{ success: boolean; error?: string }> {
    return dbUpdate(db, 'servers', id, serverData)
  }

  // 删除服务器节点
  static async delete(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    return dbDelete(db, 'servers', id)
  }

  // 获取服务器节点列表（分页）
  static async getList(db: D1Database, page: number = 1, limit: number = 10): Promise<{ success: boolean; data?: Server[]; total?: number; error?: string }> {
    return dbPaginate(db, 'servers', page, limit)
  }

  // 更新服务器节点负载权重
  static async updateLoadBalance(db: D1Database, id: number, loadBalance: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE servers SET load_balance = ? WHERE id = ?', [loadBalance, id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 切换服务器节点状态
  static async toggleStatus(db: D1Database, id: number): Promise<{ success: boolean; is_active?: number; error?: string }> {
    // 先获取当前状态
    const getResult = await this.findById(db, id)
    if (!getResult.success) {
      return { success: false, error: getResult.error }
    }
    
    const currentStatus = getResult.server?.is_active || 0
    const newStatus = currentStatus === 1 ? 0 : 1
    
    const result = await dbQuery(db, 'UPDATE servers SET is_active = ? WHERE id = ?', [newStatus, id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, is_active: newStatus }
  }

  // 根据协议获取服务器节点
  static async getByProtocol(db: D1Database, protocol: string): Promise<{ success: boolean; servers?: Server[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM servers WHERE protocol = ? AND is_active = 1 ORDER BY load_balance DESC', [protocol])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, servers: result.results as Server[] }
  }

  // 根据国家获取服务器节点
  static async getByCountry(db: D1Database, country: string): Promise<{ success: boolean; servers?: Server[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM servers WHERE country = ? AND is_active = 1 ORDER BY load_balance DESC', [country])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, servers: result.results as Server[] }
  }
}