import bcrypt from 'bcryptjs'

// 加密密码
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10
  return bcrypt.hash(password, saltRounds)
}

// 验证密码
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

// 生成随机密码
export function generateRandomPassword(length: number = 12): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()'
  let password = ''
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password
}

// 检查密码强度
export function checkPasswordStrength(password: string): { score: number; message: string } {
  let score = 0
  let message = ''

  // 长度检查
  if (password.length < 8) {
    message = '密码长度至少为8个字符'
  } else if (password.length < 12) {
    score += 1
    message = '密码强度一般'
  } else {
    score += 2
    message = '密码长度良好'
  }

  // 复杂性检查
  if (/[a-z]/.test(password)) score += 1
  if (/[A-Z]/.test(password)) score += 1
  if (/[0-9]/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1

  // 根据分数更新消息
  if (score >= 6) {
    message = '密码强度非常高'
  } else if (score >= 4) {
    message = '密码强度较高'
  } else if (score >= 2) {
    message = '密码强度中等'
  }

  return { score, message }
}