import { Response, NextFunction } from 'express'
import * as shareService from '../services/share.service'
import { AuthRequest } from '../middleware/auth'

export async function explore(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1
    const pageSize = parseInt(req.query.pageSize as string) || 20
    const style = req.query.style as string | undefined
    const result = await shareService.explorePlayers(req.user!.userId, page, pageSize, style)
    res.json(result)
  } catch (err) { next(err) }
}

export async function favorite(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await shareService.favoritePlayer(req.user!.userId, req.params.playerId)
    res.status(201).json(result)
  } catch (err) { next(err) }
}

export async function unfavorite(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await shareService.unfavoritePlayer(req.user!.userId, req.params.playerId)
    res.status(204).send()
  } catch (err) { next(err) }
}

export async function listFavorites(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await shareService.listFavorites(req.user!.userId)
    res.json(result)
  } catch (err) { next(err) }
}
