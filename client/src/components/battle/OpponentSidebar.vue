<template>
  <aside class="opponent-sidebar">
    <div class="flex items-start justify-between gap-2">
      <div>
        <h2 class="text-sm font-semibold">对手库</h2>
        <p class="mt-1 text-[11px] text-[#8B8B9B]">拖拽或点击对手，再放置到座位</p>
      </div>
      <n-button size="tiny" quaternary @click="$emit('create-player')">新建</n-button>
    </div>

    <n-input v-model:value="keyword" class="mt-3" clearable size="small" placeholder="搜索对手" />

    <div v-if="loading" class="py-8 text-center text-xs text-[#8B8B9B]">加载中...</div>
    <div v-else-if="availablePlayers.length" class="opponent-list">
      <button
        v-for="player in availablePlayers"
        :key="player.id"
        class="opponent-card"
        :class="{ 'opponent-card-selected': selectedPlayerId === player.id }"
        draggable="true"
        @click="$emit('select', player)"
        @dragstart="startDrag($event, player)"
        @dragend="$emit('drag-end')"
      >
        <div class="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary/20 text-sm font-bold text-primary">
          {{ getAvatarText(player.name) }}
        </div>
        <div class="min-w-0 flex-1">
          <div class="truncate text-xs font-semibold">{{ player.name }}</div>
          <div class="mt-0.5 truncate text-[10px]" :style="{ color: getStyleColor(player.style) }">
            {{ getStyleLabel(player.style) }}
          </div>
        </div>
        <span class="drag-handle" title="拖拽到座位">⋮⋮</span>
      </button>
    </div>

    <div v-else class="py-8 text-center">
      <p class="text-xs text-[#8B8B9B]">{{ emptyMessage }}</p>
      <n-button class="mt-3" size="tiny" type="primary" secondary @click="$emit('create-player')">
        新建对手
      </n-button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { NButton, NInput } from 'naive-ui'
import * as playerApi from '../../api/player'
import type { Player } from '../../api/player'
import { getAvatarText, getStyleColor, getStyleLabel } from '../../utils'

const props = defineProps<{
  excludedPlayerIds: string[]
  selectedPlayerId?: string
}>()

const emit = defineEmits<{
  select: [player: Player]
  'drag-start': [player: Player]
  'drag-end': []
  'create-player': []
}>()

const players = ref<Player[]>([])
const loading = ref(false)
const keyword = ref('')

const availablePlayers = computed(() => {
  const normalizedKeyword = keyword.value.trim().toLowerCase()
  return players.value.filter((player) => {
    const matchesKeyword = !normalizedKeyword
      || player.name.toLowerCase().includes(normalizedKeyword)
      || player.note?.toLowerCase().includes(normalizedKeyword)
    return !props.excludedPlayerIds.includes(player.id) && matchesKeyword
  })
})

const emptyMessage = computed(() =>
  players.value.length ? '没有可用的对手' : '对手库还是空的'
)

function startDrag(event: DragEvent, player: Player) {
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', player.id)
    event.dataTransfer.setData('application/json', JSON.stringify(player))
  }
  emit('drag-start', player)
}

onMounted(async () => {
  loading.value = true
  try {
    const result = await playerApi.fetchPlayers(1, 100)
    players.value = result.items
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.opponent-sidebar {
  width: 196px;
  flex-shrink: 0;
  border-right: 1px solid var(--color-border);
  padding: 16px 12px;
  background: rgba(21, 22, 25, .72);
}

.opponent-list {
  margin-top: 12px;
  max-height: 650px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-right: 2px;
}

.opponent-card {
  width: 100%;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 8px;
  background: var(--color-bg-card);
  text-align: left;
  cursor: grab;
  transition: border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 140ms var(--ease-out);
}

.opponent-card-selected {
  border-color: rgba(124, 131, 247, .7);
  background: rgba(124, 131, 247, .08);
}

.opponent-card-selected {
  box-shadow: 0 0 0 1px rgb(59 130 246 / 35%);
}

.opponent-card:active {
  cursor: grabbing;
  transform: scale(0.98);
}

.drag-handle {
  color: #71717a;
  font-size: 11px;
  letter-spacing: -3px;
}

@media (max-width: 900px) {
  .opponent-sidebar {
    width: 100%;
    border-right: 0;
    border-bottom: 1px solid var(--color-border);
    padding: 12px;
  }

  .opponent-list {
    max-height: none;
    flex-direction: row;
    overflow-x: auto;
    padding-bottom: 3px;
  }

  .opponent-card {
    width: 150px;
    flex-shrink: 0;
  }
}

@media (hover: hover) and (pointer: fine) {
  .opponent-card:hover {
    border-color: var(--color-border-strong);
    background: var(--color-bg-hover);
  }
}
</style>
