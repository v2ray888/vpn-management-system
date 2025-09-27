// 安全工具函数

// 生成随机字符串
export function generateRandomString(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  
  return result
}

// 生成随机数字
export function generateRandomNumber(length: number = 6): string {
  let result = ''
  
  for (let i = 0; i < length; i++) {
    result += Math.floor(Math.random() * 10)
  }
  
  return result
}

// 检查密码强度
export function checkPasswordStrength(password: string): {
  score: number
  message: string
  suggestions: string[]
} {
  let score = 0
  const suggestions: string[] = []
  
  // 检查长度
  if (password.length < 8) {
    suggestions.push('密码长度至少为8个字符')
  } else if (password.length < 12) {
    score += 1
    suggestions.push('密码长度一般，建议使用12位以上密码')
  } else {
    score += 2
  }
  
  // 检查复杂度
  if (/[a-z]/.test(password)) score += 1
  else suggestions.push('密码应包含小写字母')
  
  if (/[A-Z]/.test(password)) score += 1
  else suggestions.push('密码应包含大写字母')
  
  if (/[0-9]/.test(password)) score += 1
  else suggestions.push('密码应包含数字')
  
  if (/[^A-Za-z0-9]/.test(password)) score += 1
  else suggestions.push('密码应包含特殊字符')
  
  // 检查常见密码
  const commonPasswords = [
    'password', '123456', '12345678', '123456789', '12345',
    'qwerty', 'abc123', 'password1', 'admin', 'welcome'
  ]
  
  if (commonPasswords.includes(password.toLowerCase())) {
    score = 0
    suggestions.push('密码过于常见，请使用更复杂的密码')
  }
  
  // 根据分数返回结果
  let message = ''
  if (score >= 6) {
    message = '密码强度非常高'
  } else if (score >= 4) {
    message = '密码强度较高'
  } else if (score >= 2) {
    message = '密码强度中等'
  } else {
    message = '密码强度较弱'
  }
  
  return { score, message, suggestions }
}

// 验证邮箱格式
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

// 验证手机号格式
export function isValidPhone(phone: string): boolean {
  // 简单的手机号验证，可以根据实际需求调整
  const phoneRegex = /^1[3-9]\d{9}$/
  return phoneRegex.test(phone)
}

// 验证URL格式
export function isValidUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

// 防止XSS攻击
export function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
    .replace(/'/g, '&#039;')
}

// 防止SQL注入
export function escapeSql(unsafe: string): string {
  return unsafe.replace(/[\0\x08\x09\x1a\n\r"'\\\%]/g, function (char) {
    switch (char) {
      case '\0':
        return '\\0'
      case '\x08':
        return '\\b'
      case '\x09':
        return '\\t'
      case '\x1a':
        return '\\z'
      case '\n':
        return '\\n'
      case '\r':
        return '\\r'
      case '"':
      case "'":
      case '\\':
      case '%':
        return '\\' + char
      default:
        return char
    }
  })
}

// 生成CSRF令牌
export function generateCsrfToken(): string {
  return generateRandomString(32)
}

// 验证CSRF令牌
export function validateCsrfToken(token: string, sessionToken: string): boolean {
  return token === sessionToken
}

// 速率限制器
export class RateLimiter {
  private requests: Map<string, number[]> = new Map()
  private windowSize: number // 窗口大小（秒）
  private maxRequests: number // 最大请求数
  
  constructor(windowSize: number = 60, maxRequests: number = 100) {
    this.windowSize = windowSize
    this.maxRequests = maxRequests
  }
  
  // 检查是否允许请求
  isAllowed(key: string): boolean {
    const now = Date.now()
    const windowStart = now - this.windowSize * 1000
    
    // 获取该key的请求时间列表
    let requestTimes = this.requests.get(key) || []
    
    // 过滤掉窗口外的请求
    requestTimes = requestTimes.filter(time => time > windowStart)
    
    // 检查请求数是否超过限制
    if (requestTimes.length >= this.maxRequests) {
      return false
    }
    
    // 添加当前请求时间
    requestTimes.push(now)
    this.requests.set(key, requestTimes)
    
    return true
  }
  
  // 获取剩余请求数
  getRemainingRequests(key: string): number {
    const now = Date.now()
    const windowStart = now - this.windowSize * 1000
    
    // 获取该key的请求时间列表
    let requestTimes = this.requests.get(key) || []
    
    // 过滤掉窗口外的请求
    requestTimes = requestTimes.filter(time => time > windowStart)
    
    return Math.max(0, this.maxRequests - requestTimes.length)
  }
  
  // 重置计数器
  reset(key: string): void {
    this.requests.delete(key)
  }
}

// IP白名单
export class IpWhitelist {
  private whitelist: Set<string> = new Set()
  
  constructor(ips: string[] = []) {
    this.addIps(ips)
  }
  
  // 添加IP到白名单
  addIp(ip: string): void {
    this.whitelist.add(ip)
  }
  
  // 批量添加IP到白名单
  addIps(ips: string[]): void {
    ips.forEach(ip => this.whitelist.add(ip))
  }
  
  // 从白名单移除IP
  removeIp(ip: string): void {
    this.whitelist.delete(ip)
  }
  
  // 检查IP是否在白名单中
  isAllowed(ip: string): boolean {
    return this.whitelist.has(ip)
  }
  
  // 获取所有白名单IP
  getWhitelist(): string[] {
    return Array.from(this.whitelist)
  }
  
  // 清空白名单
  clear(): void {
    this.whitelist.clear()
  }
}

// IP黑名单
export class IpBlacklist {
  private blacklist: Set<string> = new Set()
  
  constructor(ips: string[] = []) {
    this.addIps(ips)
  }
  
  // 添加IP到黑名单
  addIp(ip: string): void {
    this.blacklist.add(ip)
  }
  
  // 批量添加IP到黑名单
  addIps(ips: string[]): void {
    ips.forEach(ip => this.blacklist.add(ip))
  }
  
  // 从黑名单移除IP
  removeIp(ip: string): void {
    this.blacklist.delete(ip)
  }
  
  // 检查IP是否在黑名单中
  isBlocked(ip: string): boolean {
    return this.blacklist.has(ip)
  }
  
  // 获取所有黑名单IP
  getBlacklist(): string[] {
    return Array.from(this.blacklist)
  }
  
  // 清空黑名单
  clear(): void {
    this.blacklist.clear()
  }
}

// 安全中间件
export function securityMiddleware(options: {
  rateLimit?: {
    windowSize?: number
    maxRequests?: number
  }
  ipWhitelist?: string[]
  ipBlacklist?: string[]
} = {}) {
  const {
    rateLimit = { windowSize: 60, maxRequests: 100 },
    ipWhitelist = [],
    ipBlacklist = []
  } = options
  
  const rateLimiter = new RateLimiter(rateLimit.windowSize, rateLimit.maxRequests)
  const whitelist = new IpWhitelist(ipWhitelist)
  const blacklist = new IpBlacklist(ipBlacklist)
  
  return async (c: any, next: any) => {
    // 获取客户端IP
    const ip = c.req.header('CF-Connecting-IP') || 
               c.req.header('X-Forwarded-For') || 
               c.req.header('X-Real-IP') || 
               c.req.header('Remote-Addr') || 
               'unknown'
    
    // 检查IP黑名单
    if (blacklist.isBlocked(ip)) {
      return c.json({ success: false, message: 'Access denied' }, 403)
    }
    
    // 检查IP白名单（如果白名单不为空）
    if (whitelist.getWhitelist().length > 0 && !whitelist.isAllowed(ip)) {
      return c.json({ success: false, message: 'Access denied' }, 403)
    }
    
    // 检查速率限制
    if (!rateLimiter.isAllowed(ip)) {
      return c.json({ success: false, message: 'Too many requests' }, 429)
    }
    
    // 添加安全响应头
    c.res.headers.set('X-Content-Type-Options', 'nosniff')
    c.res.headers.set('X-Frame-Options', 'DENY')
    c.res.headers.set('X-XSS-Protection', '1; mode=block')
    c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
    c.res.headers.set('Content-Security-Policy', "default-src 'self'")
    
    await next()
  }
}

// 生成JWT密钥
export function generateJwtSecret(): string {
  return generateRandomString(64)
}

// 验证JWT密钥强度
export function validateJwtSecret(secret: string): boolean {
  // 密钥长度至少为32个字符
  if (secret.length < 32) {
    return false
  }
  
  // 密钥应包含大小写字母、数字和特殊字符
  const hasUpperCase = /[A-Z]/.test(secret)
  const hasLowerCase = /[a-z]/.test(secret)
  const hasNumbers = /[0-9]/.test(secret)
  const hasSpecialChars = /[^A-Za-z0-9]/.test(secret)
  
  return hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChars
}

// 加密敏感数据
export async function encryptData(data: string, key: string): Promise<string> {
  // 这里应该使用实际的加密算法，如AES
  // 为了示例，我们使用简单的Base64编码
  // 在实际应用中，请使用更安全的加密方法
  return btoa(data + key)
}

// 解密敏感数据
export async function decryptData(encryptedData: string, key: string): Promise<string> {
  // 这里应该使用实际的解密算法，如AES
  // 为了示例，我们使用简单的Base64解码
  // 在实际应用中，请使用更安全的解密方法
  const decoded = atob(encryptedData)
  return decoded.replace(key, '')
}