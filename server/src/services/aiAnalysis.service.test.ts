import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildSafeHandContext,
  hashHandContext,
  parseAiHandReport,
  reportToMarkdown,
} from './aiAnalysis.service'

const report = {
  summary: '顶对顶踢脚整体以价值为主。',
  overallScore: 82,
  confidence: 'medium' as const,
  streetReviews: [{
    street: 'flop' as const,
    assessment: '下注合理',
    rangeEstimate: '对手以 Kx、中小对子和黑桃听牌为主。',
    recommendedAction: '下注',
    betSizing: '底池的 33%',
    reasoning: '从弱 Kx 与听牌获取价值。',
    alternatives: ['过牌控制底池'],
  }],
  keyMistakes: [],
  recommendedLine: ['翻牌下注小尺度'],
  uncertainties: ['缺少对手历史倾向'],
}

test('匿名上下文不包含用户、牌谱或玩家身份', () => {
  const context = buildSafeHandContext({
    id: 'hand-secret', userId: 'user-secret', playerId: null, hand: 'AhKh', position: 'BTN',
    tableSize: 6, smallBlind: '0.5', bigBlind: '1', hasAnte: false, ante: null,
    heroStack: '100', flop: 'Ks3s4c', turn: null, river: null, result: null,
    potSize: null, note: '测试牌谱', createdAt: new Date(),
    streets: [{ id: 'street-secret', handRecordId: 'hand-secret', street: 'flop', action: 'bet', betSize: '3', order: 2 }],
    opponents: [{ id: 'action-secret', handRecordId: 'hand-secret', street: 'flop', action: 'check', betSize: null, order: 1, participantId: 'participant-secret' }],
    participants: [{ id: 'participant-secret', handRecordId: 'hand-secret', playerId: 'player-secret', label: '真实姓名', position: 'BB', stack: '100', holeCards: null, order: 1 }],
  } as any)

  const serialized = JSON.stringify(context)
  assert.equal(serialized.includes('secret'), false)
  assert.equal(serialized.includes('真实姓名'), false)
  assert.deepEqual(context.actions.flop.map((action) => action.actor), ['BB', 'hero'])
})

test('相同匿名上下文生成稳定哈希', () => {
  const context = { table: {}, hero: {}, board: {}, actions: {} } as any
  assert.equal(hashHandContext(context), hashHandContext(context))
  assert.equal(hashHandContext(context).length, 64)
})

test('校验结构化报告并生成 Markdown', () => {
  const parsed = parseAiHandReport(JSON.stringify(report))
  assert.equal(parsed.overallScore, 82)
  const markdown = reportToMarkdown(parsed)
  assert.match(markdown, /对手范围推测/)
  assert.match(markdown, /底池的 33%/)
  assert.match(markdown, /不等同于严格 GTO Solver/)
})

test('拒绝不完整或越界报告', () => {
  assert.throws(() => parseAiHandReport('{}'))
  assert.throws(() => parseAiHandReport(JSON.stringify({ ...report, overallScore: 120 })))
})
