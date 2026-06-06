import { z } from 'zod'

export const createPlayerSchema = z.object({
  name: z.string().min(1, '姓名不能为空').max(100),
  avatar: z.string().optional(),
  style: z.enum(['TAG', 'LAG', 'ROCK', 'CALLING_STATION', 'MANIAC', 'REGULAR', '']).optional(),
  note: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
})

export const updatePlayerSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  avatar: z.string().optional(),
  style: z.enum(['TAG', 'LAG', 'ROCK', 'CALLING_STATION', 'MANIAC', 'REGULAR', '']).optional(),
  note: z.string().optional(),
  isPublic: z.boolean().optional(),
  tagIds: z.array(z.string()).optional(),
})

export const setTagsSchema = z.object({
  tagIds: z.array(z.string()),
})
