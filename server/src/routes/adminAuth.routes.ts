import { Router } from 'express'
import * as authService from '../services/auth.service'
import { loginSchema } from '../validators/auth.validator'
import { authenticateAdmin, AdminRequest } from '../middleware/adminAuth'

const router = Router()

router.post('/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body)
    const result = await authService.adminLogin(body.username, body.password)
    res.json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
})

router.get('/me', authenticateAdmin, async (req: AdminRequest, res, next) => {
  try {
    const result = await authService.getAdminMe(req.admin!.adminId)
    res.json(result)
  } catch (err) { next(err) }
})

export default router
