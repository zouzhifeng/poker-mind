import { Router } from 'express'
import * as playerController from '../controllers/player.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.use(authenticate)

router.get('/', playerController.list)
router.get('/:id', playerController.getById)
router.post('/', playerController.create)
router.put('/:id', playerController.update)
router.delete('/:id', playerController.remove)
router.put('/:id/tags', playerController.setTags)

export default router
