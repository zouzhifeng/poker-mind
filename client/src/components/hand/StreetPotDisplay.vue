<template>
  <aside class="h-full min-h-28 rounded-lg border border-primary/40 bg-primary/5 p-3 md:sticky md:top-4">
    <div class="text-xs font-medium text-[--color-text-muted]">{{ streetLabel }}结束底池</div>
    <div class="mt-2 text-2xl font-bold text-primary">{{ formatAmount(streetPot.total) }} <span class="text-sm">BB</span></div>
    <p class="mt-2 text-xs text-[--color-text-muted]">本街投入 +{{ formatAmount(streetPot.streetContribution) }} BB</p>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { calculateHandPots, type TimelineActionLike } from '../../utils/handAction'

const props = defineProps<{
  street: string
  tableSize: number
  smallBlind: string
  bigBlind: string
  hasAnte: boolean
  ante: string
  position: string
  participants: { id: string; position: string }[]
  timelines: Record<string, TimelineActionLike[]>
}>()

const streetLabels: Record<string, string> = { preflop: '翻前', flop: '翻牌', turn: '转牌', river: '河牌' }
const streetLabel = computed(() => streetLabels[props.street] || props.street)
const streetPot = computed(() => calculateHandPots(props, props.timelines).streets[props.street] || { total: 0, streetContribution: 0 })

function formatAmount(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}
</script>
