<template>
  <aside class="history-panel">
    <div class="flex items-start justify-between gap-3 border-b border-[#33334D] px-4 py-4">
      <div class="min-w-0">
        <div class="text-xs text-[#8B8B9B]">历史对局</div>
        <h2 class="mt-1 truncate text-sm font-semibold text-[#EDEDF2]">{{ player.name }}</h2>
        <p v-if="!loading" class="mt-1 text-[11px] text-[#8B8B9B]">共 {{ total }} 手牌谱</p>
      </div>
      <button class="history-close" aria-label="关闭历史对局" @click="$emit('close')">×</button>
    </div>

    <div v-if="loading" class="px-4 py-10 text-center text-xs text-[#8B8B9B]">正在加载牌谱...</div>
    <div v-else-if="records.length" class="history-list">
      <article
        v-for="record in records"
        :key="record.id"
        class="history-card"
      >
        <button class="history-summary" type="button" @click="togglePreview(record.id)">
          <div class="flex items-center justify-between gap-2">
            <strong class="text-sm text-[#EDEDF2]">{{ formatCards(record.hand) }}</strong>
            <span v-if="record.result" class="result-badge" :class="`result-${record.result}`">
              {{ resultLabels[record.result] || record.result }}
            </span>
          </div>
          <div class="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#8B8B9B]">
            <span>{{ record.position }} · {{ record.tableSize }} 人桌</span>
            <span>{{ formatDate(record.createdAt) }}</span>
          </div>
          <div v-if="record.flop" class="mt-2 text-left text-xs text-[#B8B8C4]">
            公共牌 {{ formatCards([record.flop, record.turn, record.river].filter(Boolean).join('')) }}
          </div>
          <p v-if="record.note" class="mt-2 line-clamp-2 text-left text-xs leading-5 text-[#B8B8C4]">
            {{ record.note }}
          </p>
        </button>

        <div class="history-actions">
          <button class="preview-button" type="button" @click="togglePreview(record.id)">
            <span>{{ previewRecordId === record.id ? '■' : '▶' }}</span>
            {{ previewRecordId === record.id ? '收起预览' : '预览牌谱' }}
          </button>
          <button class="detail-button" type="button" @click="router.push(`/hand-records/${record.id}`)">
            查看详情
          </button>
        </div>

        <HandActionPreview
          v-if="previewRecordId === record.id"
          class="history-preview"
          :record="record"
          compact
          initially-open
          hide-trigger
          @close="previewRecordId = null"
        />
      </article>
    </div>
    <div v-else class="px-5 py-10 text-center">
      <div class="text-2xl opacity-50">♠</div>
      <p class="mt-3 text-xs text-[#8B8B9B]">还没有挂载到该对手的牌谱</p>
      <n-button class="mt-4" size="small" type="primary" secondary @click="createRecord">
        新建关联牌谱
      </n-button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { NButton } from 'naive-ui'
import type { Player } from '../../api/player'
import type { HandRecord } from '../../api/handRecord'
import { fetchHandRecords } from '../../api/handRecord'
import HandActionPreview from '../hand/HandActionPreview.vue'

const props = defineProps<{ player: Player }>()
defineEmits<{ close: [] }>()
const router = useRouter()
const records = ref<HandRecord[]>([])
const total = ref(0)
const loading = ref(false)
const previewRecordId = ref<string | null>(null)
const resultLabels: Record<string, string> = { win: '胜', lose: '负', fold: '弃牌' }

async function load() {
  previewRecordId.value = null
  loading.value = true
  try {
    const result = await fetchHandRecords(1, 20, props.player.id)
    records.value = result.items
    total.value = result.total
  } finally {
    loading.value = false
  }
}

function togglePreview(id: string) {
  previewRecordId.value = previewRecordId.value === id ? null : id
}

function formatCards(cards: string) {
  const suitMap: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  return cards.match(/.{2}/g)?.map((card) => card[0] + (suitMap[card[1]] || card[1])).join(' ') || cards
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })
}

function createRecord() {
  router.push({ path: '/hand-records/new', query: { playerId: props.player.id } })
}

watch(() => props.player.id, load)
onMounted(load)
</script>

<style scoped>
.history-panel {
  width: 380px;
  flex-shrink: 0;
  border-left: 1px solid var(--color-border);
  background: rgba(15, 16, 19, .78);
}

.history-close {
  display: grid;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  color: #b8b8c4;
  font-size: 20px;
}

.history-list { max-height: 650px; overflow-y: auto; padding: 10px; }
.history-card { width: 100%; overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg-card); box-shadow: var(--shadow-card); transition: border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 140ms var(--ease-out); }
.history-card + .history-card { margin-top: 8px; }
.history-summary { display: block; width: 100%; padding: 11px 11px 8px; text-align: left; }
.history-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-top: 1px solid rgb(184 184 196 / 10%); padding: 8px 11px; }
.preview-button, .detail-button { border-radius: 7px; padding: 5px 8px; font-size: 10px; font-weight: 700; }
.preview-button { background: rgb(107 165 247 / 13%); color: #9fc3ff; }
.preview-button span { margin-right: 3px; font-size: 8px; }
.detail-button { color: #8b8b9b; }
.history-preview { margin: 2px 8px 9px; border-radius: 10px; }
.result-badge { border-radius: 9999px; padding: 2px 7px; font-size: 10px; }
.result-win { background: rgb(52 211 153 / 14%); color: #34d399; }
.result-lose { background: rgb(248 113 113 / 14%); color: #f87171; }
.result-fold { background: rgb(139 139 155 / 14%); color: #8b8b9b; }

@media (max-width: 900px) {
  .history-panel {
    position: fixed;
    inset: auto 8px 8px 8px;
    z-index: 30;
    width: auto;
    max-height: min(70vh, 620px);
    overflow: hidden;
    border: 1px solid var(--color-border-strong);
    border-radius: 12px;
    background: var(--color-bg-modal);
    box-shadow: var(--shadow-overlay);
  }
  .history-list { max-height: calc(min(70vh, 620px) - 76px); }
}

@media (hover: hover) and (pointer: fine) {
  .history-close:hover { background: var(--color-bg-hover); color: white; }
  .history-card:hover { border-color: var(--color-border-strong); background: var(--color-bg-hover); }
  .preview-button:hover { background: rgb(107 165 247 / 24%); color: white; }
  .detail-button:hover { background: rgb(184 184 196 / 8%); color: #ededf2; }
}
</style>
