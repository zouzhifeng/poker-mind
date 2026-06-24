<template>
  <div class="rounded-lg border border-[--color-border] bg-[--color-bg] px-3 py-2">
    <div class="flex items-baseline justify-between gap-3">
      <span class="text-sm font-medium text-[--color-text-secondary]">实时估算底池</span>
      <strong class="text-lg text-primary">{{ formatAmount(pot.total) }} BB</strong>
    </div>
    <p class="mt-1 text-xs text-[--color-text-muted]">
      初始 {{ formatAmount(pot.initialPot) }} BB + 行动投入 {{ formatAmount(pot.actionContribution) }} BB
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { calculateHandPot, type TimelineActionLike } from '../../utils/handAction'

const props = defineProps<{
  tableSize: number
  smallBlind: string
  bigBlind: string
  hasAnte: boolean
  ante: string
  position: string
  timelines: Record<string, TimelineActionLike[]>
}>()

const pot = computed(() => calculateHandPot(props, props.timelines))

function formatAmount(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}
</script>
