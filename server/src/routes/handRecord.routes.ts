import { Router } from 'express'
import * as handRecordController from '../controllers/handRecord.controller'
import { authenticate } from '../middleware/auth'

const router = Router()
router.use(authenticate)

router.get('/', handRecordController.list)
router.get('/:id', handRecordController.getById)
router.post('/', handRecordController.create)
router.put('/:id', handRecordController.update)
router.delete('/:id', handRecordController.remove)

export default router
