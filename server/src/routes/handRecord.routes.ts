import { Router } from 'express'
import * as handRecordController from '../controllers/handRecord.controller'
import { authenticate } from '../middleware/auth'
import { requirePermission } from '../middleware/permission'

const router = Router()
router.use(authenticate)
router.use(requirePermission('hand-records'))

router.get('/', handRecordController.list)
router.get('/:id', handRecordController.getById)
router.post('/', handRecordController.create)
router.put('/:id', handRecordController.update)
router.delete('/:id', handRecordController.remove)

export default router
