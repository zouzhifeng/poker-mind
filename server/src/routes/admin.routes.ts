import { Router } from 'express'
import * as adminController from '../controllers/admin.controller'
import { authenticate } from '../middleware/auth'
import { loadUserPermissions, requireAdmin, requirePermission } from '../middleware/permission'

const router = Router()

router.use(authenticate)
router.use(loadUserPermissions)
router.use(requireAdmin)

// 用户管理
router.get('/users', requirePermission('admin:menu:user'), adminController.listUsers)
router.post('/users', requirePermission('admin:user:create'), adminController.createUser)
router.put('/users/:id', requirePermission('admin:user:update'), adminController.updateUser)
router.post('/users/:id/reset-password', requirePermission('admin:user:reset-pwd'), adminController.resetPassword)

// 角色管理
router.get('/roles', requirePermission('admin:menu:role'), adminController.listRoles)
router.post('/roles', requirePermission('admin:role:create'), adminController.createRole)
router.put('/roles/:code', requirePermission('admin:role:update'), adminController.updateRole)
router.delete('/roles/:code', requirePermission('admin:role:delete'), adminController.deleteRole)

// AI 分析日志
router.get('/ai-analysis-logs', requirePermission('admin:ai-logs:view'), adminController.listAiAnalysisLogs)

export default router
