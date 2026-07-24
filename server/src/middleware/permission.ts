import { Response, NextFunction } from 'express'
import { AuthRequest } from './auth'
import { prisma } from '../lib/prisma'
import type { PagePermission } from '../constants/permissions'

export function requirePermission(permission: PagePermission) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ error: '请先登录' })
      return
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: {
          status: true,
          roleRecord: { select: { permissions: true } },
        },
      })

      if (!user || user.status !== 'active') {
        res.status(403).json({ error: '账号不可用' })
        return
      }
      if (!user.roleRecord.permissions.includes(permission)) {
        res.status(403).json({ error: '当前角色无权访问此功能' })
        return
      }
      next()
    } catch (error) {
      next(error)
    }
  }
}
