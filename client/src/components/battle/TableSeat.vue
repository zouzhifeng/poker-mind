<template>
  <div
    class="table-seat absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border text-left"
    :class="seatClasses"
    :style="position"
    :data-seat-type="seat.type"
    role="button"
    tabindex="0"
    @click="$emit('select')"
    @keydown.enter="$emit('select')"
    @keydown.space.prevent="$emit('select')"
    @mouseenter="showDetails"
    @mousemove="moveDetails"
    @mouseleave="hideDetails"
    @dragenter.prevent="dragOver = true"
    @dragover.prevent
    @dragleave="dragOver = false"
    @drop.prevent="handleDrop"
  >
    <template v-if="seat.type === 'hero'">
      <div class="seat-avatar bg-blue-500 text-white">我</div>
      <div class="min-w-0">
        <div class="seat-name text-blue-100">我的位置</div>
        <div class="seat-meta text-blue-300">座位 {{ seat.number }}</div>
      </div>
    </template>

    <template v-else-if="seat.type === 'opponent' && seat.player">
      <div class="seat-avatar bg-purple-500/25 text-purple-200">
        {{ getAvatarText(seat.player.name) }}
      </div>
      <div class="min-w-0 flex-1">
        <div class="seat-name text-[#EDEDF2]">{{ seat.player.name }}</div>
        <div class="seat-meta" :style="{ color: getStyleColor(seat.player.style) }">
          {{ getStyleLabel(seat.player.style) }}
        </div>
      </div>
      <div class="seat-actions">
        <button
          class="seat-action seat-history"
          title="查看历史对局"
          :aria-label="`查看与${seat.player.name}的历史对局`"
          @click.stop="$emit('view-history', seat.player)"
        >
          牌谱
        </button>
        <button
          class="seat-action seat-remove"
          title="移除对手"
          aria-label="移除对手"
          @click.stop="$emit('remove', seat)"
        >
          ×
        </button>
      </div>
    </template>

    <template v-else>
      <div class="seat-add">+</div>
      <div class="min-w-0">
        <div class="seat-name text-[#B8B8C4]">空座位</div>
        <div class="seat-meta text-[#8B8B9B]">座位 {{ seat.number }}</div>
      </div>
    </template>
  </div>

  <Teleport to="body">
    <div
      v-if="detailsVisible && seat.type === 'opponent' && seat.player"
      class="opponent-tooltip"
      :style="tooltipPosition"
    >
      <div class="flex items-start gap-3">
        <div class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-purple-500/25 font-bold text-purple-200">
          {{ getAvatarText(seat.player.name) }}
        </div>
        <div class="min-w-0 flex-1">
          <div class="break-words text-sm font-semibold text-[#EDEDF2]">{{ seat.player.name }}</div>
          <div class="mt-1 text-xs" :style="{ color: getStyleColor(seat.player.style) }">
            {{ getStyleLabel(seat.player.style) }}
          </div>
        </div>
      </div>

      <div v-if="seat.player.tags.length" class="mt-3 flex flex-wrap gap-1">
        <span
          v-for="tag in seat.player.tags"
          :key="tag.id"
          class="rounded-full px-2 py-0.5 text-[10px]"
          :style="{ background: (tag.color || '#8B8B9B') + '20', color: tag.color || '#B8B8C4' }"
        >
          {{ tag.name }}
        </span>
      </div>

      <div class="mt-3 border-t border-[#33334D] pt-2 text-[11px] text-[#8B8B9B]">
        <div>座位 {{ seat.number }} · {{ seat.player.tags.length }} 个标签</div>
        <p v-if="seat.player.note" class="mt-2 whitespace-pre-wrap break-words text-[#B8B8C4]">
          {{ seat.player.note }}
        </p>
        <p v-else class="mt-2">暂无备注</p>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CSSProperties } from 'vue'
import type { Player } from '../../api/player'
import type { TableSeatState } from '../../stores/battle'
import { getAvatarText, getStyleColor, getStyleLabel } from '../../utils'

const props = defineProps<{
  seat: TableSeatState
  x: number
  y: number
}>()

const emit = defineEmits<{
  select: []
  drop: [seat: TableSeatState, player: Player | null]
  remove: [seat: TableSeatState]
  'view-history': [player: Player]
}>()

const dragOver = ref(false)
const detailsVisible = ref(false)
const tooltipPosition = ref<CSSProperties>({})
const TOOLTIP_WIDTH = 280
const TOOLTIP_HEIGHT = 220
const TOOLTIP_GAP = 16

const position = computed<CSSProperties>(() => ({
  left: `${props.x}%`,
  top: `${props.y}%`,
}))

const seatClasses = computed(() => ({
  'seat-hero': props.seat.type === 'hero',
  'seat-opponent': props.seat.type === 'opponent',
  'seat-empty': props.seat.type === 'empty',
  'seat-drop-target': dragOver.value,
}))

function handleDrop(event: DragEvent) {
  dragOver.value = false
  let player: Player | null = null
  const playerData = event.dataTransfer?.getData('application/json')
  if (playerData) {
    try {
      player = JSON.parse(playerData) as Player
    } catch {
      player = null
    }
  }
  emit('drop', props.seat, player)
}

function showDetails(event: MouseEvent) {
  if (props.seat.type !== 'opponent') return
  detailsVisible.value = true
  updateTooltipPosition(event)
}

function moveDetails(event: MouseEvent) {
  if (!detailsVisible.value) return
  updateTooltipPosition(event)
}

function hideDetails() {
  detailsVisible.value = false
}

function updateTooltipPosition(event: MouseEvent) {
  const viewportPadding = 10
  const heroRect = document.querySelector<HTMLElement>('[data-seat-type="hero"]')?.getBoundingClientRect()
  const clampPosition = (candidate: { left: number; top: number }) => ({
    left: Math.max(viewportPadding, Math.min(
      candidate.left,
      window.innerWidth - TOOLTIP_WIDTH - viewportPadding,
    )),
    top: Math.max(viewportPadding, Math.min(
      candidate.top,
      window.innerHeight - TOOLTIP_HEIGHT - viewportPadding,
    )),
  })
  const candidates = [
    { left: event.clientX + TOOLTIP_GAP, top: event.clientY + TOOLTIP_GAP },
    { left: event.clientX - TOOLTIP_WIDTH - TOOLTIP_GAP, top: event.clientY + TOOLTIP_GAP },
    { left: event.clientX + TOOLTIP_GAP, top: event.clientY - TOOLTIP_HEIGHT - TOOLTIP_GAP },
    { left: event.clientX - TOOLTIP_WIDTH - TOOLTIP_GAP, top: event.clientY - TOOLTIP_HEIGHT - TOOLTIP_GAP },
  ].map(clampPosition)
  const position = heroRect
    ? candidates.find((candidate) => !rectanglesIntersect(
      {
        left: candidate.left,
        top: candidate.top,
        right: candidate.left + TOOLTIP_WIDTH,
        bottom: candidate.top + TOOLTIP_HEIGHT,
      },
      heroRect,
    )) || candidates[0]
    : candidates[0]

  const { left, top } = position
  tooltipPosition.value = { left: `${left}px`, top: `${top}px` }
}

function rectanglesIntersect(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}
</script>

<style scoped>
.table-seat {
  width: 126px;
  min-height: 64px;
  padding: 9px 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  z-index: 2;
  transition: border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), box-shadow 140ms var(--ease-out), transform 140ms var(--ease-out);
}

.seat-hero {
  border-color: rgba(124, 131, 247, .8);
  background: rgba(124, 131, 247, .14);
  box-shadow: 0 8px 24px rgba(0, 0, 0, .16);
}

.seat-opponent {
  border-color: rgba(167, 139, 250, .42);
  background: var(--color-bg-card);
}

.seat-empty {
  border-style: dashed;
  border-color: var(--color-border-strong);
  background: var(--color-bg-subtle);
}

.table-seat[data-seat-type='opponent'] {
  width: max-content;
  min-width: 126px;
  max-width: 230px;
  padding-right: 12px;
}

.table-seat[data-seat-type='opponent']:hover {
  z-index: 4;
}

.seat-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;
}

.seat-action {
  opacity: 0;
  transform: scale(.9);
  transition: opacity 140ms var(--ease-out), transform 140ms var(--ease-out), background-color 140ms var(--ease-out);
}

.seat-history {
  height: 22px;
  border-radius: 9999px;
  padding: 0 7px;
  background: rgb(59 130 246 / 16%);
  color: #93c5fd;
  font-size: 10px;
}

.seat-history:hover {
  background: rgb(59 130 246 / 32%);
  color: white;
}

.seat-remove {
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(239 68 68 / 16%);
  color: #fca5a5;
  font-size: 16px;
  line-height: 1;
}

.seat-action:focus-visible {
  opacity: 1;
  transform: scale(1);
}

.seat-remove:hover {
  background: rgb(239 68 68 / 32%);
  color: white;
}

.seat-drop-target {
  border-color: #60a5fa !important;
  background: rgb(59 130 246 / 25%) !important;
  box-shadow: 0 0 0 4px rgb(59 130 246 / 16%), 0 0 22px rgb(59 130 246 / 25%);
  transform: translate(-50%, -50%) scale(1.06);
}

.seat-avatar,
.seat-add {
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}

.seat-add {
  border: 1px dashed #52526b;
  color: #71717a;
  font-size: 20px;
}

.seat-name {
  overflow-wrap: anywhere;
  font-size: 13px;
  font-weight: 600;
}

.seat-meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 2px;
  font-size: 10px;
}

.opponent-tooltip {
  position: fixed;
  z-index: 9999;
  width: 280px;
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid rgb(139 92 246 / 55%);
  border-radius: 10px;
  padding: 12px;
  background: rgba(24, 25, 29, .98);
  box-shadow: var(--shadow-overlay);
  pointer-events: none;
}

@media (hover: hover) and (pointer: fine) {
  .table-seat[data-seat-type='opponent']:hover {
    z-index: 4;
  }

  .seat-opponent:hover,
  .seat-empty:hover {
    border-color: rgba(124, 131, 247, .65);
    background: var(--color-bg-hover);
  }

  .table-seat:hover .seat-action {
    opacity: 1;
    transform: scale(1);
  }
}

@media (max-width: 640px) {
  .table-seat {
    width: 86px;
    min-height: 52px;
    padding: 6px;
    gap: 5px;
  }

  .table-seat[data-seat-type='opponent'] {
    width: max-content;
    min-width: 86px;
    max-width: 130px;
  }

  .seat-remove {
    display: none;
  }

  .seat-avatar,
  .seat-add {
    width: 27px;
    height: 27px;
    font-size: 12px;
  }

  .seat-name {
    font-size: 10px;
  }

  .seat-meta {
    font-size: 8px;
  }

  .opponent-tooltip {
    display: none;
  }
}
</style>
