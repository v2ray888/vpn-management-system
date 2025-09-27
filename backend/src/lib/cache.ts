// 简单的内存缓存实现
class MemoryCache {
  private cache: Map<string, { value: any; expires: number }> = new Map()
  
  // 设置缓存
  set(key: string, value: any, ttl: number = 300): void {
    const expires = Date.now() + ttl * 1000
    this.cache.set(key, { value, expires })
  }
  
  // 获取缓存
  get(key: string): any | null {
    const item = this.cache.get(key)
    if (!item) {
      return null
    }
    
    if (Date.now() > item.expires) {
      this.cache.delete(key)
      return null
    }
    
    return item.value
  }
  
  // 删除缓存
  delete(key: string): void {
    this.cache.delete(key)
  }
  
  // 清空缓存
  clear(): void {
    this.cache.clear()
  }
  
  // 获取缓存大小
  size(): number {
    return this.cache.size
  }
}

// 创建全局缓存实例
const cache = new MemoryCache()

// 缓存装饰器
export function cacheable(key: string, ttl: number = 300) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = async function (...args: any[]) {
      // 生成缓存键
      const cacheKey = `${key}:${JSON.stringify(args)}`
      
      // 尝试从缓存获取
      const cachedValue = cache.get(cacheKey)
      if (cachedValue !== null) {
        return cachedValue
      }
      
      // 执行原方法
      const result = await originalMethod.apply(this, args)
      
      // 将结果存入缓存
      cache.set(cacheKey, result, ttl)
      
      return result
    }
    
    return descriptor
  }
}

// 缓存工具函数
export const cacheUtil = {
  // 设置缓存
  set: (key: string, value: any, ttl: number = 300): void => {
    cache.set(key, value, ttl)
  },
  
  // 获取缓存
  get: (key: string): any | null => {
    return cache.get(key)
  },
  
  // 删除缓存
  delete: (key: string): void => {
    cache.delete(key)
  },
  
  // 清空缓存
  clear: (): void => {
    cache.clear()
  },
  
  // 获取缓存大小
  size: (): number => {
    return cache.size()
  }
}

// 数据库查询缓存
export async function cachedQuery(
  db: any,
  query: string,
  params?: any[],
  ttl: number = 300
): Promise<{ success: boolean; results?: any; error?: string }> {
  // 生成缓存键
  const cacheKey = `db:${query}:${JSON.stringify(params || [])}`
  
  // 尝试从缓存获取
  const cachedValue = cache.get(cacheKey)
  if (cachedValue !== null) {
    return cachedValue
  }
  
  try {
    const stmt = db.prepare(query)
    const results = params ? await stmt.bind(...params).all() : await stmt.all()
    
    const result = {
      success: true,
      results: results.results
    }
    
    // 将结果存入缓存
    cache.set(cacheKey, result, ttl)
    
    return result
  } catch (error) {
    const result = {
      success: false,
      error: (error as Error).message
    }
    
    // 将错误结果也存入缓存，但时间较短
    cache.set(cacheKey, result, 60)
    
    return result
  }
}

// 清除特定查询的缓存
export function clearQueryCache(query: string, params?: any[]): void {
  const cacheKey = `db:${query}:${JSON.stringify(params || [])}`
  cache.delete(cacheKey)
}

// 清除所有查询缓存
export function clearAllQueryCache(): void {
  // 遍历所有缓存键，删除以 'db:' 开头的缓存
  for (const key of cache['cache'].keys()) {
    if (key.startsWith('db:')) {
      cache.delete(key)
    }
  }
}