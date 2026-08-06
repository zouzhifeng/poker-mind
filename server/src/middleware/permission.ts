import { Response, NextFunction } from 'express'
import { AuthRequest } from './auth'
import { prisma } from '../lib/prisma'

export interface PermissionRequest extends AuthRequest {
  permissions?: string[]
}

/**
 * 加载当前用户的权限列表（动态读取角色配置，角色变更后立即生效）
 */
export async function loadUserPermissions(req: PermissionRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: '请先登录' })
    return
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { roleRecord: true },
    })
    if (!user || user.status !== 'active') {
      res.status(401).json({ error: '账号不可用' })
      return
    }
    req.permissions = user.roleRecord?.permissions || []
    next()
  } catch {
    res.status(500).json({ error: '服务器内部错误' })
  }
}

/**
 * 校验用户拥有后台管理访问权限（拥有任意 admin: 前缀权限点）
 */
export function requireAdmin(req: PermissionRequest, res: Response, next: NextFunction): void {
  const hasAdminAccess = (req.permissions || []).some((permission) => permission.startsWith('admin:'))
  if (!hasAdminAccess) {
    res.status(403).json({ error: '无后台管理权限' })
    return
  }
  next()
}

/**
 * 校验用户拥有指定权限点（菜单/按钮级控制）
 */
export function requirePermission(code: string) {
  return (req: PermissionRequest, res: Response, next: NextFunction): void => {
    if (!(req.permissions || []).includes(code)) {
      res.status(403).json({ error: '无操作权限' })
      return
    }
    next()
  }
}
