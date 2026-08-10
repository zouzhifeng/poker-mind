import { Request, Response, NextFunction } from 'express'

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  const message = err.message || '服务器内部错误'
  const knownErrors = [
    '对手不存在', '该对手未公开', '不能同步自己的对手', '不能同步自己的对手',
    '用户名或密码错误', '账号已被禁用', '用户不存在', '用户名已存在',
    '标签不存在', '不能修改预设标签', '不能删除预设标签', '无权修改此标签', '无权删除此标签',
    '目标对手不存在', '已经收藏过该对手',
    '角色不存在', '角色编码已存在', '系统预置角色不能删除', '该角色仍有用户，不能删除',
    '后台角色不存在', '后台角色编码已存在', '系统预置后台角色不能删除', '该后台角色仍有账号，不能删除',
    '牌谱不存在', '当前牌谱还没有 AI 复盘', '你已有一项 AI 复盘正在进行',
  ]
  const isKnown = knownErrors.some((e) => message.includes(e))
  res.status(isKnown ? 400 : 500).json({ error: isKnown ? message : '服务器内部错误' })
  if (!isKnown) console.error(err.stack)
}
