<template>
  <div>
    <div class="bg-[--color-bg] rounded-lg p-3 border border-[--color-border] text-sm font-mono whitespace-pre-wrap text-[--color-text-secondary]">
      {{ mdContent }}
    </div>
    <n-button class="mt-3" type="primary" block @click="copy">
      {{ copied ? '已复制 ✓' : '复制 Markdown' }}
    </n-button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { NButton, useMessage } from 'naive-ui'
import { calculateHandPots, calculateHandStackStates, getHandActionLabel } from '../../utils/handAction'
import { autoCompareHands } from '../../utils/handEvaluator'

const props = defineProps<{
  hand: string
  position: string
  tableSize: 6 | 9
  smallBlind: string
  bigBlind: string
  hasAnte: boolean
  ante: string | null
  heroStack: string | null
  flop: string | null
  turn: string | null
  river: string | null
  result: string | null
  note: string | null
  streets: { street: string; action: string; betSize: string | null; order: number }[]
  opponents: { street: string; action: string; betSize: string | null; order: number; participantId: string | null }[]
  participants: { id: string; playerId: string | null; label: string; position: string; stack: string | null; holeCards: string | null; order: number }[]
}>()

const message = useMessage()
const copied = ref(false)

const positionLabels: Record<string, string> = {
  UTG: 'UTG', 'UTG+1': 'UTG+1', MP: 'MP', LJ: 'LJ', HJ: 'HJ', CO: 'CO', BTN: 'BTN', SB: 'SB', BB: 'BB',
}

function cardDisplay(card: string) {
  if (!card || card.length < 2) return card
  const suitMap: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  return card[0] + (suitMap[card[1]] || card[1])
}

function formatHand(hand: string) {
  const parts = hand.match(/.{2}/g)
  return parts ? parts.map(cardDisplay).join(' ') : hand
}

const mdContent = computed(() => {
  const lines: string[] = []
  lines.push('## 牌谱分析')
  lines.push('')
  lines.push('### 分析任务（固定指令）')
  lines.push('')
  lines.push('你是一名专注于无限注德州扑克现金桌的专业教练。请仅基于以上牌谱分析，不要假设未提供的信息。')
  lines.push('')
  lines.push('- 所有金额均为 BB；“加到 X BB”表示该玩家在该街累计投入到 X BB，而非额外加 X BB。')
  lines.push('- 先检查行动线、底池和剩余后手是否存在矛盾；如有，请明确指出并说明无法确定的部分。')
  lines.push('- 分街分析范围、下注尺度和我方决策；区分理论最优与可利用性调整。')
  lines.push('- 最后给出关键错误、可执行的改进建议，以及一句话复盘结论。')
  lines.push('')
  lines.push('### 牌局数据')
  lines.push('')
  lines.push(`**我的手牌**: ${formatHand(props.hand)}`)
  lines.push(`**位置**: ${positionLabels[props.position] || props.position}`)
  lines.push('**牌局类型**: 现金桌')
  lines.push(`**桌型**: ${props.tableSize}-max`)
  lines.push(`**盲注**: ${props.smallBlind}/${props.bigBlind}${props.hasAnte ? `，Ante ${props.ante || '-'}` : ''}`)
  if (props.heroStack) lines.push(`**我的初始后手**: ${props.heroStack} BB`)
  if (props.participants.length) {
    lines.push('**对手位置**:')
    props.participants.forEach((participant) => {
      const cards = participant.holeCards ? `（手牌 ${formatHand(participant.holeCards)}）` : ''
      lines.push(`- ${positionLabels[participant.position] || participant.position}${participant.stack ? `：初始后手 ${participant.stack} BB` : ''}${cards}`)
    })
  }
  lines.push('')

  lines.push('### 行动线')
  lines.push('')

  const foldedActors = new Set<string>()
  for (const street of visibleStreetKeys.value) {
    let board = ''
    if (street === 'flop' && props.flop) board = ' ' + formatBoard(props.flop)
    if (street === 'turn' && props.turn) board = ' ' + cardDisplay(props.turn)
    if (street === 'river' && props.river) board = ' ' + cardDisplay(props.river)

    const stageLabels: Record<string, string> = { preflop: '翻前', flop: '翻牌', turn: '转牌', river: '河牌' }
    const stage = stageLabels[street] + board

    const timeline = [
      ...props.streets
        .filter((action) => action.street === street)
        .map((action) => ({ ...action, actor: 'hero' })),
      ...props.opponents
        .filter((action) => action.street === street)
        .map((action) => ({ ...action, actor: action.participantId || 'opponent' })),
    ].sort((a, b) => a.order - b.order)
    lines.push(`#### ${stage}`)
    if (timeline.length) {
      timeline.forEach((action, index) => {
        lines.push(`${index + 1}. ${actorLabel(action.actor)}：${formatAction(action, timeline.slice(0, index))}`)
        if (action.action === 'fold') foldedActors.add(action.actor)
      })
    } else {
      lines.push('- 未记录行动')
    }
    lines.push(`**${stageLabels[street]}结束底池**: ${formatAmount(pots.value.streets[street]?.total || 0)} BB`)
    const remainingStacks = stackStates.value[street] || {}
    const stackText = [
      ...('hero' in remainingStacks && !foldedActors.has('hero') ? [`我 ${formatAmount(remainingStacks.hero)} BB`] : []),
      ...props.participants
        .filter((participant) => participant.id in remainingStacks && !foldedActors.has(participant.id))
        .map((participant) => `${positionLabels[participant.position] || participant.position} ${formatAmount(remainingStacks[participant.id])} BB`),
    ]
    if (stackText.length) lines.push(`**${stageLabels[street]}结束剩余后手**: ${stackText.join(' · ')}`)
    lines.push('')
  }

  const resultLabels: Record<string, string> = { win: '胜出', lose: '落败', fold: '弃牌', tie: '平局' }

  // Auto-compare hands when result is not recorded and both hands are known
  let effectiveResult = props.result
  let autoDetail = ''
  if (!effectiveResult) {
    const community = (props.flop || '') + (props.turn || '') + (props.river || '')
    // 排除行动线中已弃牌的对手
    const foldedIds = new Set(
      props.opponents.filter((o) => o.action === 'fold' && o.participantId).map((o) => o.participantId!)
    )
    // 如果 hero 自己弃牌了，不比较手牌
    const heroFolded = props.streets.some((s) => s.action === 'fold')
    if (!heroFolded && community && community.length >= 6) {
      const ops = props.participants
        .filter((p) => p.holeCards && !foldedIds.has(p.id))
        .map((p) => ({ name: positionLabels[p.position] || p.position, holeCards: p.holeCards! }))
      if (ops.length > 0) {
        const auto = autoCompareHands(props.hand, community, ops)
        if (auto) {
          effectiveResult = auto.result
          autoDetail = auto.detail
        }
      }
    }
  }

  const resultText = effectiveResult ? resultLabels[effectiveResult] || effectiveResult : '未记录'
  lines.push(`**结果**: ${resultText}${autoDetail ? `（${autoDetail}）` : ''}`)
  lines.push('')

  if (props.note) {
    lines.push('**主观感受**:')
    lines.push(props.note)
  }

  return lines.join('\n')
})

const pots = computed(() => calculateHandPots({
  tableSize: props.tableSize,
  smallBlind: props.smallBlind,
  bigBlind: props.bigBlind,
  hasAnte: props.hasAnte,
  ante: props.ante || '',
  position: props.position,
  participants: props.participants,
}, {
  preflop: actionTimeline('preflop'), flop: actionTimeline('flop'), turn: actionTimeline('turn'), river: actionTimeline('river'),
}))

const visibleStreetKeys = computed(() => {
  const streetKeys = ['preflop', 'flop', 'turn', 'river'] as const
  const folded = new Set<string>()
  const opponentIds = props.participants.length
    ? props.participants.map((participant) => participant.id)
    : [...new Set(streetKeys.flatMap((street) => actionTimeline(street))
      .filter((action) => action.actor !== 'hero')
      .map((action) => action.actor))]

  for (const [index, street] of streetKeys.entries()) {
    for (const action of actionTimeline(street)) {
      if (action.action === 'fold') folded.add(action.actor)
      if (action.actor === 'hero' && action.action === 'fold') return streetKeys.slice(0, index + 1)
    }
    if (opponentIds.length && opponentIds.every((id) => folded.has(id))) return streetKeys.slice(0, index + 1)
  }
  return streetKeys
})

const stackStates = computed(() => calculateHandStackStates({
  tableSize: props.tableSize,
  smallBlind: props.smallBlind,
  bigBlind: props.bigBlind,
  hasAnte: props.hasAnte,
  ante: props.ante || '',
  position: props.position,
  heroStack: props.heroStack,
  participants: props.participants,
}, {
  preflop: actionTimeline('preflop'), flop: actionTimeline('flop'), turn: actionTimeline('turn'), river: actionTimeline('river'),
}))

function actionTimeline(street: string) {
  return [
    ...props.streets.filter((action) => action.street === street).map((action) => ({ ...action, actor: 'hero' })),
    ...props.opponents.filter((action) => action.street === street).map((action) => ({ ...action, actor: action.participantId || 'opponent' })),
  ].sort((a, b) => a.order - b.order).map((action) => ({ ...action, betSize: action.betSize || '' }))
}

function actorLabel(actor: string) {
  if (actor === 'hero') return '我'
  return props.participants.find((participant) => participant.id === actor)?.position || '对手'
}

function formatAction(action: { action: string; betSize: string | null }, previousActions: { action: string }[]) {
  const amount = action.betSize ? ` ${action.betSize} BB` : ''
  if (action.action === 'raise' || /^\d+bet$/.test(action.action)) return `加到${amount}`
  if (action.action === 'all-in') return `allin${amount}`
  return `${getHandActionLabel(action.action, previousActions)}${amount}`
}

function formatAmount(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

function formatBoard(board: string) {
  const parts = board.match(/.{2}/g)
  return parts ? parts.map(cardDisplay).join(' ') : board
}

async function copy() {
  try {
    await navigator.clipboard.writeText(mdContent.value)
    copied.value = true
    message.success('已复制到剪贴板')
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    message.error('复制失败')
  }
}
</script>
