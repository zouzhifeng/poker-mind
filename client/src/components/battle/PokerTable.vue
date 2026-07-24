<template>
  <div class="table-stage">
    <div class="poker-table">
      <div class="table-ring">
        <div class="text-center">
          <div class="text-xs font-semibold tracking-[0.25em] text-emerald-200/60">POKER MIND</div>
          <div class="mt-2 text-lg font-bold text-emerald-50">{{ tableSize }} 人桌</div>
          <div class="mt-1 text-xs text-emerald-100/50">
            {{ isActive ? '对战进行中' : '点击座位进行配置' }}
          </div>
        </div>
      </div>
    </div>

    <TableSeat
      v-for="(seat, index) in seats"
      :key="seat.number"
      :seat="seat"
      :x="positions[index].x"
      :y="positions[index].y"
      @select="$emit('select-seat', seat)"
      @drop="(droppedSeat, player) => $emit('drop-seat', droppedSeat, player)"
      @remove="$emit('remove-seat', seat)"
      @view-history="$emit('view-history', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Player } from '../../api/player'
import type { TableSeatState, TableSize } from '../../stores/battle'
import TableSeat from './TableSeat.vue'

const props = defineProps<{
  tableSize: TableSize
  seats: TableSeatState[]
  isActive: boolean
}>()

defineEmits<{
  'select-seat': [seat: TableSeatState]
  'drop-seat': [seat: TableSeatState, player: Player | null]
  'remove-seat': [seat: TableSeatState]
  'view-history': [player: Player]
}>()

const layouts: Record<TableSize, { x: number; y: number }[]> = {
  2: [
    { x: 50, y: 8 },
    { x: 50, y: 92 },
  ],
  6: [
    { x: 25, y: 10 },
    { x: 75, y: 10 },
    { x: 91, y: 50 },
    { x: 75, y: 90 },
    { x: 25, y: 90 },
    { x: 9, y: 50 },
  ],
  9: [
    { x: 24, y: 8 },
    { x: 50, y: 6 },
    { x: 76, y: 8 },
    { x: 92, y: 36 },
    { x: 88, y: 75 },
    { x: 65, y: 92 },
    { x: 35, y: 92 },
    { x: 12, y: 75 },
    { x: 8, y: 36 },
  ],
}

const positions = computed(() => layouts[props.tableSize])
</script>

<style scoped>
.table-stage {
  position: relative;
  width: min(100%, 900px);
  height: min(68vw, 610px);
  min-height: 500px;
  margin: 0 auto;
}

.poker-table {
  position: absolute;
  inset: 14% 12%;
  border-radius: 46%;
  padding: 14px;
  background: linear-gradient(145deg, #5b3b27, #2d1c14);
  box-shadow: 0 22px 55px rgb(0 0 0 / 35%), inset 0 0 0 2px rgb(255 255 255 / 8%);
}

.table-ring {
  width: 100%;
  height: 100%;
  border: 4px solid rgb(16 185 129 / 25%);
  border-radius: 45%;
  background:
    radial-gradient(circle at center, rgb(16 185 129 / 18%), transparent 58%),
    linear-gradient(145deg, #116149, #083c32);
  box-shadow: inset 0 0 35px rgb(0 0 0 / 30%);
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 640px) {
  .table-stage {
    width: 100%;
    height: 580px;
    min-height: 580px;
  }

  .poker-table {
    inset: 14% 16%;
    border-radius: 44%;
    padding: 8px;
  }

  .table-ring {
    border-width: 2px;
    border-radius: 43%;
  }
}
</style>
