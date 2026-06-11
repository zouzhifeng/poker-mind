<template>
  <n-modal :show="show" @update:show="$emit('close')">
    <n-card style="width: 420px; max-width: 92vw" closable @close="$emit('close')">
      <template #header>座位 {{ seat.number }}</template>

      <div v-if="seat.type === 'opponent' && seat.player" class="mb-5 rounded-lg bg-[#1E1E2E] p-4">
        <div class="text-base font-semibold">{{ seat.player.name }}</div>
        <div class="mt-1 text-xs" :style="{ color: getStyleColor(seat.player.style) }">
          {{ getStyleLabel(seat.player.style) }}
        </div>
        <div v-if="seat.player.tags.length" class="mt-3 flex flex-wrap gap-1">
          <span
            v-for="tag in seat.player.tags"
            :key="tag.id"
            class="rounded bg-[#363650] px-2 py-0.5 text-xs text-[#A1A1AA]"
          >
            {{ tag.name }}
          </span>
        </div>
        <p v-if="seat.player.note" class="mt-3 line-clamp-3 text-xs text-[#A1A1AA]">
          {{ seat.player.note }}
        </p>
      </div>

      <div v-else-if="seat.type === 'hero'" class="mb-5 rounded-lg bg-blue-500/10 p-4 text-sm text-blue-200">
        这是你在当前牌桌上的位置。
      </div>

      <div class="grid gap-2">
        <n-button type="primary" secondary @click="$emit('set-hero')">
          {{ seat.type === 'hero' ? '保持为我的位置' : '设为我的位置' }}
        </n-button>
        <n-button @click="$emit('choose-opponent')">
          {{ seat.type === 'opponent' ? '更换对手' : '从对手库选择' }}
        </n-button>
        <n-button v-if="seat.type !== 'empty'" type="error" secondary @click="$emit('clear')">
          清空座位
        </n-button>
      </div>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { NButton, NCard, NModal } from 'naive-ui'
import type { TableSeatState } from '../../stores/battle'
import { getStyleColor, getStyleLabel } from '../../utils'

defineProps<{
  show: boolean
  seat: TableSeatState
}>()

defineEmits<{
  close: []
  'set-hero': []
  'choose-opponent': []
  clear: []
}>()
</script>
