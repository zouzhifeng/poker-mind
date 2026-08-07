import { Router } from 'express'
import * as shareController from '../controllers/share.controller'
import { authenticate } from '../middleware/auth'
import { loadUserPermissions, requirePermission } from '../middleware/permission'

const router = Router()

router.use(authenticate)
router.use(loadUserPermissions)
router.use(requirePermission('share'))

router.get('/explore', shareController.explore)
router.get('/favorites', shareController.listFavorites)
router.post('/favorite/:playerId', shareController.favorite)
router.delete('/favorite/:playerId', shareController.unfavorite)
router.post('/sync/:playerId', shareController.sync)

export default router
