import { Context, Next } from 'hono'

// 设备类型枚举
export enum DeviceType {
  DESKTOP = 'desktop',
  MOBILE = 'mobile',
  TABLET = 'tablet'
}

// 设备信息接口
export interface DeviceInfo {
  type: DeviceType
  userAgent: string
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
}

// 扩展Context类型以包含设备信息
declare module 'hono' {
  interface Context {
    device?: DeviceInfo
  }
}

// 响应式中间件
export async function responsiveMiddleware(c: Context, next: Next) {
  const userAgent = c.req.header('User-Agent') || ''
  
  // 检测设备类型
  const deviceInfo = detectDevice(userAgent)
  
  // 将设备信息添加到上下文中
  c.device = deviceInfo
  
  await next()
}

// 检测设备类型
function detectDevice(userAgent: string): DeviceInfo {
  // 移动设备关键词
  const mobileKeywords = [
    'Mobile', 'Android', 'iPhone', 'iPod', 'BlackBerry', 'Windows Phone',
    'webOS', 'Opera Mini', 'IEMobile', 'Mobile Safari'
  ]
  
  // 平板设备关键词
  const tabletKeywords = [
    'iPad', 'Tablet', 'Kindle', 'PlayBook', 'Nexus 7', 'Nexus 9',
    'Nexus 10', 'SM-T', 'SGP', 'GT-P'
  ]
  
  // 检查是否为移动设备
  const isMobile = mobileKeywords.some(keyword => userAgent.includes(keyword))
  
  // 检查是否为平板设备
  const isTablet = tabletKeywords.some(keyword => userAgent.includes(keyword))
  
  // 确定设备类型
  let deviceType = DeviceType.DESKTOP
  if (isMobile && !isTablet) {
    deviceType = DeviceType.MOBILE
  } else if (isTablet) {
    deviceType = DeviceType.TABLET
  }
  
  return {
    type: deviceType,
    userAgent,
    isMobile: deviceType === DeviceType.MOBILE,
    isTablet: deviceType === DeviceType.TABLET,
    isDesktop: deviceType === DeviceType.DESKTOP
  }
}

// 移动端限制中间件
export async function mobileOnlyMiddleware(c: Context, next: Next) {
  if (!c.device || !c.device.isMobile) {
    return c.json({ success: false, message: '此功能仅支持移动设备访问' }, 403)
  }
  
  await next()
}

// 桌面端限制中间件
export async function desktopOnlyMiddleware(c: Context, next: Next) {
  if (!c.device || !c.device.isDesktop) {
    return c.json({ success: false, message: '此功能仅支持桌面设备访问' }, 403)
  }
  
  await next()
}

// API版本控制中间件
export function apiVersionMiddleware(versions: string[]) {
  return async (c: Context, next: Next) => {
    const acceptHeader = c.req.header('Accept') || ''
    const versionRegex = /application\/vnd\.vpn\.v(\d+)\+json/
    const match = acceptHeader.match(versionRegex)
    
    if (!match) {
      return c.json({ success: false, message: '缺少API版本信息' }, 400)
    }
    
    const version = match[1]
    
    if (!versions.includes(version)) {
      return c.json({ success: false, message: `不支持的API版本: ${version}` }, 400)
    }
    
    // 将版本信息添加到上下文中
    c.set('apiVersion', version)
    
    await next()
  }
}

// 响应格式化中间件
export async function responseFormatMiddleware(c: Context, next: Next) {
  await next()
  
  // 如果响应已经是JSON格式，则不进行处理
  if (c.res.headers.get('Content-Type')?.includes('application/json')) {
    return
  }
  
  // 获取设备类型
  const deviceType = c.device?.type || DeviceType.DESKTOP
  
  // 根据设备类型调整响应格式
  if (deviceType === DeviceType.MOBILE) {
    // 移动端响应处理
    const originalResponse = c.res
    
    // 这里可以根据需要对移动端响应进行特殊处理
    // 例如：压缩数据、简化结构等
    
    // 示例：为移动端添加额外的响应头
    c.res.headers.set('X-Device-Type', 'mobile')
    c.res.headers.set('X-Content-Optimized', 'true')
  } else if (deviceType === DeviceType.TABLET) {
    // 平板端响应处理
    c.res.headers.set('X-Device-Type', 'tablet')
  } else {
    // 桌面端响应处理
    c.res.headers.set('X-Device-Type', 'desktop')
  }
}

// 移动端优化中间件
export async function mobileOptimizationMiddleware(c: Context, next: Next) {
  // 如果不是移动设备，则直接执行下一个中间件
  if (!c.device || !c.device.isMobile) {
    await next()
    return
  }
  
  // 为移动设备设置响应头
  c.res.headers.set('Cache-Control', 'max-age=300') // 移动端缓存5分钟
  c.res.headers.set('X-Content-Optimized', 'mobile')
  
  await next()
  
  // 移动端响应后处理
  if (c.res.headers.get('Content-Type')?.includes('application/json')) {
    // 如果是JSON响应，可以尝试压缩数据
    // 这里可以根据实际需求实现
  }
}

// 桌面端优化中间件
export async function desktopOptimizationMiddleware(c: Context, next: Next) {
  // 如果不是桌面设备，则直接执行下一个中间件
  if (!c.device || !c.device.isDesktop) {
    await next()
    return
  }
  
  // 为桌面设备设置响应头
  c.res.headers.set('Cache-Control', 'max-age=600') // 桌面端缓存10分钟
  c.res.headers.set('X-Content-Optimized', 'desktop')
  
  await next()
}