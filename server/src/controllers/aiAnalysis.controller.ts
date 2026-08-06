import { NextFunction, Response } from 'express'
import { AuthRequest } from '../middleware/auth'
import { AiProviderError } from '../services/aiProvider.service'
import * as aiAnalysisService from '../services/aiAnalysis.service'

export async function getCurrent(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const analysis = await aiAnalysisService.getCurrentAnalysis(req.user!.userId, req.params.id)
    if (!analysis) return res.status(404).json({ error: '当前牌谱还没有 AI 复盘' })
    res.json(analysis)
  } catch (error) {
    if (error instanceof Error && error.message === '牌谱不存在') {
      return res.status(404).json({ error: error.message })
    }
    next(error)
  }
}

export async function start(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const analysis = await aiAnalysisService.startAnalysis(req.user!.userId, req.params.id)
    res.status(analysis.status === 'completed' ? 200 : 202).json(analysis)
  } catch (error) {
    if (error instanceof AiProviderError) return res.status(503).json({ error: error.message })
    if (error instanceof Error && error.message === '牌谱不存在') {
      return res.status(404).json({ error: error.message })
    }
    if (error instanceof Error && error.message.includes('已有一项 AI 复盘')) {
      return res.status(409).json({ error: error.message })
    }
    next(error)
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const deleted = await aiAnalysisService.deleteCurrentAnalysis(req.user!.userId, req.params.id)
    if (!deleted) return res.status(404).json({ error: '当前牌谱还没有 AI 复盘' })
    res.status(204).send()
  } catch (error) {
    if (error instanceof Error && error.message === '牌谱不存在') {
      return res.status(404).json({ error: error.message })
    }
    next(error)
  }
}
