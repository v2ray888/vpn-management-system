// 日志工具

// 日志级别枚举
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4
}

// 日志级别名称
const LOG_LEVEL_NAMES: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.ERROR]: 'ERROR',
  [LogLevel.FATAL]: 'FATAL'
}

// 日志级别颜色
const LOG_LEVEL_COLORS: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: '\x1b[36m', // 青色
  [LogLevel.INFO]: '\x1b[32m',  // 绿色
  [LogLevel.WARN]: '\x1b[33m',  // 黄色
  [LogLevel.ERROR]: '\x1b[31m', // 红色
  [LogLevel.FATAL]: '\x1b[35m'  // 紫色
}

// 重置颜色
const RESET_COLOR = '\x1b[0m'

// 日志条目接口
export interface LogEntry {
  timestamp: string
  level: LogLevel
  levelName: string
  message: string
  context?: Record<string, any>
  traceId?: string
  userId?: string
  ip?: string
  userAgent?: string
  path?: string
  method?: string
  statusCode?: number
  responseTime?: number
}

// 日志记录器类
class Logger {
  private level: LogLevel
  private enableConsole: boolean
  private enableFile: boolean
  private enableDatabase: boolean
  private logEntries: LogEntry[] = []
  
  constructor(
    level: LogLevel = LogLevel.INFO,
    enableConsole: boolean = true,
    enableFile: boolean = false,
    enableDatabase: boolean = false
  ) {
    this.level = level
    this.enableConsole = enableConsole
    this.enableFile = enableFile
    this.enableDatabase = enableDatabase
  }
  
  // 记录调试日志
  debug(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.DEBUG, message, context)
  }
  
  // 记录信息日志
  info(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, context)
  }
  
  // 记录警告日志
  warn(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, context)
  }
  
  // 记录错误日志
  error(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.ERROR, message, context)
  }
  
  // 记录致命错误日志
  fatal(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.FATAL, message, context)
  }
  
  // 记录日志
  private log(level: LogLevel, message: string, context?: Record<string, any>): void {
    // 如果日志级别低于当前设置级别，则不记录
    if (level < this.level) {
      return
    }
    
    // 创建日志条目
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      levelName: LOG_LEVEL_NAMES[level],
      message,
      context
    }
    
    // 添加到内存日志列表
    this.logEntries.push(logEntry)
    
    // 限制内存日志数量
    if (this.logEntries.length > 1000) {
      this.logEntries = this.logEntries.slice(-1000)
    }
    
    // 输出到控制台
    if (this.enableConsole) {
      this.logToConsole(logEntry)
    }
    
    // 输出到文件
    if (this.enableFile) {
      this.logToFile(logEntry)
    }
    
    // 输出到数据库
    if (this.enableDatabase) {
      this.logToDatabase(logEntry)
    }
  }
  
  // 输出到控制台
  private logToConsole(logEntry: LogEntry): void {
    const { timestamp, level, levelName, message, context } = logEntry
    const color = LOG_LEVEL_COLORS[level]
    
    let logMessage = `${color}[${timestamp}] [${levelName}]${RESET_COLOR} ${message}`
    
    if (context) {
      logMessage += ` ${JSON.stringify(context)}`
    }
    
    console.log(logMessage)
  }
  
  // 输出到文件
  private logToFile(logEntry: LogEntry): void {
    // 这里应该实现将日志写入文件的逻辑
    // 在实际应用中，可以使用文件系统库如fs-extra
    // 为了示例，我们只打印一条消息
    console.log(`[File Logger] ${logEntry.timestamp} [${logEntry.levelName}] ${logEntry.message}`)
  }
  
  // 输出到数据库
  private async logToDatabase(logEntry: LogEntry): Promise<void> {
    // 这里应该实现将日志写入数据库的逻辑
    // 在实际应用中，可以使用数据库连接池
    // 为了示例，我们只打印一条消息
    console.log(`[Database Logger] ${logEntry.timestamp} [${logEntry.levelName}] ${logEntry.message}`)
  }
  
  // 获取所有日志
  getLogs(): LogEntry[] {
    return [...this.logEntries]
  }
  
  // 根据级别获取日志
  getLogsByLevel(level: LogLevel): LogEntry[] {
    return this.logEntries.filter(entry => entry.level === level)
  }
  
  // 清空日志
  clearLogs(): void {
    this.logEntries = []
  }
  
  // 设置日志级别
  setLevel(level: LogLevel): void {
    this.level = level
  }
  
  // 启用/禁用控制台输出
  setConsoleOutput(enable: boolean): void {
    this.enableConsole = enable
  }
  
  // 启用/禁用文件输出
  setFileOutput(enable: boolean): void {
    this.enableFile = enable
  }
  
  // 启用/禁用数据库输出
  setDatabaseOutput(enable: boolean): void {
    this.enableDatabase = enable
  }
}

// 创建全局日志记录器实例
const logger = new Logger(
  LogLevel.INFO, // 默认日志级别
  true,         // 启用控制台输出
  false,        // 禁用文件输出
  false         // 禁用数据库输出
)

// HTTP请求日志中间件
export function httpLoggerMiddleware() {
  return async (c: any, next: any) => {
    const startTime = Date.now()
    
    // 获取请求信息
    const method = c.req.method
    const path = c.req.path
    const ip = c.req.header('CF-Connecting-IP') || 
               c.req.header('X-Forwarded-For') || 
               c.req.header('X-Real-IP') || 
               c.req.header('Remote-Addr') || 
               'unknown'
    const userAgent = c.req.header('User-Agent') || 'unknown'
    const traceId = c.req.header('X-Trace-ID') || generateTraceId()
    
    // 将traceId添加到响应头
    c.res.headers.set('X-Trace-ID', traceId)
    
    try {
      // 执行下一个中间件
      await next()
      
      // 计算响应时间
      const responseTime = Date.now() - startTime
      const statusCode = c.res.status
      
      // 记录请求日志
      logger.info(`${method} ${path}`, {
        ip,
        userAgent,
        traceId,
        statusCode,
        responseTime
      })
    } catch (error) {
      // 计算响应时间
      const responseTime = Date.now() - startTime
      const statusCode = c.res.status || 500
      
      // 记录错误日志
      logger.error(`${method} ${path}`, {
        ip,
        userAgent,
        traceId,
        statusCode,
        responseTime,
        error: (error as Error).message
      })
      
      // 重新抛出错误
      throw error
    }
  }
}

// 错误日志中间件
export function errorLoggerMiddleware() {
  return async (c: any, next: any) => {
    try {
      await next()
    } catch (error) {
      // 获取请求信息
      const method = c.req.method
      const path = c.req.path
      const ip = c.req.header('CF-Connecting-IP') || 
                 c.req.header('X-Forwarded-For') || 
                 c.req.header('X-Real-IP') || 
                 c.req.header('Remote-Addr') || 
                 'unknown'
      const userAgent = c.req.header('User-Agent') || 'unknown'
      const traceId = c.req.header('X-Trace-ID') || generateTraceId()
      
      // 记录错误日志
      logger.error('Unhandled error', {
        error: (error as Error).message,
        stack: (error as Error).stack,
        method,
        path,
        ip,
        userAgent,
        traceId
      })
      
      // 重新抛出错误
      throw error
    }
  }
}

// 生成追踪ID
function generateTraceId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

// 日志工具函数
export const logUtil = {
  // 记录调试日志
  debug: (message: string, context?: Record<string, any>): void => {
    logger.debug(message, context)
  },
  
  // 记录信息日志
  info: (message: string, context?: Record<string, any>): void => {
    logger.info(message, context)
  },
  
  // 记录警告日志
  warn: (message: string, context?: Record<string, any>): void => {
    logger.warn(message, context)
  },
  
  // 记录错误日志
  error: (message: string, context?: Record<string, any>): void => {
    logger.error(message, context)
  },
  
  // 记录致命错误日志
  fatal: (message: string, context?: Record<string, any>): void => {
    logger.fatal(message, context)
  },
  
  // 获取所有日志
  getLogs: (): LogEntry[] => {
    return logger.getLogs()
  },
  
  // 根据级别获取日志
  getLogsByLevel: (level: LogLevel): LogEntry[] => {
    return logger.getLogsByLevel(level)
  },
  
  // 清空日志
  clearLogs: (): void => {
    logger.clearLogs()
  },
  
  // 设置日志级别
  setLevel: (level: LogLevel): void => {
    logger.setLevel(level)
  },
  
  // 启用/禁用控制台输出
  setConsoleOutput: (enable: boolean): void => {
    logger.setConsoleOutput(enable)
  },
  
  // 启用/禁用文件输出
  setFileOutput: (enable: boolean): void => {
    logger.setFileOutput(enable)
  },
  
  // 启用/禁用数据库输出
  setDatabaseOutput: (enable: boolean): void => {
    logger.setDatabaseOutput(enable)
  }
}

// 性能监控日志装饰器
export function logPerformance(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value
  
  descriptor.value = async function (...args: any[]) {
    const start = Date.now()
    
    try {
      // 执行原方法
      const result = await originalMethod.apply(this, args)
      
      const end = Date.now()
      const duration = end - start
      
      // 记录性能日志
      logger.info(`Performance: ${target.constructor.name}.${propertyKey}`, {
        duration,
        args: args.length > 0 ? args : undefined
      })
      
      return result
    } catch (error) {
      const end = Date.now()
      const duration = end - start
      
      // 记录错误日志
      logger.error(`Performance: ${target.constructor.name}.${propertyKey}`, {
        duration,
        args: args.length > 0 ? args : undefined,
        error: (error as Error).message
      })
      
      // 重新抛出错误
      throw error
    }
  }
  
  return descriptor
}