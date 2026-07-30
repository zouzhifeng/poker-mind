<template>
  <section class="hand-preview" :class="{ compact, opened: isOpen }" @click.stop>
    <button v-if="!isOpen && !hideTrigger" class="preview-trigger" type="button" @click="openPreview">
      <span class="preview-icon">▶</span>
      <span>预览行动线</span>
      <span class="preview-streets">Preflop · Flop · Turn · River</span>
    </button>

    <template v-else>
    <div class="preview-toolbar">
      <button class="play-button" type="button" :disabled="!timeline.length" @click="togglePlayback">
        {{ playbackButtonLabel }}
      </button>
      <div class="speed-control" aria-label="播放速度">
        <button
          v-for="option in speedOptions"
          :key="option"
          type="button"
          :class="{ active: speed === option }"
          @click="setSpeed(option)"
        >
          {{ option }}×
        </button>
      </div>
      <span class="play-status">{{ currentStreetLabel }}</span>
      <button class="close-button" type="button" aria-label="关闭预览" @click="closePreview">×</button>
    </div>

    <div class="table-shell">
      <div
        v-for="seat in seats"
        :key="seat.id"
        class="seat"
        :class="[{ hero: seat.id === 'hero', folded: foldedActors.has(seat.id), active: seat.id === currentAction?.actor }, `seat-${seat.slot}`]"
      >
        <span class="seat-dot">{{ seat.id === 'hero' ? '我' : seat.position }}</span>
        <span
          v-if="seat.holeCards.length && (seat.id === 'hero' || playbackFinished)"
          class="seat-hole-cards"
          :class="{ showdown: seat.id !== 'hero' }"
        >
          <span
            v-for="card in seat.holeCards"
            :key="card"
            class="hole-card"
            :class="cardSuitClass(card)"
          >{{ cardDisplay(card) }}</span>
        </span>
        <span v-if="!compact && seat.stack" class="seat-stack">{{ seat.stack }} BB</span>
        <span v-if="allInActors.has(seat.id)" class="seat-status">ALL-IN</span>
        <span
          v-if="seat.id === currentAction?.actor"
          :key="currentIndex"
          class="seat-action-bubble"
          :class="{ 'from-hero': seat.id === 'hero' }"
        >
          {{ actionLabel(currentAction) }}
        </span>
      </div>

      <div class="board">
        <div class="board-cards">
          <span v-for="card in visibleCards" :key="card" class="card" :class="cardSuitClass(card)">{{ cardDisplay(card) }}</span>
          <span v-for="index in emptyCardCount" :key="`empty-${index}`" class="card empty" />
        </div>
        <div class="pot">
          <span class="chip" />
          <span>{{ potAmount }} BB</span>
        </div>
        <div v-if="showdownReached && effectiveResult" class="showdown-result" :class="`result-${effectiveResult}`">
          <span>牌局结果</span>
          <strong>{{ resultLabel }}</strong>
        </div>
      </div>

    </div>

    <div class="street-rail" :class="{ empty: !timeline.length }">
      <template v-if="timeline.length">
        <div v-for="street in streetOrder" :key="street" class="street-group">
          <span class="street-name">{{ streetLabels[street] }}</span>
          <div class="street-actions">
            <span v-if="!timelineByStreet[street].length" class="no-action">—</span>
            <div
              v-for="item in timelineByStreet[street]"
              :key="`${item.action.id}-${item.index}`"
              class="rail-item"
              :class="{
                active: item.index === currentIndex,
                played: item.index < currentIndex,
                pending: item.index > currentIndex,
                hero: item.action.actor === 'hero',
                folded: item.action.action === 'fold',
              }"
              :title="`${streetLabels[item.action.street]} · ${actorLabel(item.action.actor)} · ${actionLabel(item.action)}`"
            >
              <span class="actor-token">{{ actorToken(item.action.actor) }}</span>
              <span class="rail-dot">
                {{ actionToken(item.action) }}
                <small v-if="item.action.betSize">{{ item.action.betSize }}</small>
              </span>
            </div>
          </div>
        </div>
      </template>
      <div v-else class="empty-state">暂无行动</div>
    </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { HandRecord } from '../../api/handRecord'
import { calculateHandPots } from '../../utils/handAction'
import { autoCompareHands } from '../../utils/handEvaluator'

const props = defineProps<{
  record: HandRecord
  compact?: boolean
  initiallyOpen?: boolean
  hideTrigger?: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

type StreetKey = 'preflop' | 'flop' | 'turn' | 'river'

type PreviewAction = {
  id: string
  street: StreetKey
  action: string
  betSize: string
  order: number
  actor: string
}

const streetOrder: StreetKey[] = ['preflop', 'flop', 'turn', 'river']
const streetLabels: Record<StreetKey, string> = { preflop: 'Preflop', flop: 'Flop', turn: 'Turn', river: 'River' }
const speedOptions = [0.5, 1, 2] as const
const isOpen = ref(Boolean(props.initiallyOpen))
const currentIndex = ref(-1)
const playing = ref(false)
const speed = ref<(typeof speedOptions)[number]>(1)
let timer: number | undefined

const participants = computed(() => props.record.participants || [])

const seats = computed(() => {
  const opponents = participants.value.slice(0, 5).map((participant, index) => ({
    id: participant.id,
    position: participant.position,
    stack: participant.stack,
    holeCards: participant.holeCards?.match(/.{2}/g) || [],
    slot: index + 1,
  }))
  return [
    {
      id: 'hero',
      position: props.record.position,
      stack: props.record.heroStack,
      holeCards: props.record.hand.match(/.{2}/g) || [],
      slot: 0,
    },
    ...opponents,
  ]
})

const timeline = computed<PreviewAction[]>(() => streetOrder.flatMap((street) => [
  ...props.record.streets
    .filter((action) => action.street === street)
    .map((action) => ({ ...action, street, actor: 'hero', betSize: action.betSize || '' })),
  ...props.record.opponents
    .filter((action) => action.street === street)
    .map((action) => ({ ...action, street, actor: action.participantId || 'opponent', betSize: action.betSize || '' })),
].sort((left, right) => left.order - right.order)))

const currentAction = computed(() => timeline.value[currentIndex.value])
const playbackFinished = computed(() => Boolean(timeline.value.length) && currentIndex.value >= timeline.value.length - 1)
const hasAllIn = computed(() => timeline.value.some((action) => ['all-in', 'allin'].includes(action.action)))
const showdownReached = computed(() => playbackFinished.value)
const actionDelay = computed(() => (props.compact ? 1800 : 2200) / speed.value)
const currentStreetLabel = computed(() => currentAction.value ? streetLabels[currentAction.value.street] : 'Ready')
const playbackButtonLabel = computed(() => {
  if (playing.value) return '暂停'
  if (playbackFinished.value) return '重新预览'
  return currentIndex.value >= 0 ? '继续' : '开始预览'
})

const timelineByStreet = computed(() => Object.fromEntries(streetOrder.map((street) => [
  street,
  timeline.value
    .map((action, index) => ({ action, index }))
    .filter((item) => item.action.street === street),
])) as Record<StreetKey, { action: PreviewAction; index: number }[]>)

const visibleCards = computed(() => {
  const allCards = [
    ...(props.record.flop?.match(/.{2}/g) || []),
    ...(props.record.turn ? [props.record.turn] : []),
    ...(props.record.river ? [props.record.river] : []),
  ]
  if (showdownReached.value) return allCards
  if (!currentAction.value) return []
  const countByStreet: Record<StreetKey, number> = { preflop: 0, flop: 3, turn: 4, river: 5 }
  return allCards.slice(0, countByStreet[currentAction.value.street])
})

const autoResult = computed(() => {
    const rec = props.record
    if (rec.result) return null
    const community = (rec.flop || '') + (rec.turn || '') + (rec.river || '')
    if (!community || community.length < 6) return null
    if (rec.streets.some((s) => s.action === 'fold')) return null
    const foldedIds = new Set(rec.opponents.filter((o) => o.action === 'fold' && o.participantId).map((o) => o.participantId!))
    const ops = participants.value
      .filter((p) => p.holeCards && !foldedIds.has(p.id))
      .map((p) => ({ name: p.position, holeCards: p.holeCards! }))
    if (ops.length === 0) return null
    return autoCompareHands(rec.hand, community, ops)
  })

  const effectiveResult = computed(() => props.record.result || autoResult.value?.result || null)

  const resultLabel = computed(() => ({
    win: '胜出',
    lose: '落败',
    fold: '弃牌',
    tie: '平局',
  }[effectiveResult.value || ''] || '未记录'))

const emptyCardCount = computed(() => Math.max(0, 5 - visibleCards.value.length))

const foldedActors = computed(() => {
  const folded = new Set<string>()
  timeline.value.slice(0, Math.max(0, currentIndex.value + 1)).forEach((action) => {
    if (action.action === 'fold') folded.add(action.actor)
  })
  return folded
})

const allInActors = computed(() => {
  const actors = new Set<string>()
  timeline.value.slice(0, Math.max(0, currentIndex.value + 1)).forEach((action) => {
    if (['all-in', 'allin'].includes(action.action)) actors.add(action.actor)
  })
  return actors
})

const potAmount = computed(() => {
  const visibleTimeline = timeline.value.slice(0, Math.max(0, currentIndex.value + 1))
  const byStreet = Object.fromEntries(streetOrder.map((street) => [street, visibleTimeline
    .filter((action) => action.street === street)
    .map((action) => ({ actor: action.actor, action: action.action, betSize: action.betSize }))]))
  const amount = calculateHandPots({
    tableSize: props.record.tableSize,
    smallBlind: props.record.smallBlind,
    bigBlind: props.record.bigBlind,
    hasAnte: props.record.hasAnte,
    ante: props.record.ante || '',
    position: props.record.position,
    participants: participants.value,
  }, byStreet).total
  return formatAmount(amount)
})

function actorLabel(actor: string) {
  if (actor === 'hero') return '我'
  return participants.value.find((participant) => participant.id === actor)?.position || '对手'
}

function actorToken(actor: string) {
  if (actor === 'hero') return 'H'
  return participants.value.find((participant) => participant.id === actor)?.position || 'V'
}

function actionToken(action: PreviewAction) {
  const map: Record<string, string> = {
    check: 'check',
    call: 'call',
    fold: 'fold',
    bet: 'bet',
    raise: 'raise',
    'check-raise': 'check-raise',
    'all-in': 'allin',
  }
  if (/^\d+bet$/.test(action.action)) return action.action.replace('bet', '-bet')
  return map[action.action] || action.action
}

function actionLabel(action: PreviewAction) {
  return action.betSize ? `${actionToken(action)} ${action.betSize} BB` : actionToken(action)
}

function cardDisplay(card: string) {
  const suitMap: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  return card.length >= 2 ? `${card[0]}${suitMap[card[1]] || card[1]}` : card
}

function cardSuitClass(card: string) {
  return card.endsWith('h') || card.endsWith('d') ? 'red' : 'black'
}

function formatAmount(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

function clearTimer() {
  if (timer) window.clearTimeout(timer)
  timer = undefined
}

function scheduleNext() {
  clearTimer()
  if (!playing.value) return
  if (currentIndex.value >= timeline.value.length - 1) {
    playing.value = false
    return
  }
  timer = window.setTimeout(() => {
    currentIndex.value += 1
    scheduleNext()
  }, actionDelay.value)
}

function startPlayback(restart = false) {
  if (!timeline.value.length) return
  if (restart || playbackFinished.value) currentIndex.value = -1
  playing.value = true
  currentIndex.value += 1
  scheduleNext()
}

function togglePlayback() {
  if (playing.value) {
    playing.value = false
    clearTimer()
    return
  }
  startPlayback(playbackFinished.value)
}

function openPreview() {
  isOpen.value = true
  startPlayback(true)
}

function closePreview() {
  playing.value = false
  isOpen.value = false
  currentIndex.value = -1
  clearTimer()
  emit('close')
}

function setSpeed(value: (typeof speedOptions)[number]) {
  speed.value = value
  if (playing.value) scheduleNext()
}

onMounted(() => {
  if (props.initiallyOpen) startPlayback(true)
})
onBeforeUnmount(clearTimer)
</script>

<style scoped>
.hand-preview {
  --preview-primary: var(--color-primary);
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-border) 82%, var(--preview-primary));
  border-radius: 18px;
  background:
    radial-gradient(circle at 50% 44%, rgba(107, 165, 247, 0.18), transparent 34%),
    linear-gradient(145deg, rgba(28, 28, 40, 0.96), rgba(17, 17, 24, 0.96));
}

.hand-preview:not(.opened) {
  border-radius: 12px;
  background: rgba(28, 28, 40, 0.7);
}

.preview-trigger {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 9px;
  border: 0;
  background: transparent;
  padding: 10px 12px;
  color: var(--color-text-secondary);
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  text-align: left;
}

.preview-trigger:hover {
  color: var(--color-text-primary);
  background: rgba(107, 165, 247, 0.08);
}

.preview-icon {
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 999px;
  background: rgba(107, 165, 247, 0.18);
  color: var(--preview-primary);
  font-size: 9px;
}

.preview-streets {
  margin-left: auto;
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: 600;
}

.preview-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid rgba(184, 184, 196, 0.12);
  padding: 10px 12px;
}

.play-button,
.speed-control button,
.close-button {
  border: 1px solid rgba(184, 184, 196, 0.2);
  background: rgba(40, 40, 55, 0.82);
  color: var(--color-text-secondary);
  cursor: pointer;
}

.play-button {
  min-width: 72px;
  border-color: rgba(107, 165, 247, 0.46);
  border-radius: 999px;
  padding: 6px 12px;
  color: #dbeafe;
  font-size: 11px;
  font-weight: 800;
}

.play-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.speed-control {
  display: flex;
  gap: 3px;
  border: 1px solid rgba(184, 184, 196, 0.18);
  border-radius: 10px;
  background: rgba(17, 17, 24, 0.72);
  padding: 3px;
}

.speed-control button {
  min-width: 36px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  padding: 5px 9px;
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: 700;
  transition: border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), color 140ms var(--ease-out);
}

.speed-control button.active {
  border-color: rgba(124, 131, 247, .8);
  background: #666dd9;
  color: white;
  font-weight: 900;
  box-shadow: 0 1px 4px rgba(0, 0, 0, .22);
}

.speed-control button:not(.active):hover {
  background: rgba(107, 165, 247, 0.12);
  color: var(--color-text-primary);
}

.play-status {
  margin-left: auto;
  color: var(--preview-primary);
  font-size: 11px;
  font-weight: 800;
}

.close-button {
  display: grid;
  width: 25px;
  height: 25px;
  place-items: center;
  border-radius: 999px;
  font-size: 17px;
  line-height: 1;
}

.table-shell {
  position: relative;
  min-height: 270px;
  border-radius: 18px;
}

.compact .table-shell {
  min-height: 150px;
}

.table-shell::before {
  content: '';
  position: absolute;
  inset: 12% 10%;
  border: 2px solid rgba(107, 165, 247, 0.38);
  border-radius: 999px;
  background: radial-gradient(circle, rgba(52, 211, 153, 0.16), rgba(40, 40, 55, 0.24) 56%, rgba(17, 17, 24, 0.12));
  box-shadow: inset 0 0 36px rgba(107, 165, 247, 0.12), 0 18px 50px rgba(0, 0, 0, 0.22);
}

.seat {
  position: absolute;
  z-index: 2;
  display: grid;
  justify-items: center;
  gap: 3px;
  transform: translate(-50%, -50%);
  transition: opacity 180ms var(--ease-out), filter 180ms var(--ease-out), transform 180ms var(--ease-out);
}

.seat-dot {
  display: grid;
  min-width: 42px;
  height: 42px;
  place-items: center;
  border: 1px solid rgba(184, 184, 196, 0.32);
  border-radius: 999px;
  background: #282837;
  color: var(--color-text-secondary);
  font-size: 12px;
  font-weight: 800;
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.28);
}

.compact .seat-dot {
  min-width: 30px;
  height: 30px;
  font-size: 10px;
}

.seat-stack {
  color: var(--color-text-muted);
  font-size: 11px;
}

.seat-status {
  border: 1px solid color-mix(in srgb, var(--color-warning) 42%, transparent);
  border-radius: 999px;
  padding: 1px 5px;
  background: color-mix(in srgb, var(--color-warning) 9%, transparent);
  color: var(--color-warning);
  font-size: 8px;
  font-weight: 800;
  letter-spacing: .04em;
}

.seat-hole-cards {
  position: absolute;
  right: calc(100% + 6px);
  top: 50%;
  display: flex;
  gap: 3px;
  transform: translateY(-50%);
  white-space: nowrap;
}

.seat-1 .seat-hole-cards,
.seat-2 .seat-hole-cards {
  right: auto;
  left: calc(100% + 6px);
}

.seat-3 .seat-hole-cards {
  right: auto;
  top: calc(100% + 5px);
  left: 50%;
  transform: translateX(-50%);
}

.hole-card {
  display: grid;
  width: 27px;
  height: 37px;
  place-items: center;
  border-radius: 5px;
  background: #ededf2;
  color: #111118;
  font-size: 10px;
  font-weight: 900;
  box-shadow: 0 5px 12px rgb(0 0 0 / 30%);
}

.hole-card.red { color: #e11d48; }
.seat-hole-cards.showdown .hole-card { animation: showdownCard 240ms var(--ease-out) both; }
.seat-hole-cards.showdown .hole-card:nth-child(2) { animation-delay: 45ms; }

.compact .hole-card {
  width: 20px;
  height: 28px;
  font-size: 8px;
}

.seat-action-bubble {
  position: absolute;
  z-index: 5;
  top: 7px;
  left: calc(100% + 11px);
  min-height: 30px;
  border: 1px solid rgba(107, 165, 247, 0.72);
  border-radius: 999px;
  background: rgba(30, 41, 59, 0.96);
  padding: 6px 11px;
  color: #dbeafe;
  font-size: 11px;
  font-weight: 900;
  line-height: 1.4;
  white-space: nowrap;
  box-shadow: 0 0 20px rgba(107, 165, 247, 0.36), 0 8px 20px rgba(0, 0, 0, 0.32);
  pointer-events: none;
  transform-origin: left center;
  animation: bubbleAtSeat 180ms var(--ease-out) both;
}

.seat-action-bubble::before {
  content: '';
  position: absolute;
  top: 50%;
  right: 100%;
  border: 5px solid transparent;
  border-right-color: rgba(107, 165, 247, 0.72);
  transform: translateY(-50%);
}

.seat-action-bubble.from-hero {
  border-color: rgba(52, 211, 153, 0.72);
  background: rgba(6, 78, 59, 0.96);
  color: #d1fae5;
  box-shadow: 0 0 20px rgba(52, 211, 153, 0.34), 0 8px 20px rgba(0, 0, 0, 0.32);
}

.seat-action-bubble.from-hero::before {
  border-right-color: rgba(52, 211, 153, 0.72);
}

.seat-3 .seat-action-bubble {
  top: calc(100% + 9px);
  left: 50%;
  translate: -50% 0;
  transform-origin: center top;
}

.seat-3 .seat-action-bubble::before {
  top: auto;
  right: auto;
  bottom: 100%;
  left: 50%;
  border-right-color: transparent;
  border-bottom-color: rgba(107, 165, 247, 0.72);
  transform: translateX(-50%);
}

.seat-4 .seat-action-bubble,
.seat-5 .seat-action-bubble {
  right: calc(100% + 11px);
  left: auto;
  transform-origin: right center;
}

.seat-4 .seat-action-bubble::before,
.seat-5 .seat-action-bubble::before {
  right: auto;
  left: 100%;
  border-right-color: transparent;
  border-left-color: rgba(107, 165, 247, 0.72);
}

.seat.hero .seat-dot {
  border-color: rgba(107, 165, 247, 0.84);
  background: linear-gradient(135deg, #3b82f6, #6ba5f7);
  color: white;
}

.seat.active {
  filter: drop-shadow(0 0 12px rgba(107, 165, 247, 0.75));
  transform: translate(-50%, -50%) scale(1.04);
}

.seat.active .seat-dot {
  border-color: rgba(124, 131, 247, .92);
  box-shadow: 0 0 0 3px rgba(124, 131, 247, .14), 0 8px 18px rgba(0, 0, 0, .28);
}

.seat.folded {
  opacity: 0.42;
  filter: grayscale(0.8);
}

.seat-0 { left: 50%; top: 88%; }
.seat-1 { left: 17%; top: 66%; }
.seat-2 { left: 18%; top: 30%; }
.seat-3 { left: 50%; top: 13%; }
.seat-4 { left: 82%; top: 30%; }
.seat-5 { left: 83%; top: 66%; }

.board {
  position: absolute;
  z-index: 1;
  left: 50%;
  top: 50%;
  display: grid;
  gap: 10px;
  justify-items: center;
  transform: translate(-50%, -50%);
}

.board-cards {
  display: flex;
  gap: 6px;
}

.card {
  display: grid;
  width: 38px;
  height: 52px;
  place-items: center;
  border-radius: 8px;
  background: #ededf2;
  color: #111118;
  font-size: 13px;
  font-weight: 900;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.28);
  animation: cardIn 220ms var(--ease-out) both;
}

.compact .card {
  width: 25px;
  height: 34px;
  border-radius: 6px;
  font-size: 10px;
}

.card.red {
  color: #e11d48;
}

.card.empty {
  border: 1px dashed rgba(184, 184, 196, 0.28);
  background: rgba(17, 17, 24, 0.48);
  box-shadow: none;
}

.pot {
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  background: rgba(17, 17, 24, 0.72);
  padding: 6px 10px;
  color: var(--color-text-primary);
  font-size: 12px;
  font-weight: 800;
}

.showdown-result {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  padding: 4px 9px;
  background: rgba(17, 17, 24, .82);
  color: var(--color-text-muted);
  font-size: 10px;
}

.showdown-result strong {
  color: var(--color-text-primary);
  font-weight: 800;
}

.showdown-result.result-win {
  border-color: color-mix(in srgb, var(--color-success) 42%, transparent);
}

.showdown-result.result-win strong {
  color: var(--color-success);
}

.showdown-result.result-lose,
.showdown-result.result-fold {
  border-color: color-mix(in srgb, var(--color-danger) 36%, transparent);
}

.showdown-result.result-tie {
  border-color: color-mix(in srgb, var(--color-warning) 42%, transparent);
}

.showdown-result.result-tie strong {
  color: var(--color-warning);
}

.showdown-result.result-lose strong,
.showdown-result.result-fold strong {
  color: var(--color-danger);
}

.chip {
  width: 16px;
  height: 16px;
  border: 3px dashed white;
  border-radius: 999px;
  background: #f87171;
  box-shadow: 0 0 0 2px #f87171;
}

.street-rail {
  display: grid;
  grid-template-columns: repeat(4, minmax(130px, 1fr));
  gap: 12px;
  overflow-x: auto;
  border-top: 1px solid rgba(184, 184, 196, 0.12);
  padding: 12px;
}

.street-group {
  min-width: 130px;
}

.street-name {
  display: block;
  margin-bottom: 7px;
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.street-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.rail-item {
  display: inline-flex;
  align-items: center;
  overflow: hidden;
  border: 1px solid rgba(184, 184, 196, 0.18);
  border-radius: 999px;
  transition: opacity 180ms var(--ease-out), transform 180ms var(--ease-out), border-color 180ms var(--ease-out);
}

.rail-dot {
  display: inline-flex;
  min-height: 25px;
  align-items: center;
  gap: 4px;
  background: rgba(40, 40, 55, 0.9);
  padding: 3px 7px 3px 5px;
  color: var(--color-text-secondary);
  font-size: 10px;
  font-weight: 800;
}

.rail-dot small {
  color: var(--color-text-muted);
  font-size: 9px;
}

.actor-token {
  display: grid;
  min-width: 24px;
  min-height: 25px;
  place-items: center;
  background: rgba(184, 184, 196, 0.1);
  padding: 2px 5px;
  color: var(--color-text-muted);
  font-size: 8px;
  font-weight: 900;
}

.rail-item.hero {
  border-color: rgba(52, 211, 153, 0.4);
}

.rail-item.hero .actor-token {
  background: rgba(52, 211, 153, 0.18);
  color: #bbf7d0;
}

.rail-item.folded .rail-dot {
  color: #fecaca;
}

.rail-item.pending {
  opacity: 0.35;
}

.rail-item.played {
  opacity: 0.72;
}

.rail-item.active {
  border-color: var(--preview-primary);
  transform: translateY(-2px);
  box-shadow: 0 0 15px rgba(107, 165, 247, 0.3);
  box-shadow: 0 0 0 2px rgba(124, 131, 247, .12);
}

.rail-item.active .rail-dot {
  background: var(--preview-primary);
  color: white;
}

.no-action {
  color: var(--color-text-muted);
  font-size: 10px;
}

.empty-state {
  color: var(--color-text-muted);
  font-size: 12px;
}

@keyframes cardIn {
  from { opacity: 0; transform: translateY(5px) rotate(-2deg); }
  to { opacity: 1; transform: translateY(0) rotate(0); }
}

@keyframes bubbleAtSeat {
  from { opacity: 0; transform: scale(.9); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes showdownCard {
  from { opacity: 0; transform: translateY(5px) rotateY(70deg); }
  to { opacity: 1; transform: translateY(0) rotateY(0); }
}

@media (max-width: 640px) {
  .preview-streets {
    display: none;
  }

  .preview-toolbar {
    gap: 7px;
  }

  .play-button {
    min-width: 66px;
    padding-inline: 9px;
  }

  .street-rail {
    grid-template-columns: repeat(4, minmax(120px, 1fr));
  }

  .seat-action-bubble {
    top: 3px;
    min-height: 25px;
    padding: 4px 8px;
    font-size: 9px;
  }
}
</style>
