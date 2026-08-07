import { Router } from 'express'
import * as handRecordController from '../controllers/handRecord.controller'
import { authenticate } from '../middleware/auth'
import { loadUserPermissions, requirePermission } from '../middleware/permission'
import * as aiAnalysisController from '../controllers/aiAnalysis.controller'

const router = Router()
router.use(authenticate)
router.use(loadUserPermissions)
router.use(requirePermission('hand-records'))

router.get('/', handRecordController.list)
router.get('/:id/ai-analysis', aiAnalysisController.getCurrent)
router.post('/:id/ai-analysis', aiAnalysisController.start)
router.delete('/:id/ai-analysis', aiAnalysisController.remove)
router.get('/:id', handRecordController.getById)
router.post('/', handRecordController.create)
router.put('/:id', handRecordController.update)
router.delete('/:id', handRecordController.remove)

export default router
