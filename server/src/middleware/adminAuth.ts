import { Response, NextFunction, Request } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config'
import { prisma } from '../lib/prisma'

export interface AdminPayload {
  adminId: string
  username: string
}

export interface AdminRequest extends Request {
  admin?: AdminPayload
  permissions?: string[]
}

/**
 * 后台管理员 JWT 验证（独立于前台 token）
 */
export function authenticateAdmin(req: AdminRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: '请先登录' })
    return
  }
  const token = header.split(' ')[1]
  try {
    const decoded = jwt.verify(token, config.adminJwtSecret) as AdminPayload
    if (typeof decoded.adminId !== 'string' || !decoded.adminId) {
      throw new Error('invalid admin token')
    }
    req.admin = decoded
    next()
  } catch {
    res.status(401).json({ error: '登录已过期，请重新登录' })
  }
}

/**
 * 加载后台管理员的权限列表（动态读取，权限变更后立即生效）
 */
export async function loadAdminPermissions(req: AdminRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.admin) {
    res.status(401).json({ error: '请先登录' })
    return
  }
  try {
    const admin = await prisma.adminUser.findUnique({
      where: { id: req.admin.adminId },
      include: { role: true },
    })
    if (!admin || admin.status !== 'active') {
      res.status(401).json({ error: '账号不可用' })
      return
    }
    req.permissions = admin.role.permissions || []
    next()
  } catch {
    res.status(500).json({ error: '服务器内部错误' })
  }
}

/**
 * 校验后台管理员拥有指定权限点
 */
export function requireAdminPermission(code: string) {
  return (req: AdminRequest, res: Response, next: NextFunction): void => {
    if (!(req.permissions || []).includes(code)) {
      res.status(403).json({ error: '无操作权限' })
      return
    }
    next()
  }
}
