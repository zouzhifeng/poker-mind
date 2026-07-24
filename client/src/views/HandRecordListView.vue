<template>
  <div class="max-w-5xl mx-auto p-4 md:p-6">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-xl font-bold">牌谱</h1>
      <n-button type="primary" @click="$router.push('/hand-records/new')">新建牌谱</n-button>
    </div>

    <div v-if="store.loading" class="text-center py-10 text-[--color-text-muted]">加载中...</div>

    <template v-else-if="store.list.length > 0">
      <div class="space-y-3">
        <div
          v-for="record in store.list"
          :key="record.id"
          class="group bg-[--color-bg-card] rounded-lg p-4 border border-[--color-border] cursor-pointer hover:border-[--color-text-muted] transition-colors"
          @click="$router.push(`/hand-records/${record.id}`)"
        >
          <div class="flex items-center justify-between gap-4">
            <div class="min-w-0">
              <span class="font-medium">{{ formatHand(record.hand) }}</span>
              <span class="text-[--color-text-muted] text-xs ml-2">{{ positionLabels[record.position] || record.position }}</span>
              <span v-if="record.result" class="text-xs ml-2 px-1.5 py-0.5 rounded"
                :class="resultClass(record.result)">{{ resultLabels[record.result] || record.result }}</span>
              <span v-if="record.player" class="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
                对手 · {{ record.player.name }}
              </span>
              <div class="mt-1 flex items-center justify-between gap-3">
                <div v-if="record.note" class="min-w-0 text-xs text-[--color-text-secondary] line-clamp-1">{{ record.note }}</div>
                <div class="text-xs text-[--color-text-muted] sm:hidden">{{ formatDate(record.createdAt) }}</div>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <div class="text-sm font-medium text-primary">底池 {{ formatAmount(record) }} BB</div>
              <div class="hidden text-xs text-[--color-text-muted] sm:block">{{ formatDate(record.createdAt) }}</div>
              <n-button
                size="tiny"
                secondary
                :type="previewRecordId === record.id ? 'primary' : 'default'"
                @click.stop="togglePreview(record.id)"
              >{{ previewRecordId === record.id ? '收起' : '预览' }}</n-button>
              <n-button
                size="tiny"
                type="primary"
                secondary
                class="font-medium"
                @click.stop="$router.push(`/hand-records/${record.id}/edit`)"
              >编辑</n-button>
              <n-popconfirm @positive-click="removeRecord(record.id)">
                <template #trigger>
                  <n-button size="tiny" type="error" secondary @click.stop>删除</n-button>
                </template>
                确定删除这条牌谱？此操作无法撤销。
              </n-popconfirm>
            </div>
          </div>
          <HandActionPreview
            v-if="previewRecordId === record.id"
            class="mt-4"
            :record="record"
            compact
            initially-open
            hide-trigger
            @close="previewRecordId = null"
          />
        </div>
      </div>
      <div class="flex justify-center mt-6">
        <n-pagination
          v-model:page="page"
          :page-size="20"
          :item-count="store.total"
          @update:page="loadPage"
        />
      </div>
    </template>

    <EmptyState v-else message="还没有牌谱记录" action-text="新建牌谱" @action="$router.push('/hand-records/new')" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { NButton, NPagination, NPopconfirm, useMessage } from 'naive-ui'
import { useHandRecordStore } from '../stores/handRecord'
import EmptyState from '../components/common/EmptyState.vue'
import HandActionPreview from '../components/hand/HandActionPreview.vue'
import { calculateHandPots } from '../utils/handAction'
import type { HandRecord } from '../api/handRecord'

const store = useHandRecordStore()
const page = ref(1)
const previewRecordId = ref<string | null>(null)
const message = useMessage()

const positionLabels: Record<string, string> = {
  UTG: 'UTG', 'UTG+1': 'UTG+1', MP: 'MP', LJ: 'LJ', HJ: 'HJ', CO: 'CO', BTN: 'BTN', SB: 'SB', BB: 'BB',
}

const resultLabels: Record<string, string> = { win: '胜', lose: '负', fold: '弃牌' }

function resultClass(result: string): string {
  const map: Record<string, string> = {
    win: 'bg-[--color-success]/15 text-[--color-success]',
    lose: 'bg-[--color-danger]/15 text-[--color-danger]',
    fold: 'bg-[--color-text-muted]/15 text-[--color-text-muted]',
  }
  return map[result] || ''
}

function formatHand(hand: string) {
  const suitMap: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  const parts = hand.match(/.{2}/g)
  return parts ? parts.map((p) => p[0] + (suitMap[p[1]] || p[1])).join(' ') : hand
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function formatAmount(record: HandRecord) {
  const timelines = Object.fromEntries(['preflop', 'flop', 'turn', 'river'].map((street) => [street, [
    ...record.streets.filter((action) => action.street === street).map((action) => ({ ...action, actor: 'hero', betSize: action.betSize || '' })),
    ...record.opponents.filter((action) => action.street === street).map((action) => ({ ...action, actor: action.participantId || 'opponent', betSize: action.betSize || '' })),
  ].sort((left, right) => left.order - right.order)]))
  const amount = calculateHandPots({
    tableSize: record.tableSize, smallBlind: record.smallBlind, bigBlind: record.bigBlind,
    hasAnte: record.hasAnte, ante: record.ante || '', position: record.position, participants: record.participants || [],
  }, timelines).total
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

function loadPage(p: number) {
  page.value = p
  previewRecordId.value = null
  store.fetchList(p)
}

function togglePreview(id: string) {
  previewRecordId.value = previewRecordId.value === id ? null : id
}

async function removeRecord(id: string) {
  try {
    await store.remove(id)
    message.success('牌谱已删除')
    if (!store.list.length && page.value > 1) loadPage(page.value - 1)
  } catch {
    message.error('删除失败，请稍后重试')
  }
}

onMounted(() => { store.fetchList() })
</script>
