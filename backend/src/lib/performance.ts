// 性能监控工具

// 性能指标接口
export interface PerformanceMetrics {
  requestCount: number
  responseTime: {
    min: number
    max: number
    avg: number
  }
  errorRate: number
  timestamp: number
}

// 性能监控类
class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetrics> = new Map()
  private requestTimes: Map<string, number[]> = new Map()
  private errorCounts: Map<string, number> = new Map()
  
  // 记录请求开始时间
  startRequest(path: string): void {
    const key = this.getKey(path)
    const now = Date.now()
    
    // 初始化请求时间数组
    if (!this.requestTimes.has(key)) {
      this.requestTimes.set(key, [])
    }
    
    // 记录开始时间
    this.requestTimes.get(key)!.push(now)
  }
  
  // 记录请求结束时间
  endRequest(path: string, isError: boolean = false): void {
    const key = this.getKey(path)
    const now = Date.now()
    
    // 获取请求时间数组
    const times = this.requestTimes.get(key)
    if (!times || times.length === 0) {
      return
    }
    
    // 获取开始时间
    const startTime = times.shift()!
    const responseTime = now - startTime
    
    // 更新指标
    this.updateMetrics(key, responseTime, isError)
  }
  
  // 获取性能指标
  getMetrics(path?: string): PerformanceMetrics | Map<string, PerformanceMetrics> {
    if (path) {
      const key = this.getKey(path)
      return this.metrics.get(key) || this.getDefaultMetrics()
    }
    
    return this.metrics
  }
  
  // 重置性能指标
  resetMetrics(path?: string): void {
    if (path) {
      const key = this.getKey(path)
      this.metrics.delete(key)
      this.requestTimes.delete(key)
      this.errorCounts.delete(key)
    } else {
      this.metrics.clear()
      this.requestTimes.clear()
      this.errorCounts.clear()
    }
  }
  
  // 获取性能报告
  getReport(): string {
    let report = '=== 性能报告 ===\n\n'
    
    for (const [path, metrics] of this.metrics) {
      report += `路径: ${path}\n`
      report += `  请求数: ${metrics.requestCount}\n`
      report += `  响应时间: 最小=${metrics.responseTime.min}ms, 最大=${metrics.responseTime.max}ms, 平均=${metrics.responseTime.avg}ms\n`
      report += `  错误率: ${(metrics.errorRate * 100).toFixed(2)}%\n`
      report += `  时间戳: ${new Date(metrics.timestamp).toISOString()}\n\n`
    }
    
    return report
  }
  
  // 获取键名
  private getKey(path: string): string {
    return path
  }
  
  // 获取默认指标
  private getDefaultMetrics(): PerformanceMetrics {
    return {
      requestCount: 0,
      responseTime: {
        min: 0,
        max: 0,
        avg: 0
      },
      errorRate: 0,
      timestamp: Date.now()
    }
  }
  
  // 更新指标
  private updateMetrics(key: string, responseTime: number, isError: boolean): void {
    // 获取或创建指标
    let metrics = this.metrics.get(key)
    if (!metrics) {
      metrics = this.getDefaultMetrics()
      this.metrics.set(key, metrics)
    }
    
    // 更新请求数
    metrics.requestCount++
    
    // 更新响应时间
    if (metrics.responseTime.min === 0 || responseTime < metrics.responseTime.min) {
      metrics.responseTime.min = responseTime
    }
    
    if (responseTime > metrics.responseTime.max) {
      metrics.responseTime.max = responseTime
    }
    
    // 计算平均响应时间
    const totalResponseTime = metrics.responseTime.avg * (metrics.requestCount - 1) + responseTime
    metrics.responseTime.avg = totalResponseTime / metrics.requestCount
    
    // 更新错误计数
    if (isError) {
      const errorCount = this.errorCounts.get(key) || 0
      this.errorCounts.set(key, errorCount + 1)
    }
    
    // 计算错误率
    const errorCount = this.errorCounts.get(key) || 0
    metrics.errorRate = errorCount / metrics.requestCount
    
    // 更新时间戳
    metrics.timestamp = Date.now()
  }
}

// 创建全局性能监控实例
const perfMonitor = new PerformanceMonitor()

// 性能监控中间件
export function performanceMonitor() {
  return async (c: any, next: any) => {
    const path = c.req.path
    
    // 记录请求开始时间
    perfMonitor.startRequest(path)
    
    try {
      // 执行下一个中间件
      await next()
      
      // 记录请求结束时间
      perfMonitor.endRequest(path, false)
    } catch (error) {
      // 记录请求结束时间（错误）
      perfMonitor.endRequest(path, true)
      
      // 重新抛出错误
      throw error
    }
  }
}

// 性能监控工具函数
export const perfUtil = {
  // 记录请求开始时间
  startRequest: (path: string): void => {
    perfMonitor.startRequest(path)
  },
  
  // 记录请求结束时间
  endRequest: (path: string, isError: boolean = false): void => {
    perfMonitor.endRequest(path, isError)
  },
  
  // 获取性能指标
  getMetrics: (path?: string): PerformanceMetrics | Map<string, PerformanceMetrics> => {
    return perfMonitor.getMetrics(path)
  },
  
  // 重置性能指标
  resetMetrics: (path?: string): void => {
    perfMonitor.resetMetrics(path)
  },
  
  // 获取性能报告
  getReport: (): string => {
    return perfMonitor.getReport()
  }
}

// 性能分析装饰器
export function profile(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value
  
  descriptor.value = async function (...args: any[]) {
    const start = Date.now()
    
    try {
      // 执行原方法
      const result = await originalMethod.apply(this, args)
      
      const end = Date.now()
      const duration = end - start
      
      // 记录性能数据
      console.log(`[性能分析] ${target.constructor.name}.${propertyKey} 执行时间: ${duration}ms`)
      
      return result
    } catch (error) {
      const end = Date.now()
      const duration = end - start
      
      // 记录性能数据
      console.log(`[性能分析] ${target.constructor.name}.${propertyKey} 执行时间: ${duration}ms (错误)`)
      
      // 重新抛出错误
      throw error
    }
  }
  
  return descriptor
}

// 响应时间监控装饰器
export function monitorResponseTime(threshold: number = 1000) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = async function (...args: any[]) {
      const start = Date.now()
      
      try {
        // 执行原方法
        const result = await originalMethod.apply(this, args)
        
        const end = Date.now()
        const duration = end - start
        
        // 如果响应时间超过阈值，记录警告
        if (duration > threshold) {
          console.warn(`[响应时间警告] ${target.constructor.name}.${propertyKey} 响应时间: ${duration}ms (超过阈值: ${threshold}ms)`)
        }
        
        return result
      } catch (error) {
        const end = Date.now()
        const duration = end - start
        
        // 记录错误
        console.error(`[响应时间错误] ${target.constructor.name}.${propertyKey} 响应时间: ${duration}ms`)
        
        // 重新抛出错误
        throw error
      }
    }
    
    return descriptor
  }
}