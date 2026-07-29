<template>
  <section class="street-editor">
    <div class="street-heading">
      <div class="flex items-center gap-2">
        <span class="rounded-md px-2 py-1 text-base font-bold" :class="streetClass">{{ streetLabel }}</span>
        <span class="text-xs text-[--color-text-muted]">按下注轮次生成行动顺序</span>
      </div>
      <button v-if="modelValue.length" class="clear-street-button" type="button" @click="clearStreet">
        清空本街
      </button>
    </div>
    <p class="mb-3 text-xs text-[--color-text-muted]">
      每次添加一轮后完成所有动作；出现下注或加注时，下一轮只生成仍需回应的玩家。
    </p>

    <div v-if="modelValue.length" class="space-y-2">
      <div
        v-for="(item, index) in modelValue"
        :key="item.key || index"
        class="action-row"
        :class="{ 'is-incomplete': !item.action || (needsBetSize(item.action) && !item.betSize.trim()) }"
      >
        <span class="w-5 text-center text-xs text-[--color-text-muted]">{{ index + 1 }}</span>
        <div class="actor-lock" :title="`${actorLabel(item.actor)}的位置与顺序由牌局状态自动计算`">
          <span>{{ actorPosition(item.actor) }}</span>
          <small>{{ actorName(item.actor) }}</small>
        </div>
        <n-select
          :value="item.action"
          :options="actionOptions"
          size="small"
          placeholder="选择动作"
          style="width: 112px"
          @update:value="updateAction(index, $event as string | null)"
        />
        <n-input
          v-if="needsBetSize(item.action)"
          :value="item.betSize"
          size="small"
          placeholder="BB"
          style="width: 72px"
          @update:value="updateItem(index, { betSize: $event })"
        />
        <span v-if="needsBetSize(item.action)" class="text-xs text-[--color-text-muted]">BB</span>
        <span v-if="item.action" class="text-xs text-[--color-text-muted]">
          {{ getHandActionLabel(item.action, modelValue.slice(0, index)) }}
        </span>
      </div>
    </div>
    <div v-else class="rounded border border-dashed border-[--color-border] px-3 py-4 text-center text-xs text-[--color-text-muted]">
      尚未记录行动
    </div>

    <div class="round-controls">
      <button
        v-if="nextActors.length || !modelValue.length"
        class="add-round-button"
        type="button"
        :disabled="!canAddRound"
        @click="addRound"
      >
        {{ modelValue.length ? '+ 添加下一轮动作' : '+ 添加第一轮动作' }}
      </button>
      <span v-if="!currentRoundComplete" class="round-hint">请先完成当前一轮的动作和注码</span>
      <span v-else-if="nextActors.length" class="round-hint">
        下一轮：{{ nextActors.map((actor) => actor.position).join(' → ') }}
      </span>
      <span v-else-if="modelValue.length" class="street-closed">本街行动已闭合</span>
      <span v-else class="round-hint">本街没有需要行动的玩家</span>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { NInput, NSelect } from 'naive-ui'
import { getHandActionLabel, isAggressiveAction, needsBetSize } from '../../utils/handAction'

export interface StreetTimelineAction {
  key?: string
  actor: string
  action: string
  betSize: string
}

interface StreetActor {
  id: string
  label: string
  position: string
}

const props = defineProps<{
  street: string
  modelValue: StreetTimelineAction[]
  opponents?: { id: string; label: string; position: string }[]
  heroPosition: string
  inactiveActors?: string[]
}>()

const emit = defineEmits<{ 'update:modelValue': [value: StreetTimelineAction[]] }>()

const streetLabels: Record<string, string> = { preflop: '翻前', flop: '翻牌', turn: '转牌', river: '河牌' }
const streetLabel = computed(() => streetLabels[props.street] || props.street)
const streetClass = computed(() => ({
  preflop: 'bg-sky-500/15 text-sky-300',
  flop: 'bg-emerald-500/15 text-emerald-300',
  turn: 'bg-amber-500/15 text-amber-300',
  river: 'bg-violet-500/15 text-violet-300',
}[props.street] || 'bg-[--color-bg-hover] text-[--color-text-primary]'))
const opponents = computed(() => props.opponents || [])
const actionOptions = [
  { label: 'raise', value: 'raise' },
  { label: 'call', value: 'call' },
  { label: 'fold', value: 'fold' },
  { label: 'check', value: 'check' },
  { label: 'bet', value: 'bet' },
  { label: 'allin', value: 'all-in' },
]
const preflopPositionOrder = ['UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB']
const postflopPositionOrder = ['SB', 'BB', 'UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO', 'BTN']

const streetActors = computed<StreetActor[]>(() => {
  const positionOrder = props.street === 'preflop' ? preflopPositionOrder : postflopPositionOrder
  return [
    { id: 'hero', label: '我', position: props.heroPosition },
    ...opponents.value,
  ].sort((left, right) => positionOrder.indexOf(left.position) - positionOrder.indexOf(right.position))
})

const actorsAtStreetStart = computed(() => {
  const inactive = new Set(props.inactiveActors || [])
  return streetActors.value.filter((actor) => !inactive.has(actor.id))
})

const inactiveInStreet = computed(() => {
  const inactive = new Set(props.inactiveActors || [])
  props.modelValue.forEach((item) => {
    if (item.action === 'fold' || item.action === 'all-in' || item.action === 'allin') inactive.add(item.actor)
  })
  return inactive
})

const currentRoundComplete = computed(() => props.modelValue.every((item) =>
  !!item.action && (!needsBetSize(item.action) || !!item.betSize.trim())
))

const nextActors = computed(() => {
  const orderedActors = actorsAtStreetStart.value
  const activeActors = orderedActors.filter((actor) => !inactiveInStreet.value.has(actor.id))
  if (!props.modelValue.length) return activeActors.length > 1 ? activeActors : []
  if (!currentRoundComplete.value) return []

  let latestAggressionIndex = -1
  props.modelValue.forEach((item, index) => {
    if (isAggressiveAction(item.action)) latestAggressionIndex = index
  })

  if (latestAggressionIndex >= 0) {
    const aggressor = props.modelValue[latestAggressionIndex].actor
    const respondedAfterAggression = new Set(
      props.modelValue.slice(latestAggressionIndex + 1).map((item) => item.actor),
    )
    return rotateAfter(orderedActors, aggressor)
      .filter((actor) =>
        actor.id !== aggressor
        && !inactiveInStreet.value.has(actor.id)
        && !respondedAfterAggression.has(actor.id)
      )
  }

  if (activeActors.length <= 1) return []
  const actorsWhoActed = new Set(props.modelValue.map((item) => item.actor))
  const lastActor = props.modelValue[props.modelValue.length - 1]?.actor
  return rotateAfter(activeActors, lastActor)
    .filter((actor) => !actorsWhoActed.has(actor.id))
})

const canAddRound = computed(() => currentRoundComplete.value && nextActors.value.length > 0)

function updateItem(index: number, patch: Partial<StreetTimelineAction>) {
  emit('update:modelValue', props.modelValue.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
}

function updateAction(index: number, action: string | null) {
  const value = action || ''
  updateItem(index, {
    action: value,
    betSize: needsBetSize(value) ? props.modelValue[index].betSize : '',
  })
}

function addRound() {
  if (!canAddRound.value) return
  const additions = nextActors.value.map((actor) => ({
    key: crypto.randomUUID(),
    actor: actor.id,
    action: '',
    betSize: '',
  }))
  emit('update:modelValue', [...props.modelValue, ...additions])
}

function rotateAfter(actors: StreetActor[], actorId?: string) {
  if (!actors.length || !actorId) return actors
  const index = actors.findIndex((actor) => actor.id === actorId)
  if (index < 0) return actors
  return [...actors.slice(index + 1), ...actors.slice(0, index + 1)]
}

function actorPosition(actorId: string) {
  return streetActors.value.find((actor) => actor.id === actorId)?.position || '待定'
}

function actorName(actorId: string) {
  return streetActors.value.find((actor) => actor.id === actorId)?.label || '待指定'
}

function actorLabel(actorId: string) {
  return `${actorPosition(actorId)} · ${actorName(actorId)}`
}

function clearStreet() {
  emit('update:modelValue', [])
}
</script>

<style scoped>
.street-editor {
  border: 1px solid var(--color-border);
  border-radius: 9px;
  padding: 12px;
  background: var(--color-bg-card);
}

.street-heading {
  display: flex;
  min-height: 32px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}

.clear-street-button {
  color: var(--color-text-muted);
  font-size: 11px;
}

.action-row {
  display: flex;
  min-height: 52px;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 7px 8px;
  transition: border-color 140ms var(--ease-out), background-color 140ms var(--ease-out);
}

.action-row.is-incomplete {
  border-color: color-mix(in srgb, var(--color-warning) 38%, var(--color-border));
  background: color-mix(in srgb, var(--color-warning) 4%, transparent);
}

.actor-lock {
  display: grid;
  width: 112px;
  flex: none;
  grid-template-columns: 42px minmax(0, 1fr);
  align-items: center;
  gap: 7px;
  border-right: 1px solid var(--color-border);
  padding-right: 9px;
}

.actor-lock span {
  color: var(--color-text-primary);
  font-size: 12px;
  font-weight: 700;
}

.actor-lock small {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.round-controls {
  display: flex;
  min-height: 30px;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
}

.add-round-button {
  border: 1px solid color-mix(in srgb, var(--color-primary) 42%, transparent);
  border-radius: 7px;
  padding: 6px 9px;
  background: color-mix(in srgb, var(--color-primary) 9%, transparent);
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 650;
}

.add-round-button:disabled {
  cursor: not-allowed;
  opacity: .42;
}

.round-hint,
.street-closed {
  color: var(--color-text-muted);
  font-size: 10px;
}

.street-closed {
  color: var(--color-success);
}

@media (hover: hover) and (pointer: fine) {
  .clear-street-button:hover {
    color: var(--color-danger);
  }

  .add-round-button:not(:disabled):hover {
    border-color: var(--color-primary);
    background: color-mix(in srgb, var(--color-primary) 14%, transparent);
  }
}
</style>
