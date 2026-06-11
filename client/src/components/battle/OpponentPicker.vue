<template>
  <n-modal :show="show" @update:show="$emit('close')">
    <n-card style="width: 560px; max-width: 94vw" closable @close="$emit('close')">
      <template #header>选择对手</template>

      <div class="grid gap-2 sm:grid-cols-2">
        <n-input v-model:value="keyword" clearable placeholder="搜索姓名或备注" />
        <n-select v-model:value="style" clearable placeholder="按风格筛选" :options="styleOptions" />
      </div>

      <div v-if="loading" class="py-10 text-center text-sm text-[#71717A]">正在加载对手库...</div>
      <div v-else-if="filteredPlayers.length" class="mt-4 max-h-[52vh] space-y-2 overflow-y-auto pr-1">
        <button
          v-for="player in filteredPlayers"
          :key="player.id"
          class="flex w-full items-center gap-3 rounded-lg border border-[#3F3F55] bg-[#252537] p-3 text-left transition-colors hover:border-blue-400 hover:bg-[#2A2A3E]"
          @click="$emit('select', player)"
        >
          <div class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/20 font-bold text-primary">
            {{ getAvatarText(player.name) }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-medium">{{ player.name }}</div>
            <div class="mt-1 truncate text-xs" :style="{ color: getStyleColor(player.style) }">
              {{ getStyleLabel(player.style) }} · {{ player.tags.length }} 个标签
            </div>
          </div>
        </button>
      </div>

      <div v-else class="py-10 text-center">
        <div class="text-sm text-[#A1A1AA]">{{ emptyMessage }}</div>
        <n-button class="mt-4" type="primary" secondary @click="$emit('create-player')">新建对手</n-button>
      </div>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { NButton, NCard, NInput, NModal, NSelect } from 'naive-ui'
import * as playerApi from '../../api/player'
import type { Player } from '../../api/player'
import { getAvatarText, getStyleColor, getStyleLabel } from '../../utils'

const props = defineProps<{
  show: boolean
  excludedPlayerIds: string[]
  currentPlayerId?: string
}>()

defineEmits<{
  close: []
  select: [player: Player]
  'create-player': []
}>()

const players = ref<Player[]>([])
const loading = ref(false)
const keyword = ref('')
const style = ref<string | null>(null)

const styleOptions = [
  { label: '紧凶 (TAG)', value: 'TAG' },
  { label: '松凶 (LAG)', value: 'LAG' },
  { label: '岩石', value: 'ROCK' },
  { label: '跟注站', value: 'CALLING_STATION' },
  { label: '疯狂型', value: 'MANIAC' },
  { label: '常规', value: 'REGULAR' },
]

const filteredPlayers = computed(() => {
  const normalizedKeyword = keyword.value.trim().toLowerCase()
  return players.value.filter((player) => {
    const isExcluded = props.excludedPlayerIds.includes(player.id) && player.id !== props.currentPlayerId
    const matchesStyle = !style.value || player.style === style.value
    const matchesKeyword = !normalizedKeyword
      || player.name.toLowerCase().includes(normalizedKeyword)
      || player.note?.toLowerCase().includes(normalizedKeyword)
    return !isExcluded && matchesStyle && matchesKeyword
  })
})

const emptyMessage = computed(() =>
  players.value.length ? '没有符合条件的可用对手' : '对手库还是空的'
)

async function loadPlayers() {
  loading.value = true
  try {
    const result = await playerApi.fetchPlayers(1, 100)
    players.value = result.items
  } finally {
    loading.value = false
  }
}

watch(() => props.show, (show) => {
  if (show) loadPlayers()
}, { immediate: true })
</script>
