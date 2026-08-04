<template>
  <div class="max-w-2xl mx-auto p-4 md:p-6">
    <div v-if="playerStore.loading" class="text-center py-10 text-[#8B8B9B]">加载中...</div>
    <div v-else-if="playerStore.current">
      <div class="flex items-center gap-4 mb-6">
        <button class="text-[#B8B8C4] hover:text-[#EDEDF2]" @click="$router.back()">← 返回</button>
        <div class="flex-1" />
        <n-button size="small" @click="$router.push(`/players/${playerStore.current.id}/edit`)">编辑</n-button>
        <n-popconfirm @positive-click="handleDelete">
          <template #trigger><n-button size="small" type="error" secondary>删除</n-button></template>
          确定删除该对手吗？
        </n-popconfirm>
      </div>

      <n-card>
        <div class="flex items-start gap-4">
          <div class="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-2xl font-bold text-primary flex-shrink-0">
            {{ getAvatarText(playerStore.current.name) }}
          </div>
          <div class="flex-1 min-w-0">
            <h2 class="text-xl font-bold mb-1">{{ playerStore.current.name }}</h2>
            <div v-if="playerStore.current.style" class="flex items-center gap-2">
              <n-tag :color="{ color: getStyleColor(playerStore.current.style) }" size="small">
                {{ getStyleLabel(playerStore.current.style) }}
              </n-tag>
            </div>
          </div>
        </div>

        <div class="mt-4">
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm font-medium text-[#B8B8C4]">公开共享</span>
            <n-switch :value="playerStore.current.isPublic" @update:value="togglePublic" />
          </div>
        </div>

        <div v-if="playerStore.current.note" class="mt-4 p-3 bg-[#111118] rounded-lg text-sm text-[#B8B8C4]">
          {{ playerStore.current.note }}
        </div>
      </n-card>

      <n-card class="mt-4" title="标签">
        <PlayerTagCloud :player-id="playerStore.current.id" :tags="playerStore.current.tags" @update="refresh" />
        <template #header-extra>
          <n-button size="small" quaternary @click="showTagManage = true">管理标签</n-button>
        </template>
      </n-card>

      <n-modal v-model:show="showTagManage" preset="card" title="标签管理" style="max-width: 560px" :bordered="false">
        <TagManagePanel />
      </n-modal>

      <n-card class="mt-4" title="关联牌谱">
        <div v-if="handRecordsLoading" class="py-6 text-center text-xs text-[#8B8B9B]">加载中...</div>
        <div v-else-if="handRecords.length" class="space-y-2">
          <button
            v-for="record in handRecords"
            :key="record.id"
            class="flex w-full items-center justify-between gap-3 rounded-lg border border-[#33334D] bg-[#181822] px-3 py-3 text-left hover:border-primary"
            @click="$router.push(`/hand-records/${record.id}`)"
          >
            <div>
              <div class="text-sm font-semibold">{{ formatCards(record.hand) }} · {{ record.position }}</div>
              <div class="mt-1 text-xs text-[#8B8B9B]">{{ formatDate(record.createdAt) }}</div>
            </div>
            <span class="text-xs text-primary">查看 →</span>
          </button>
        </div>
        <div v-else class="py-6 text-center text-xs text-[#8B8B9B]">还没有挂载到该对手的牌谱</div>
        <div class="mt-3 flex justify-end">
          <n-button
            size="small"
            type="primary"
            secondary
            @click="$router.push({ path: '/hand-records/new', query: { playerId: playerStore.current!.id } })"
          >
            新建关联牌谱
          </n-button>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NCard, NButton, NTag, NSwitch, NPopconfirm, NModal, useMessage } from 'naive-ui'
import { usePlayerStore } from '../stores/player'
import PlayerTagCloud from '../components/player/PlayerTagCloud.vue'
import TagManagePanel from '../components/tag/TagManagePanel.vue'
import { getAvatarText, getStyleColor, getStyleLabel } from '../utils'
import { fetchHandRecords, type HandRecord } from '../api/handRecord'

const route = useRoute()
const router = useRouter()
const playerStore = usePlayerStore()
const showTagManage = ref(false)
const message = useMessage()
const handRecords = ref<HandRecord[]>([])
const handRecordsLoading = ref(false)

async function loadHandRecords() {
  handRecordsLoading.value = true
  try {
    const result = await fetchHandRecords(1, 20, route.params.id as string)
    handRecords.value = result.items
  } catch {
    handRecords.value = []
  } finally {
    handRecordsLoading.value = false
  }
}

function formatCards(cards: string) {
  const suitMap: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  return cards.match(/.{2}/g)?.map((card) => card[0] + (suitMap[card[1]] || card[1])).join(' ') || cards
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
}

async function refresh() {
  await playerStore.fetchById(route.params.id as string)
}

async function togglePublic(value: boolean) {
  await playerStore.update(playerStore.current!.id, { isPublic: value })
  message.success(value ? '已设为公开' : '已设为私有')
}

async function handleDelete() {
  await playerStore.remove(playerStore.current!.id)
  message.success('已删除')
  router.push('/')
}

onMounted(async () => {
  await playerStore.fetchById(route.params.id as string)
  await loadHandRecords()
})
</script>
