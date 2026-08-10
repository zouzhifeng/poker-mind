import { Response, NextFunction } from 'express'
import * as adminService from '../services/admin.service'
import {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
  createRoleSchema,
  updateRoleSchema,
  createAdminUserSchema,
  updateAdminUserSchema,
  createAdminRoleSchema,
  updateAdminRoleSchema,
} from '../validators/share.validator'
import { USER_ROLE_PERMISSION_GROUPS, ADMIN_PERMISSION_GROUPS } from '../constants/permissions'
import { AuthRequest } from '../middleware/auth'

export async function listUsers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1
    const pageSize = parseInt(req.query.pageSize as string) || 20
    const result = await adminService.listUsers(page, pageSize)
    res.json(result)
  } catch (err) { next(err) }
}

export async function createUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createUserSchema.parse(req.body)
    const result = await adminService.createUser(body)
    res.status(201).json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function updateUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = updateUserSchema.parse(req.body)
    const result = await adminService.updateUser(req.params.id, body)
    res.json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function resetPassword(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = resetPasswordSchema.parse(req.body)
    await adminService.resetPassword(req.params.id, body.password)
    res.status(200).json({ message: '密码重置成功' })
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function listRoles(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const roles = await adminService.listRoles()
    res.json({ roles, permissionGroups: USER_ROLE_PERMISSION_GROUPS })
  } catch (err) { next(err) }
}

export async function listAdminRoles(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const roles = await adminService.listAdminRoles()
    res.json({ roles, permissionGroups: ADMIN_PERMISSION_GROUPS })
  } catch (err) { next(err) }
}

export async function createAdminRole(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createAdminRoleSchema.parse(req.body)
    const role = await adminService.createAdminRole(body)
    res.status(201).json(role)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function updateAdminRole(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = updateAdminRoleSchema.parse(req.body)
    const role = await adminService.updateAdminRole(req.params.code, body)
    res.json(role)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function deleteAdminRole(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await adminService.deleteAdminRole(req.params.code)
    res.status(204).send()
  } catch (err) { next(err) }
}

export async function listAdminUsers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1
    const pageSize = parseInt(req.query.pageSize as string) || 20
    const result = await adminService.listAdminUsers(page, pageSize)
    res.json(result)
  } catch (err) { next(err) }
}

export async function listAdminRoleOptions(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const roles = await adminService.listAdminRoleOptions()
    res.json({ roles })
  } catch (err) { next(err) }
}

export async function createAdminUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createAdminUserSchema.parse(req.body)
    const result = await adminService.createAdminUser(body)
    res.status(201).json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function updateAdminUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = updateAdminUserSchema.parse(req.body)
    const result = await adminService.updateAdminUser(req.params.id, body)
    res.json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function resetAdminPassword(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = resetPasswordSchema.parse(req.body)
    await adminService.resetAdminPassword(req.params.id, body.password)
    res.status(200).json({ message: '密码重置成功' })
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function createRole(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createRoleSchema.parse(req.body)
    const role = await adminService.createRole(body)
    res.status(201).json(role)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function updateRole(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = updateRoleSchema.parse(req.body)
    const role = await adminService.updateRole(req.params.code, body)
    res.json(role)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function deleteRole(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await adminService.deleteRole(req.params.code)
    res.status(204).send()
  } catch (err) { next(err) }
}

export async function listAiAnalysisLogs(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1
    const pageSize = parseInt(req.query.pageSize as string) || 20
    const status = req.query.status as string | undefined
    const username = req.query.username as string | undefined
    const result = await adminService.listAiAnalysisLogs({ page, pageSize, status, username })
    res.json(result)
  } catch (err) { next(err) }
}
