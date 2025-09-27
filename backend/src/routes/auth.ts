import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { signJWT, verifyJWT } from '../lib/jwt'
import { hashPassword, verifyPassword, checkPasswordStrength } from '../lib/password'
import { UserModel } from '../models/user'
import { SettingModel } from '../models/setting'

const auth = new Hono()

// 注册请求验证
const registerSchema = z.object({
  email: z.string().email('邮箱格式不正确'),
  password: z.string().min(8, '密码长度至少为8个字符'),
  username: z.string().min(2, '用户名长度至少为2个字符').optional(),
  phone: z.string().optional(),
  referralCode: z.string().optional()
})

// 登录请求验证
const loginSchema = z.object({
  email: z.string().email('邮箱格式不正确'),
  password: z.string().min(1, '密码不能为空')
})

// 忘记密码请求验证
const forgotPasswordSchema = z.object({
  email: z.string().email('邮箱格式不正确')
})

// 重置密码请求验证
const resetPasswordSchema = z.object({
  token: z.string().min(1, '令牌不能为空'),
  password: z.string().min(8, '密码长度至少为8个字符')
})

// 用户注册
auth.post('/register', zValidator('json', registerSchema), async (c) => {
  const { email, password, username, phone, referralCode } = c.req.valid('json')
  
  // 检查邮箱是否已存在
  const existingUser = await UserModel.findByEmail(c.env.DB, email)
  if (existingUser.success && existingUser.user) {
    return c.json({ success: false, message: '邮箱已被注册' }, 400)
  }
  
  // 检查密码强度
  const passwordStrength = checkPasswordStrength(password)
  if (passwordStrength.score < 3) {
    return c.json({ 
      success: false, 
      message: '密码强度不足', 
      data: { strength: passwordStrength.message } 
    }, 400)
  }
  
  // 加密密码
  const passwordHash = await hashPassword(password)
  
  // 处理推荐人
  let referrerId: number | undefined
  if (referralCode) {
    const referrer = await UserModel.findByReferralCode(c.env.DB, referralCode)
    if (referrer.success && referrer.user) {
      referrerId = referrer.user.id
    }
  }
  
  // 生成推广码
  let referralCodeNew: string
  let isUnique = false
  do {
    referralCodeNew = UserModel.generateReferralCode()
    const uniqueCheck = await UserModel.isReferralCodeUnique(c.env.DB, referralCodeNew)
    isUnique = uniqueCheck
  } while (!isUnique)
  
  // 获取注册奖励
  const registerBonusResult = await SettingModel.getValue(c.env.DB, 'register_bonus', '0')
  const registerBonus = parseFloat(registerBonusResult.value || '0')
  
  // 创建用户
  const userData = {
    email,
    password_hash: passwordHash,
    username,
    phone,
    referrer_id: referrerId,
    referral_code: referralCodeNew,
    balance: registerBonus,
    commission_balance: 0,
    status: 1
  }
  
  const result = await UserModel.create(c.env.DB, userData)
  if (!result.success) {
    return c.json({ success: false, message: '注册失败', error: result.error }, 500)
  }
  
  // 生成JWT令牌
  const token = await signJWT(c, {
    sub: email,
    userId: result.id,
    role: 'user'
  })
  
  return c.json({
    success: true,
    message: '注册成功',
    data: {
      token,
      user: {
        id: result.id,
        email,
        username,
        balance: registerBonus
      }
    }
  })
})

// 用户登录
auth.post('/login', zValidator('json', loginSchema), async (c) => {
  const { email, password } = c.req.valid('json')
  
  // 查找用户
  const userResult = await UserModel.findByEmail(c.env.DB, email)
  if (!userResult.success || !userResult.user) {
    return c.json({ success: false, message: '邮箱或密码错误' }, 401)
  }
  
  const user = userResult.user
  
  // 检查用户状态
  if (user.status !== 1) {
    return c.json({ success: false, message: '用户账户已被禁用' }, 403)
  }
  
  // 验证密码
  const isPasswordValid = await verifyPassword(password, user.password_hash)
  if (!isPasswordValid) {
    return c.json({ success: false, message: '邮箱或密码错误' }, 401)
  }
  
  // 生成JWT令牌
  const token = await signJWT(c, {
    sub: email,
    userId: user.id,
    role: email === 'admin@example.com' ? 'admin' : 'user'
  })
  
  return c.json({
    success: true,
    message: '登录成功',
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        balance: user.balance,
        commission_balance: user.commission_balance
      }
    }
  })
})

// 忘记密码
auth.post('/forgot-password', zValidator('json', forgotPasswordSchema), async (c) => {
  const { email } = c.req.valid('json')
  
  // 查找用户
  const userResult = await UserModel.findByEmail(c.env.DB, email)
  if (!userResult.success || !userResult.user) {
    // 为了安全起见，即使用户不存在也返回成功
    return c.json({ success: true, message: '重置密码链接已发送到您的邮箱' })
  }
  
  const user = userResult.user
  
  // 检查用户状态
  if (user.status !== 1) {
    return c.json({ success: true, message: '重置密码链接已发送到您的邮箱' })
  }
  
  // 生成重置令牌
  const resetToken = await signJWT(c, {
    sub: email,
    userId: user.id,
    type: 'password_reset'
  }, '1h') // 1小时有效期
  
  // TODO: 发送重置密码邮件
  // 这里需要集成邮件服务，将重置链接发送到用户邮箱
  
  return c.json({ success: true, message: '重置密码链接已发送到您的邮箱' })
})

// 重置密码
auth.post('/reset-password', zValidator('json', resetPasswordSchema), async (c) => {
  const { token, password } = c.req.valid('json')
  
  // 验证令牌
  const payload = await verifyJWT(c, token)
  if (!payload || payload.type !== 'password_reset') {
    return c.json({ success: false, message: '无效或已过期的重置令牌' }, 400)
  }
  
  // 检查密码强度
  const passwordStrength = checkPasswordStrength(password)
  if (passwordStrength.score < 3) {
    return c.json({ 
      success: false, 
      message: '密码强度不足', 
      data: { strength: passwordStrength.message } 
    }, 400)
  }
  
  // 加密新密码
  const passwordHash = await hashPassword(password)
  
  // 更新用户密码
  const userId = parseInt(payload.userId as string, 10)
  const updateResult = await UserModel.update(c.env.DB, userId, {
    password_hash: passwordHash
  })
  
  if (!updateResult.success) {
    return c.json({ success: false, message: '重置密码失败', error: updateResult.error }, 500)
  }
  
  return c.json({ success: true, message: '密码重置成功' })
})

export default auth