import { createHash } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { config } from '../config'
import { prisma } from '../lib/prisma'
import { AiProviderError, assertAiConfigured, requestAiReview } from './aiProvider.service'

const STREET_ORDER = ['preflop', 'flop', 'turn', 'river'] as const
const PROMPT_VERSION = 'v1'

const streetReviewSchema = z.object({
  street: z.enum(STREET_ORDER),
  assessment: z.string().min(1).max(500),
  rangeEstimate: z.string().min(1).max(1200),
  recommendedAction: z.string().min(1).max(500),
  betSizing: z.string().max(200).nullable().optional().default(null),
  reasoning: z.string().min(1).max(1600),
  alternatives: z.array(z.string().min(1).max(500)).max(5).default([]),
})

export const aiHandReportSchema = z.object({
  summary: z.string().min(1).max(1600),
  overallScore: z.number().min(0).max(100),
  confidence: z.enum(['low', 'medium', 'high']),
  streetReviews: z.array(streetReviewSchema).min(1).max(4),
  keyMistakes: z.array(z.string().min(1).max(800)).max(8).default([]),
  recommendedLine: z.array(z.string().min(1).max(800)).max(8).default([]),
  uncertainties: z.array(z.string().min(1).max(800)).max(8).default([]),
})

export type AiHandReport = z.infer<typeof aiHandReportSchema>

interface SafeAction {
  order: number
  actor: string
  action: string
  betSize: string | null
}

export interface SafeHandContext {
  table: { tableSize: number; smallBlind: string; bigBlind: string; ante: string | null }
  hero: { position: string; hand: string; stack: string | null }
  board: { flop: string | null; turn: string | null; river: string | null }
  result: string | null
  note: string | null
  opponents: { position: string; stack: string | null; holeCards: string | null }[]
  actions: Record<string, SafeAction[]>
}

type RecordForAnalysis = Awaited<ReturnType<typeof loadOwnedRecord>>

async function loadOwnedRecord(userId: string, handRecordId: string) {
  const record = await prisma.handRecord.findFirst({
    where: { id: handRecordId, userId },
    include: {
      streets: { orderBy: { order: 'asc' } },
      opponents: { orderBy: { order: 'asc' } },
      participants: { orderBy: { order: 'asc' } },
    },
  })
  if (!record) throw new Error('牌谱不存在')
  return record
}

export function buildSafeHandContext(record: NonNullable<RecordForAnalysis>): SafeHandContext {
  const positionById = new Map(record.participants.map((participant) => [participant.id, participant.position]))
  const actions = Object.fromEntries(STREET_ORDER.map((street) => {
    const timeline: SafeAction[] = [
      ...record.streets
        .filter((action) => action.street === street)
        .map((action) => ({ order: action.order, actor: 'hero', action: action.action, betSize: action.betSize })),
      ...record.opponents
        .filter((action) => action.street === street)
        .map((action) => ({
          order: action.order,
          actor: action.participantId ? positionById.get(action.participantId) || 'opponent' : 'opponent',
          action: action.action,
          betSize: action.betSize,
        })),
    ].sort((a, b) => a.order - b.order)
    return [street, timeline]
  }))

  return {
    table: {
      tableSize: record.tableSize,
      smallBlind: record.smallBlind,
      bigBlind: record.bigBlind,
      ante: record.hasAnte ? record.ante : null,
    },
    hero: { position: record.position, hand: record.hand, stack: record.heroStack },
    board: { flop: record.flop, turn: record.turn, river: record.river },
    result: record.result,
    note: record.note,
    opponents: record.participants.map((participant) => ({
      position: participant.position,
      stack: participant.stack,
      holeCards: participant.holeCards,
    })),
    actions,
  }
}

export function hashHandContext(context: SafeHandContext) {
  return createHash('sha256').update(JSON.stringify(context)).digest('hex')
}

export function parseAiHandReport(content: string): AiHandReport {
  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new Error(`AI 返回格式无法解析（非合法 JSON）。AI 原始返回（前 2000 字符）：\n${content.slice(0, 2000)}`)
  }
  const parsedReport = aiHandReportSchema.safeParse(parsed)
  if (!parsedReport.success) {
    const issues = parsedReport.error.issues
      .slice(0, 10)
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n')
    throw new Error(`AI 返回的报告结构不完整，请重新分析。校验失败字段：\n${issues}\n\nAI 原始返回（前 2000 字符）：\n${content.slice(0, 2000)}`)
  }
  return parsedReport.data
}

const confidenceLabels = { low: '低', medium: '中', high: '高' } as const
const streetLabels: Record<string, string> = { preflop: '翻前', flop: '翻牌', turn: '转牌', river: '河牌' }

/** 给裸数字注码补上 bb 单位（"8" → "8bb"；已带单位或含其他文字则原样返回） */
function withBbUnit(value: string): string {
  return /^\d+(\.\d+)?$/.test(value.trim()) ? `${value.trim()}bb` : value
}

export function reportToMarkdown(report: AiHandReport) {
  const lines = [
    '# AI 牌谱复盘',
    '',
    `- 综合评分：${Math.round(report.overallScore)}/100`,
    `- 置信度：${confidenceLabels[report.confidence]}`,
    '',
    '## 总结',
    '',
    report.summary,
  ]
  report.streetReviews.forEach((street) => {
    lines.push(
      '', `## ${streetLabels[street.street] || street.street}`, '',
      `- 评价：${street.assessment}`,
      `- 对手范围推测：${street.rangeEstimate}`,
      `- 推荐动作：${street.recommendedAction}`,
    )
    if (street.betSizing) lines.push(`- 推荐尺度：${withBbUnit(street.betSizing)}`)
    lines.push(`- 理由：${street.reasoning}`)
    if (street.alternatives.length) lines.push(`- 备选：${street.alternatives.join('；')}`)
  })
  const appendList = (title: string, values: string[]) => {
    if (!values.length) return
    lines.push('', `## ${title}`, '', ...values.map((value) => `- ${value}`))
  }
  appendList('关键错误', report.keyMistakes)
  appendList('更优行动线', report.recommendedLine)
  appendList('不确定性', report.uncertainties)
  lines.push('', '> 本报告由 AI 生成，用于牌后复盘，不等同于严格 GTO Solver 结果。')
  return lines.join('\n')
}

function buildPrompts(context: SafeHandContext) {
  const systemPrompt = [
    '你是专业的无限注德州扑克现金桌牌后复盘助手。请基于用户提供的牌谱输出严格 JSON，不要输出 Markdown 或 JSON 之外的任何文字。',
    '',
    '【硬性规则】',
    '1. 只能基于牌谱中提供的信息分析。牌谱未提供的信息（如对手底牌、双方实际摊牌结果、对手打法倾向）一律不得编造或断言。',
    '2. 禁止断言最终胜负。除非牌谱的 result 字段明确给出了结果，否则不得写"获胜/输掉"，只描述行动与观察。',
    '3. 禁止断言对手的具体底牌或具体牌型（如"对手是 KQ"）。范围推测只能用概率性语言（如"对手范围中可能包含……"），并写入 uncertainties。',
    '4. 每条街必须先如实复述实际行动线（谁、在什么位置、做了什么动作、下注多少 BB），再给出评价和推荐动作。实际动作与推荐动作必须明确区分。',
    '5. 所有注码必须以 BB 为单位书写并带单位，例如"下注 8bb"、"加注到 20bb"、"跟注 100bb"。禁止出现无单位的裸数字注码（如"下注 8"）。',
    '6. 必须先校验行动线、底池与剩余后手是否存在矛盾（如注码与筹码量对不上、底池计算不一致）；发现矛盾时必须明确指出，并在 uncertainties 中说明无法确定的部分。',
    '7. 你不是 GTO Solver，不得伪造精确 EV、胜率或求解器频率；无法确定的信息一律写入 uncertainties。',
    '8. 只对实际出现的街（有行动记录的街）逐街分析。',
    '',
    '评分范围 0-100，confidence 只能是 low/medium/high。',
    'JSON 结构示例：{"summary":"整体总结","overallScore":75,"confidence":"medium","streetReviews":[{"street":"preflop","assessment":"评价（须先复述实际动作）","rangeEstimate":"对手范围推测（概率性语言）","recommendedAction":"推荐动作（带 bb 单位）","betSizing":"推荐尺度，如 12bb 或 null","reasoning":"理由","alternatives":[]}],"keyMistakes":[],"recommendedLine":[],"uncertainties":[]}',
  ].join('\n')
  const userPrompt = `请复盘以下匿名化牌谱并只输出 JSON：\n${JSON.stringify(context)}`
  return { systemPrompt, userPrompt }
}

function publicAnalysis(analysis: any) {
  return {
    id: analysis.id,
    handRecordId: analysis.handRecordId,
    status: analysis.status,
    provider: analysis.provider,
    model: analysis.model,
    promptVersion: analysis.promptVersion,
    result: analysis.result,
    markdown: analysis.markdown,
    error: analysis.error,
    rawResponse: analysis.rawResponse,
    durationMs: analysis.durationMs,
    inputTokens: analysis.inputTokens,
    outputTokens: analysis.outputTokens,
    createdAt: analysis.createdAt,
    updatedAt: analysis.updatedAt,
    completedAt: analysis.completedAt,
  }
}

async function contextAndHash(userId: string, handRecordId: string) {
  const record = await loadOwnedRecord(userId, handRecordId)
  const context = buildSafeHandContext(record)
  return { context, inputHash: hashHandContext(context) }
}

export async function getCurrentAnalysis(userId: string, handRecordId: string) {
  const { inputHash } = await contextAndHash(userId, handRecordId)
  const analysis = await prisma.handAiAnalysis.findUnique({
    where: { handRecordId_inputHash: { handRecordId, inputHash } },
  })
  return analysis ? publicAnalysis(analysis) : null
}

export async function startAnalysis(userId: string, handRecordId: string) {
  const { inputHash } = await contextAndHash(userId, handRecordId)
  await assertAiConfigured()
  const existing = await prisma.handAiAnalysis.findUnique({
    where: { handRecordId_inputHash: { handRecordId, inputHash } },
  })
  if (existing && existing.status !== 'failed') return publicAnalysis(existing)

  const active = await prisma.handAiAnalysis.findFirst({
    where: { userId, status: { in: ['pending', 'running'] }, NOT: { handRecordId, inputHash } },
  })
  if (active) throw new Error('你已有一项 AI 复盘正在进行，请等待完成')

  const analysis = await prisma.handAiAnalysis.upsert({
    where: { handRecordId_inputHash: { handRecordId, inputHash } },
    update: {
      status: 'pending',
      provider: config.ai.provider,
      model: config.ai.model,
      promptVersion: PROMPT_VERSION,
      error: null,
      result: Prisma.DbNull,
      markdown: null,
      attempts: 0,
      startedAt: null,
      completedAt: null,
    },
    create: {
      userId,
      handRecordId,
      inputHash,
      provider: config.ai.provider,
      model: config.ai.model,
      promptVersion: PROMPT_VERSION,
    },
  })
  wakeAiAnalysisWorker()
  return publicAnalysis(analysis)
}

export async function deleteCurrentAnalysis(userId: string, handRecordId: string) {
  const { inputHash } = await contextAndHash(userId, handRecordId)
  const result = await prisma.handAiAnalysis.deleteMany({ where: { userId, handRecordId, inputHash } })
  return result.count > 0
}

async function processAnalysis(id: string) {
  const analysis = await prisma.handAiAnalysis.findUnique({ where: { id } })
  if (!analysis) return
  const started = Date.now()
  let rawResponse: string | null = null
  try {
    const { context, inputHash } = await contextAndHash(analysis.userId, analysis.handRecordId)
    if (inputHash !== analysis.inputHash) throw new Error('牌谱已修改，请重新发起复盘')
    const { systemPrompt, userPrompt } = buildPrompts(context)
    const response = await requestAiReview(systemPrompt, userPrompt)
    rawResponse = response.content
    const report = parseAiHandReport(response.content)
    await prisma.handAiAnalysis.update({
      where: { id },
      data: {
        status: 'completed',
        result: report as Prisma.InputJsonValue,
        markdown: reportToMarkdown(report),
        error: null,
        rawResponse,
        durationMs: Date.now() - started,
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        attempts: response.attempts,
        completedAt: new Date(),
      },
    })
  } catch (error) {
    const message = error instanceof AiProviderError || error instanceof Error
      ? error.message
      : 'AI 复盘失败，请稍后重试'
    await prisma.handAiAnalysis.updateMany({
      where: { id },
      data: {
        status: 'failed',
        error: message,
        rawResponse,
        durationMs: Date.now() - started,
        completedAt: new Date(),
      },
    })
  }
}

let workerTimer: NodeJS.Timeout | null = null
let processing = false

async function drainQueue() {
  if (processing || !config.ai.enabled) return
  processing = true
  try {
    const staleBefore = new Date(Date.now() - 5 * 60 * 1000)
    await prisma.handAiAnalysis.updateMany({
      where: { status: 'running', startedAt: { lt: staleBefore } },
      data: { status: 'pending', startedAt: null, error: null },
    })
    while (true) {
      const pending = await prisma.handAiAnalysis.findFirst({
        where: { status: 'pending' },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      })
      if (!pending) break
      const claimed = await prisma.handAiAnalysis.updateMany({
        where: { id: pending.id, status: 'pending' },
        data: { status: 'running', startedAt: new Date(), attempts: { increment: 1 } },
      })
      if (!claimed.count) continue
      await processAnalysis(pending.id)
    }
  } catch (error) {
    console.error('AI analysis worker error:', error instanceof Error ? error.message : 'unknown error')
  } finally {
    processing = false
  }
}

export function wakeAiAnalysisWorker() {
  void drainQueue()
}

export async function startAiAnalysisWorker() {
  if (!config.ai.enabled || workerTimer) return
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000)
  await prisma.handAiAnalysis.updateMany({
    where: { status: 'running', startedAt: { lt: staleBefore } },
    data: { status: 'pending', startedAt: null, error: null },
  })
  workerTimer = setInterval(() => void drainQueue(), 2000)
  workerTimer.unref()
  void drainQueue()
}

export function stopAiAnalysisWorker() {
  if (workerTimer) clearInterval(workerTimer)
  workerTimer = null
}
