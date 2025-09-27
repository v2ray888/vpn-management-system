import { D1Database } from '@cloudflare/workers-types'

export interface Env {
  DB: D1Database
  JWT_SECRET: string
  ENVIRONMENT: string
}

// 数据库查询辅助函数
export async function dbQuery(
  db: D1Database,
  query: string,
  params?: any[]
): Promise<{ success: boolean; results?: any; error?: string }> {
  try {
    const stmt = db.prepare(query)
    const results = params ? await stmt.bind(...params).all() : await stmt.all()
    
    if (results.error) {
      return { success: false, error: results.error }
    }
    
    return { success: true, results: results.results }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
}

// 数据库插入辅助函数
export async function dbInsert(
  db: D1Database,
  table: string,
  data: Record<string, any>
): Promise<{ success: boolean; id?: number; error?: string }> {
  try {
    const columns = Object.keys(data).join(', ')
    const placeholders = Object.keys(data).map(() => '?').join(', ')
    const values = Object.values(data)
    
    const query = `INSERT INTO ${table} (${columns}) VALUES (${placeholders})`
    const stmt = db.prepare(query)
    const result = await stmt.bind(...values).run()
    
    if (result.error) {
      return { success: false, error: result.error }
    }
    
    return { success: true, id: result.meta.last_row_id }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
}

// 数据库更新辅助函数
export async function dbUpdate(
  db: D1Database,
  table: string,
  id: number,
  data: Record<string, any>
): Promise<{ success: boolean; error?: string }> {
  try {
    const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ')
    const values = [...Object.values(data), id]
    
    const query = `UPDATE ${table} SET ${setClause} WHERE id = ?`
    const stmt = db.prepare(query)
    const result = await stmt.bind(...values).run()
    
    if (result.error) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
}

// 数据库删除辅助函数
export async function dbDelete(
  db: D1Database,
  table: string,
  id: number
): Promise<{ success: boolean; error?: string }> {
  try {
    const query = `DELETE FROM ${table} WHERE id = ?`
    const stmt = db.prepare(query)
    const result = await stmt.bind(id).run()
    
    if (result.error) {
      return { success: false, error: result.error }
    }
    
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
}

// 分页查询辅助函数
export async function dbPaginate(
  db: D1Database,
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
    const countResult = await dbQuery(db, countQuery, params)
    if (!countResult.success) {
      return { success: false, error: countResult.error }
    }
    
    const total = countResult.results?.[0]?.total || 0
    
    // 获取分页数据
    const dataQuery = `SELECT * FROM ${table} ${whereClause} LIMIT ? OFFSET ?`
    const dataResult = await dbQuery(db, dataQuery, [...params, limit, offset])
    if (!dataResult.success) {
      return { success: false, error: dataResult.error }
    }
    
    return {
      success: true,
      data: dataResult.results,
      total
    }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
}