import { D1Database } from '@cloudflare/workers-types'
import { dbQuery, dbInsert, dbUpdate, dbDelete, dbPaginate } from '../lib/db'

export interface Order {
  id?: number
  order_no: string
  user_id: number
  plan_id: number
  amount: number
  status: number // 0:待支付 1:已支付 2:已取消 3:已退款
  payment_method?: string // alipay, wechat, paypal
  payment_id?: string
  paid_at?: string
  created_at?: string
}

export class OrderModel {
  // 生成订单号
  static generateOrderNo(): string {
    const timestamp = Date.now().toString()
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    return `VPN${timestamp}${random}`
  }

  // 创建订单
  static async create(db: D1Database, orderData: Omit<Order, 'id' | 'order_no' | 'created_at'>): Promise<{ success: boolean; id?: number; order_no?: string; error?: string }> {
    const orderNo = this.generateOrderNo()
    const data = { ...orderData, order_no: orderNo }
    const result = await dbInsert(db, 'orders', data)
    
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, id: result.id, order_no: orderNo }
  }

  // 根据ID获取订单
  static async findById(db: D1Database, id: number): Promise<{ success: boolean; order?: Order; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM orders WHERE id = ?', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, order: result.results?.[0] as Order }
  }

  // 根据订单号获取订单
  static async findByOrderNo(db: D1Database, orderNo: string): Promise<{ success: boolean; order?: Order; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM orders WHERE order_no = ?', [orderNo])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, order: result.results?.[0] as Order }
  }

  // 根据用户ID获取订单列表
  static async getByUserId(db: D1Database, userId: number): Promise<{ success: boolean; orders?: Order[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [userId])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, orders: result.results as Order[] }
  }

  // 更新订单
  static async update(db: D1Database, id: number, orderData: Partial<Order>): Promise<{ success: boolean; error?: string }> {
    return dbUpdate(db, 'orders', id, orderData)
  }

  // 删除订单
  static async delete(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    return dbDelete(db, 'orders', id)
  }

  // 获取订单列表（分页）
  static async getList(db: D1Database, page: number = 1, limit: number = 10): Promise<{ success: boolean; data?: Order[]; total?: number; error?: string }> {
    return dbPaginate(db, 'orders', page, limit)
  }

  // 更新订单状态
  static async updateStatus(db: D1Database, id: number, status: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE orders SET status = ? WHERE id = ?', [status, id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 标记订单为已支付
  static async markAsPaid(db: D1Database, id: number, paymentMethod: string, paymentId: string): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(
      db, 
      'UPDATE orders SET status = 1, payment_method = ?, payment_id = ?, paid_at = datetime("now") WHERE id = ?', 
      [paymentMethod, paymentId, id]
    )
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 取消订单
  static async cancel(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE orders SET status = 2 WHERE id = ? AND status = 0', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 退款订单
  static async refund(db: D1Database, id: number): Promise<{ success: boolean; error?: string }> {
    const result = await dbQuery(db, 'UPDATE orders SET status = 3 WHERE id = ? AND status = 1', [id])
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  }

  // 获取待支付订单
  static async getPendingOrders(db: D1Database): Promise<{ success: boolean; orders?: Order[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM orders WHERE status = 0 ORDER BY created_at ASC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, orders: result.results as Order[] }
  }

  // 获取已支付订单
  static async getPaidOrders(db: D1Database): Promise<{ success: boolean; orders?: Order[]; error?: string }> {
    const result = await dbQuery(db, 'SELECT * FROM orders WHERE status = 1 ORDER BY created_at DESC')
    if (!result.success) {
      return { success: false, error: result.error }
    }
    
    return { success: true, orders: result.results as Order[] }
  }
}