import { Router } from 'express'
import * as adminController from '../controllers/admin.controller'
import { authenticate } from '../middleware/auth'
import { requireAdmin } from '../middleware/admin'

const router = Router()

router.use(authenticate)
router.use(requireAdmin)

router.get('/users', adminController.listUsers)
router.post('/users', adminController.createUser)
router.put('/users/:id', adminController.updateUser)
router.post('/users/:id/reset-password', adminController.resetPassword)

export default router
