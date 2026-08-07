import { Router } from 'express'
import * as tagController from '../controllers/tag.controller'
import { authenticate } from '../middleware/auth'
import { loadUserPermissions, requirePermission } from '../middleware/permission'

const router = Router()

router.use(authenticate)
router.use(loadUserPermissions)
router.use(requirePermission('players'))

router.get('/', tagController.list)
router.post('/', tagController.create)
router.put('/:id', tagController.update)
router.delete('/:id', tagController.remove)

export default router
