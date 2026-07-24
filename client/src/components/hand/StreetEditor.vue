<template>
  <section class="rounded-lg border border-[--color-border] bg-[--color-bg-card] p-3">
    <div class="mb-1 flex items-center gap-2">
      <span class="rounded-md px-2 py-1 text-base font-bold" :class="streetClass">{{ streetLabel }}</span>
      <span class="text-xs text-[--color-text-muted]">按实际发生顺序记录</span>
    </div>
    <p class="mb-3 text-xs text-[--color-text-muted]">
      示例：我 check → 对手 bet 20 BB → 我 raise 60 BB。
    </p>

    <div v-if="modelValue.length" class="space-y-2">
      <div v-for="(item, index) in modelValue" :key="item.key || index" class="flex flex-wrap items-center gap-2 rounded border border-[--color-border] p-2">
        <span class="w-5 text-center text-xs text-[--color-text-muted]">{{ index + 1 }}</span>
        <n-select
          :value="item.actor"
          :options="actorOptions(index)"
          size="small"
          style="width: 148px"
          @update:value="updateActor(index, $event as string)"
        />
        <n-select
          :value="item.action"
          :options="actionOptions"
          size="small"
          style="width: 100px"
          @update:value="updateItem(index, { action: $event as string, betSize: needsBetSize($event as string) ? item.betSize : '' })"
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
        <span class="text-xs text-[--color-text-muted]">{{ getHandActionLabel(item.action, modelValue.slice(0, index)) }}</span>
        <div class="ml-auto flex gap-2 text-xs">
          <button :disabled="index === 0" class="text-primary disabled:opacity-30" @click="move(index, -1)">上移</button>
          <button :disabled="index === modelValue.length - 1" class="text-primary disabled:opacity-30" @click="move(index, 1)">下移</button>
          <button class="text-[--color-danger]" @click="remove(index)">移除</button>
        </div>
      </div>
    </div>
    <div v-else class="rounded border border-dashed border-[--color-border] px-3 py-4 text-center text-xs text-[--color-text-muted]">
      尚未记录行动
    </div>

    <div class="mt-3 flex gap-3">
      <button class="text-xs text-primary hover:underline" :disabled="isFolded('hero')" :class="{ 'opacity-40': isFolded('hero') }" @click="addHero">+ 添加我的动作</button>
      <button class="text-xs text-primary hover:underline" :disabled="!activeOpponents.length" :class="{ 'opacity-40': !activeOpponents.length }" @click="addOpponent">+ 添加对手动作</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { NInput, NSelect } from 'naive-ui'
import { getHandActionLabel, needsBetSize } from '../../utils/handAction'

export interface StreetTimelineAction {
  key?: string
  actor: string
  action: string
  betSize: string
}

const props = defineProps<{
  street: string
  modelValue: StreetTimelineAction[]
  opponents?: { id: string; label: string; position: string }[]
  foldedActors?: string[]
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
const activeOpponents = computed(() => opponents.value.filter((opponent) => !isFolded(opponent.id)))
const actionOptions = [
  { label: 'raise', value: 'raise' },
  { label: 'call', value: 'call' },
  { label: 'fold', value: 'fold' },
  { label: 'check', value: 'check' },
  { label: 'bet', value: 'bet' },
  { label: 'allin', value: 'all-in' },
]

function updateItem(index: number, patch: Partial<StreetTimelineAction>) {
  emit('update:modelValue', props.modelValue.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
}

function updateActor(index: number, actor: string) {
  updateItem(index, { actor })
}

function addHero() {
  emit('update:modelValue', [...props.modelValue, { key: crypto.randomUUID(), actor: 'hero', action: 'check', betSize: '' }])
}

function addOpponent() {
  const opponent = activeOpponents.value[0]
  if (!opponent) return
  emit('update:modelValue', [...props.modelValue, { key: crypto.randomUUID(), actor: opponent.id, action: 'check', betSize: '' }])
}

function actorOptions(index: number) {
  const currentActor = props.modelValue[index]?.actor
  const folded = new Set(props.foldedActors || [])
  props.modelValue.slice(0, index).forEach((item) => {
    if (item.action === 'fold') folded.add(item.actor)
  })
  return [
    { label: '我', value: 'hero' },
    ...opponents.value.map((opponent) => ({ label: opponent.position, value: opponent.id })),
    ...(props.modelValue.some((item) => item.actor === 'opponent') ? [{ label: '待指定位置', value: 'opponent' }] : []),
  ].filter((option) => option.value === currentActor || !folded.has(option.value))
}

function isFolded(actor: string) {
  return (props.foldedActors || []).includes(actor) || props.modelValue.some((item) => item.actor === actor && item.action === 'fold')
}

function move(index: number, direction: number) {
  const target = index + direction
  if (target < 0 || target >= props.modelValue.length) return
  const actions = [...props.modelValue]
  const [item] = actions.splice(index, 1)
  actions.splice(target, 0, item)
  emit('update:modelValue', actions)
}

function remove(index: number) {
  emit('update:modelValue', props.modelValue.filter((_, itemIndex) => itemIndex !== index))
}
</script>
