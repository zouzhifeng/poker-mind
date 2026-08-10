import { z } from 'zod'
import { ADMIN_PERMISSION_CODES, USER_ROLE_PERMISSION_CODES } from '../constants/permissions'

const roleCodeSchema = z.string()
  .min(2, '角色编码至少2位')
  .max(50, '角色编码最多50位')
  .regex(/^[a-z][a-z0-9-]*$/, '角色编码只能使用小写字母、数字和连字符')

export const createUserSchema = z.object({
  username: z.string().min(1, '用户名不能为空').max(50),
  nickname: z.string().min(1, '昵称不能为空').max(50),
  password: z.string().min(6, '密码至少6位'),
  role: roleCodeSchema.optional().default('user'),
})

export const updateUserSchema = z.object({
  nickname: z.string().min(1).max(50).optional(),
  status: z.enum(['active', 'disabled']).optional(),
  role: roleCodeSchema.optional(),
})

export const resetPasswordSchema = z.object({
  password: z.string().min(6, '密码至少6位'),
})

export const createRoleSchema = z.object({
  code: roleCodeSchema,
  name: z.string().min(1, '角色名称不能为空').max(50),
  permissions: z.array(z.enum(USER_ROLE_PERMISSION_CODES)).default([]),
})

export const updateRoleSchema = z.object({
  name: z.string().min(1, '角色名称不能为空').max(50).optional(),
  permissions: z.array(z.enum(USER_ROLE_PERMISSION_CODES)).optional(),
})

export const createAdminRoleSchema = z.object({
  code: roleCodeSchema,
  name: z.string().min(1, '角色名称不能为空').max(50),
  permissions: z.array(z.enum(ADMIN_PERMISSION_CODES)).default([]),
})

export const updateAdminRoleSchema = z.object({
  name: z.string().min(1, '角色名称不能为空').max(50).optional(),
  permissions: z.array(z.enum(ADMIN_PERMISSION_CODES)).optional(),
})

export const createAdminUserSchema = z.object({
  username: z.string().min(1, '用户名不能为空').max(50),
  nickname: z.string().min(1, '昵称不能为空').max(50),
  password: z.string().min(6, '密码至少6位'),
  roleCode: roleCodeSchema,
})

export const updateAdminUserSchema = z.object({
  nickname: z.string().min(1).max(50).optional(),
  status: z.enum(['active', 'disabled']).optional(),
  roleCode: roleCodeSchema.optional(),
})
