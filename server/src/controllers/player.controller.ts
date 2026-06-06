import { Response, NextFunction } from 'express'
import * as playerService from '../services/player.service'
import { createPlayerSchema, updatePlayerSchema, setTagsSchema } from '../validators/player.validator'
import { AuthRequest } from '../middleware/auth'

export async function list(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1
    const pageSize = parseInt(req.query.pageSize as string) || 20
    const style = req.query.style as string | undefined
    const result = await playerService.listPlayers(req.user!.userId, page, pageSize, style)
    res.json(result)
  } catch (err) { next(err) }
}

export async function getById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await playerService.getPlayerById(req.user!.userId, req.params.id)
    res.json(result)
  } catch (err) { next(err) }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createPlayerSchema.parse(req.body)
    const result = await playerService.createPlayer(req.user!.userId, body)
    res.status(201).json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = updatePlayerSchema.parse(req.body)
    const result = await playerService.updatePlayer(req.user!.userId, req.params.id, body)
    res.json(result)
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await playerService.deletePlayer(req.user!.userId, req.params.id)
    res.status(204).send()
  } catch (err) { next(err) }
}

export async function setTags(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = setTagsSchema.parse(req.body)
    const tags = await playerService.setPlayerTags(req.user!.userId, req.params.id, body.tagIds)
    res.json({ tags: tags.map((pt) => pt.tag) })
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
}
