import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config'

export interface AuthPayload {
  userId: string
  username: string
  role: string
}

export interface AuthRequest extends Request {
  user?: AuthPayload
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: '请先登录' })
    return
  }

  const token = header.split(' ')[1]

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthPayload
    req.user = decoded
    next()
  } catch {
    res.status(401).json({ error: '登录已过期，请重新登录' })
  }
}
