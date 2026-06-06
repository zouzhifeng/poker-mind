import { z } from 'zod'

export const createTagSchema = z.object({
  name: z.string().min(1, '标签名不能为空').max(100),
  category: z.enum(['翻前', '翻后', '特殊行为']),
  color: z.string().optional(),
})

export const updateTagSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  category: z.enum(['翻前', '翻后', '特殊行为']).optional(),
  color: z.string().optional(),
})
