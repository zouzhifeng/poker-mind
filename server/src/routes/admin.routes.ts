import { Router } from 'express'
import * as adminController from '../controllers/admin.controller'
import { authenticateAdmin, loadAdminPermissions, requireAdminPermission } from '../middleware/adminAuth'

const router = Router()

router.use(authenticateAdmin)
router.use(loadAdminPermissions)

// 前台账号管理
router.get('/users', requireAdminPermission('admin:menu:user'), adminController.listUsers)
router.post('/users', requireAdminPermission('admin:user:create'), adminController.createUser)
router.put('/users/:id', requireAdminPermission('admin:user:update'), adminController.updateUser)
router.post('/users/:id/reset-password', requireAdminPermission('admin:user:reset-pwd'), adminController.resetPassword)

// 后台账号管理
router.get('/admin-user-role-options', requireAdminPermission('admin:menu:admin-user'), adminController.listAdminRoleOptions)
router.get('/admin-users', requireAdminPermission('admin:menu:admin-user'), adminController.listAdminUsers)
router.post('/admin-users', requireAdminPermission('admin:admin-user:create'), adminController.createAdminUser)
router.put('/admin-users/:id', requireAdminPermission('admin:admin-user:update'), adminController.updateAdminUser)
router.post('/admin-users/:id/reset-password', requireAdminPermission('admin:admin-user:reset-pwd'), adminController.resetAdminPassword)

// 后台角色管理
router.get('/admin-roles', requireAdminPermission('admin:menu:admin-role'), adminController.listAdminRoles)
router.post('/admin-roles', requireAdminPermission('admin:admin-role:create'), adminController.createAdminRole)
router.put('/admin-roles/:code', requireAdminPermission('admin:admin-role:update'), adminController.updateAdminRole)
router.delete('/admin-roles/:code', requireAdminPermission('admin:admin-role:delete'), adminController.deleteAdminRole)

// 前台角色管理
router.get('/roles', requireAdminPermission('admin:menu:role'), adminController.listRoles)
router.post('/roles', requireAdminPermission('admin:role:create'), adminController.createRole)
router.put('/roles/:code', requireAdminPermission('admin:role:update'), adminController.updateRole)
router.delete('/roles/:code', requireAdminPermission('admin:role:delete'), adminController.deleteRole)

// AI 分析日志
router.get('/ai-analysis-logs', requireAdminPermission('admin:ai-logs:view'), adminController.listAiAnalysisLogs)

export default router
