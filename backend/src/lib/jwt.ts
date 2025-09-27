import { SignJWT, jwtVerify, importPKCS8, importSPKI, type JWTPayload } from 'jose'

// JWT密钥
const getJWTSecret = (c: any) => {
  const secret = c.env.JWT_SECRET || 'your-secret-key'
  return new TextEncoder().encode(secret)
}

// 生成JWT令牌
export async function signJWT(c: any, payload: JWTPayload, expiresIn: string = '7d'): Promise<string> {
  const secret = getJWTSecret(c)
  
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret)
}

// 验证JWT令牌
export async function verifyJWT(c: any, token: string): Promise<JWTPayload | null> {
  try {
    const secret = getJWTSecret(c)
    const { payload } = await jwtVerify(token, secret)
    return payload
  } catch (error) {
    console.error('JWT verification error:', error)
    return null
  }
}

// 从请求头中获取JWT令牌
export function getTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }
  
  return authHeader.substring(7)
}

// 检查令牌是否过期
export function isTokenExpired(payload: JWTPayload): boolean {
  if (!payload.exp) {
    return false
  }
  
  const now = Math.floor(Date.now() / 1000)
  return payload.exp < now
}

// 获取令牌剩余有效期（秒）
export function getTokenTimeLeft(payload: JWTPayload): number {
  if (!payload.exp) {
    return 0
  }
  
  const now = Math.floor(Date.now() / 1000)
  return Math.max(0, payload.exp - now)
}