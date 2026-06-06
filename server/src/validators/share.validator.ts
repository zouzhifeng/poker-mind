import { z } from 'zod'

export const createUserSchema = z.object({
  username: z.string().min(1, '用户名不能为空').max(50),
  nickname: z.string().min(1, '昵称不能为空').max(50),
  password: z.string().min(6, '密码至少6位'),
  role: z.enum(['user', 'admin']).optional().default('user'),
})

export const updateUserSchema = z.object({
  nickname: z.string().min(1).max(50).optional(),
  status: z.enum(['active', 'disabled']).optional(),
  role: z.enum(['user', 'admin']).optional(),
})

export const resetPasswordSchema = z.object({
  password: z.string().min(6, '密码至少6位'),
})
