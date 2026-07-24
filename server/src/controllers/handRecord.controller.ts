import { Response, NextFunction } from 'express'
import * as handRecordService from '../services/handRecord.service'
import { createHandRecordSchema, updateHandRecordSchema } from '../validators/handRecord.validator'
import { AuthRequest } from '../middleware/auth'

export async function list(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1
    const pageSize = parseInt(req.query.pageSize as string) || 20
    const playerId = typeof req.query.playerId === 'string' ? req.query.playerId : undefined
    const result = await handRecordService.listHandRecords(req.user!.userId, page, pageSize, playerId)
    res.json(result)
  } catch (err) { next(err) }
}

export async function getById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await handRecordService.getHandRecord(req.user!.userId, req.params.id)
    res.json(result)
  } catch (err) { next(err) }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createHandRecordSchema.parse(req.body)
    const result = await handRecordService.createHandRecord(req.user!.userId, body)
    res.status(201).json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = updateHandRecordSchema.parse(req.body)
    const result = await handRecordService.updateHandRecord(req.user!.userId, req.params.id, body)
    res.json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await handRecordService.deleteHandRecord(req.user!.userId, req.params.id)
    res.status(204).send()
  } catch (err) { next(err) }
}
