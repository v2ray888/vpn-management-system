import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth'
import { ServerModel } from '../models/server'

const server = new Hono()

// 获取所有激活的服务器节点
server.get('/', optionalAuthMiddleware, async (c) => {
  const result = await ServerModel.getActiveServers(c.env.DB)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取服务器节点列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取服务器节点列表成功',
    data: result.servers
  })
})

// 获取服务器节点详情
server.get('/:id', optionalAuthMiddleware, async (c) => {
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的服务器节点ID' }, 400)
  }
  
  const result = await ServerModel.findById(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取服务器节点详情失败', error: result.error }, 500)
  }
  
  if (!result.server) {
    return c.json({ success: false, message: '服务器节点不存在' }, 404)
  }
  
  return c.json({
    success: true,
    message: '获取服务器节点详情成功',
    data: result.server
  })
})

// 根据协议获取服务器节点
server.get('/protocol/:protocol', optionalAuthMiddleware, async (c) => {
  const protocol = c.req.param('protocol')
  
  const result = await ServerModel.getByProtocol(c.env.DB, protocol)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取服务器节点列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取服务器节点列表成功',
    data: result.servers
  })
})

// 根据国家获取服务器节点
server.get('/country/:country', optionalAuthMiddleware, async (c) => {
  const country = c.req.param('country')
  
  const result = await ServerModel.getByCountry(c.env.DB, country)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取服务器节点列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取服务器节点列表成功',
    data: result.servers
  })
})

// 管理员路由 - 需要管理员权限
const adminServer = new Hono()

// 所有管理员路由都需要管理员认证
adminServer.use('*', authMiddleware)

// 创建服务器节点请求验证
const createServerSchema = z.object({
  name: z.string().min(1, '节点名称不能为空'),
  host: z.string().min(1, '主机地址不能为空'),
  port: z.number().positive('端口号必须为正数'),
  protocol: z.enum(['ss', 'v2ray', 'trojan', 'hysteria']),
  method: z.string().optional(),
  password: z.string().optional(),
  uuid: z.string().optional(),
  path: z.string().optional(),
  country: z.string().optional(),
  city: z.string().optional(),
  loadBalance: z.number().min(0).optional()
})

// 创建服务器节点
adminServer.post('/', zValidator('json', createServerSchema), async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const { name, host, port, protocol, method, password, uuid, path, country, city, loadBalance } = c.req.valid('json')
  
  const serverData = {
    name,
    host,
    port,
    protocol,
    method,
    password,
    uuid,
    path,
    country,
    city,
    load_balance: loadBalance || 0,
    is_active: 1
  }
  
  const result = await ServerModel.create(c.env.DB, serverData)
  
  if (!result.success) {
    return c.json({ success: false, message: '创建服务器节点失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '创建服务器节点成功',
    data: {
      id: result.id
    }
  })
})

// 更新服务器节点请求验证
const updateServerSchema = z.object({
  name: z.string().min(1, '节点名称不能为空').optional(),
  host: z.string().min(1, '主机地址不能为空').optional(),
  port: z.number().positive('端口号必须为正数').optional(),
  protocol: z.enum(['ss', 'v2ray', 'trojan', 'hysteria']).optional(),
  method: z.string().optional(),
  password: z.string().optional(),
  uuid: z.string().optional(),
  path: z.string().optional(),
  country: z.string().optional(),
  city: z.string().optional(),
  loadBalance: z.number().min(0).optional(),
  isActive: z.number().min(0).max(1).optional()
})

// 更新服务器节点
adminServer.put('/:id', zValidator('json', updateServerSchema), async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的服务器节点ID' }, 400)
  }
  
  const { name, host, port, protocol, method, password, uuid, path, country, city, loadBalance, isActive } = c.req.valid('json')
  
  const serverData: any = {}
  if (name !== undefined) serverData.name = name
  if (host !== undefined) serverData.host = host
  if (port !== undefined) serverData.port = port
  if (protocol !== undefined) serverData.protocol = protocol
  if (method !== undefined) serverData.method = method
  if (password !== undefined) serverData.password = password
  if (uuid !== undefined) serverData.uuid = uuid
  if (path !== undefined) serverData.path = path
  if (country !== undefined) serverData.country = country
  if (city !== undefined) serverData.city = city
  if (loadBalance !== undefined) serverData.load_balance = loadBalance
  if (isActive !== undefined) serverData.is_active = isActive
  
  const result = await ServerModel.update(c.env.DB, id, serverData)
  
  if (!result.success) {
    return c.json({ success: false, message: '更新服务器节点失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '更新服务器节点成功'
  })
})

// 删除服务器节点
adminServer.delete('/:id', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的服务器节点ID' }, 400)
  }
  
  const result = await ServerModel.delete(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '删除服务器节点失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '删除服务器节点成功'
  })
})

// 获取所有服务器节点（包括未激活的）
adminServer.get('/all', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const result = await ServerModel.getAll(c.env.DB)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取服务器节点列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取服务器节点列表成功',
    data: result.servers
  })
})

// 获取服务器节点列表（分页）
adminServer.get('/list', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const page = parseInt(c.req.query('page') || '1', 10)
  const limit = parseInt(c.req.query('limit') || '10', 10)
  
  const result = await ServerModel.getList(c.env.DB, page, limit)
  
  if (!result.success) {
    return c.json({ success: false, message: '获取服务器节点列表失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '获取服务器节点列表成功',
    data: {
      list: result.data,
      total: result.total,
      page,
      limit
    }
  })
})

// 更新服务器节点负载权重
adminServer.put('/:id/load-balance', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的服务器节点ID' }, 400)
  }
  
  const { loadBalance } = await c.req.json()
  
  if (typeof loadBalance !== 'number' || loadBalance < 0) {
    return c.json({ success: false, message: '负载权重必须为非负数' }, 400)
  }
  
  const result = await ServerModel.updateLoadBalance(c.env.DB, id, loadBalance)
  
  if (!result.success) {
    return c.json({ success: false, message: '更新负载权重失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '更新负载权重成功'
  })
})

// 切换服务器节点状态
adminServer.put('/:id/toggle', async (c) => {
  // 检查用户是否为管理员
  if (c.user?.role !== 'admin') {
    return c.json({ success: false, message: '需要管理员权限' }, 403)
  }
  
  const id = parseInt(c.req.param('id'), 10)
  
  if (isNaN(id)) {
    return c.json({ success: false, message: '无效的服务器节点ID' }, 400)
  }
  
  const result = await ServerModel.toggleStatus(c.env.DB, id)
  
  if (!result.success) {
    return c.json({ success: false, message: '切换服务器节点状态失败', error: result.error }, 500)
  }
  
  return c.json({
    success: true,
    message: '切换服务器节点状态成功',
    data: {
      isActive: result.is_active
    }
  })
})

export { server, adminServer }