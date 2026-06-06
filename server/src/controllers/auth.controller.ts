import { Request, Response, NextFunction } from 'express'
import * as authService from '../services/auth.service'
import { loginSchema } from '../validators/auth.validator'
import { AuthRequest } from '../middleware/auth'

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const body = loginSchema.parse(req.body)
    const result = await authService.login(body.username, body.password)
    res.json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0].message })
    }
    next(err)
  }
}

export async function getMe(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await authService.getMe(req.user!.userId)
    res.json(result)
  } catch (err) {
    next(err)
  }
}
