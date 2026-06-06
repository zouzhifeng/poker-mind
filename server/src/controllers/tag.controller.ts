import { Response, NextFunction } from 'express'
import * as tagService from '../services/tag.service'
import { createTagSchema, updateTagSchema } from '../validators/tag.validator'
import { AuthRequest } from '../middleware/auth'

export async function list(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const category = req.query.category as string | undefined
    const result = await tagService.listTags(req.user!.userId, category)
    res.json(result)
  } catch (err) { next(err) }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createTagSchema.parse(req.body)
    const result = await tagService.createTag(req.user!.userId, body)
    res.status(201).json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = updateTagSchema.parse(req.body)
    const result = await tagService.updateTag(req.user!.userId, req.params.id, body)
    res.json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    if (err.message === '不能修改预设标签') return res.status(403).json({ error: err.message })
    next(err)
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await tagService.deleteTag(req.user!.userId, req.params.id)
    res.status(204).send()
  } catch (err: any) {
    if (err.message === '不能删除预设标签') return res.status(403).json({ error: err.message })
    next(err)
  }
}
