<template>
  <div class="max-w-4xl mx-auto p-4 md:p-6">
    <div v-if="store.loading" class="text-center py-10 text-[--color-text-muted]">加载中...</div>

    <template v-else-if="store.current">
      <div class="flex items-center gap-4 mb-6">
        <button class="text-[--color-text-secondary] hover:text-[--color-text-primary]" @click="$router.back()">← 返回</button>
        <div class="flex-1" />
        <n-button size="small" @click="$router.push(`/hand-records/${store.current!.id}/edit`)">编辑</n-button>
        <n-popconfirm @positive-click="handleDelete">
          <template #trigger><n-button size="small" type="error" secondary>删除</n-button></template>
          确定删除该牌谱？
        </n-popconfirm>
      </div>

      <h1 class="text-xl font-bold mb-2">{{ formatHand(store.current.hand) }} · {{ positionLabels[store.current.position] }}</h1>
      <p class="mb-4 text-sm text-[--color-text-secondary]">
        {{ store.current.tableSize }}-max · 盲注 {{ store.current.smallBlind }}/{{ store.current.bigBlind }}<span v-if="store.current.hasAnte"> · Ante {{ store.current.ante }}</span>
        <span v-if="store.current.heroStack"> · 我的初始后手 {{ store.current.heroStack }} BB</span>
      </p>
      <button
        v-if="store.current.player"
        class="mb-4 rounded-full bg-primary/10 px-3 py-1 text-xs text-primary hover:bg-primary/20"
        @click="$router.push(`/players/${store.current!.player!.id}`)"
      >
        归属对手 · {{ store.current.player.name }}
      </button>

      <div v-if="participants.length" class="mb-4 text-sm text-[--color-text-secondary]">
        对手：<span v-for="(participant, index) in participants" :key="participant.id">{{ index ? ' · ' : '' }}{{ positionLabels[participant.position] || participant.position }}<template v-if="participant.holeCards"> {{ formatHand(participant.holeCards) }}</template><template v-if="participant.stack">（初始后手 {{ participant.stack }} BB）</template></span>
      </div>

      <HandActionPreview class="mb-4" :record="store.current" />

      <AiHandReview v-if="authStore.hasPermission('feature:ai-analysis')" :hand-record-id="store.current.id" />

      <n-card class="mb-4">
        <div class="space-y-4">
          <div v-for="street in ['preflop', 'flop', 'turn', 'river']" :key="street">
            <div class="flex items-center gap-2 text-xs font-medium text-[--color-text-muted] mb-1">
              {{ streetLabels[street] }}
              <span v-if="street === 'flop' && store.current.flop" class="text-[--color-text-secondary]">· {{ formatBoard(store.current.flop) }}</span>
              <span v-if="street === 'turn' && store.current.turn" class="text-[--color-text-secondary]">· {{ cardDisplay(store.current.turn) }}</span>
              <span v-if="street === 'river' && store.current.river" class="text-[--color-text-secondary]">· {{ cardDisplay(store.current.river) }}</span>
            </div>

            <div v-if="getStreetTimeline(street).length" class="flex flex-wrap items-center gap-1.5 text-sm">
              <template v-for="(action, index) in getStreetTimeline(street)" :key="action.id">
                <span v-if="index" class="text-[--color-text-muted]">→</span>
                <span class="rounded bg-[--color-bg] px-2 py-1 text-[--color-text-secondary]">
                  <span class="font-medium text-[--color-text-primary]">{{ action.actor === 'hero' ? '我' : actorLabel(action.actor) }}</span>
                  {{ getHandActionLabel(action.action, getStreetTimeline(street).slice(0, index)) }}
                  <span v-if="action.betSize" class="text-xs text-[--color-text-muted]">{{ action.betSize }} BB</span>
                </span>
              </template>
            </div>
            <div v-else class="text-xs text-[--color-text-muted]">—</div>
          </div>
        </div>
      </n-card>

      <n-card v-if="effectiveResult" class="mb-4" title="对局结果" size="small">
        <div class="text-xs">
          结果:
          <span class="px-1.5 py-0.5 rounded" :class="resultClass">{{ resultLabels[effectiveResult] || effectiveResult }}</span>
          <span v-if="autoResult" class="ml-2 text-[--color-text-muted]">（自动判定）</span>
        </div>
        <p v-if="autoResult" class="mt-1 text-xs text-[--color-text-muted]">{{ autoResult.detail }}</p>
      </n-card>

      <n-card v-if="store.current.note" class="mb-4" title="主观感受" size="small">
        <p class="text-sm text-[--color-text-secondary] whitespace-pre-wrap">{{ store.current.note }}</p>
      </n-card>

      <HandMdExporter
        :hand="store.current.hand"
        :position="store.current.position"
        :table-size="store.current.tableSize"
        :small-blind="store.current.smallBlind"
        :big-blind="store.current.bigBlind"
        :has-ante="store.current.hasAnte"
        :ante="store.current.ante"
        :hero-stack="store.current.heroStack"
        :flop="store.current.flop"
        :turn="store.current.turn"
        :river="store.current.river"
        :result="store.current.result"
        :note="store.current.note"
        :streets="store.current.streets"
        :opponents="store.current.opponents"
        :participants="participants"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NCard, NButton, NPopconfirm, useMessage } from 'naive-ui'
import { useHandRecordStore } from '../stores/handRecord'
import { useAuthStore } from '../stores/auth'
import HandMdExporter from '../components/hand/HandMdExporter.vue'
import HandActionPreview from '../components/hand/HandActionPreview.vue'
import AiHandReview from '../components/hand/AiHandReview.vue'
import { getHandActionLabel } from '../utils/handAction'
import { autoCompareHands, type HandResult } from '../utils/handEvaluator'

const route = useRoute()
const router = useRouter()
const store = useHandRecordStore()
const msg = useMessage()
const authStore = useAuthStore()

const streetLabels: Record<string, string> = { preflop: '翻前', flop: '翻牌', turn: '转牌', river: '河牌' }
const positionLabels: Record<string, string> = {
  UTG: 'UTG', 'UTG+1': 'UTG+1', MP: 'MP', LJ: 'LJ', HJ: 'HJ', CO: 'CO', BTN: 'BTN', SB: 'SB', BB: 'BB',
}
const resultLabels: Record<string, string> = { win: '胜', lose: '负', fold: '弃牌', tie: '平局' }
const participants = computed(() => store.current?.participants || [])

const resultClass = computed(() => {
  const r = effectiveResult.value
  const map: Record<string, string> = {
    win: 'bg-[--color-success]/15 text-[--color-success]',
    lose: 'bg-[--color-danger]/15 text-[--color-danger]',
    fold: 'bg-[--color-text-muted]/15 text-[--color-text-muted]',
  }
  return r ? map[r] || '' : ''
})

const autoResult = computed<HandResult | null>(() => {
  const rec = store.current
  if (!rec || rec.result) return null
  const heroHand = rec.hand
  const community = (rec.flop || '') + (rec.turn || '') + (rec.river || '')
  if (!community || community.length < 6) return null

  // 找出行动线中已弃牌的对手，排除出比较
  const foldedActorIds = new Set(
    rec.opponents.filter((o) => o.action === 'fold' && o.participantId).map((o) => o.participantId!)
  )
  // 如果 hero 自己弃牌了，不比较
  if (rec.streets.some((s) => s.action === 'fold')) return null

  const ops = participants.value
    .filter((p) => p.holeCards && !foldedActorIds.has(p.id))
    .map((p) => ({ name: p.player?.name || p.label, holeCards: p.holeCards! }))
  if (ops.length === 0) return null
  try {
    return autoCompareHands(heroHand, community, ops)
  } catch {
    return null
  }
})

const effectiveResult = computed(() => {
  return store.current?.result || autoResult.value?.result || null
})

function getStreetTimeline(street: string) {
  if (!store.current) return []
  return [
    ...store.current.streets
      .filter((action) => action.street === street)
      .map((action) => ({ ...action, actor: 'hero' as const })),
    ...store.current.opponents
      .filter((action) => action.street === street)
      .map((action) => ({ ...action, actor: action.participantId || 'opponent' })),
  ].sort((a, b) => a.order - b.order)
}

function actorLabel(actor: string) {
  return participants.value.find((participant) => participant.id === actor)?.position || '对手'
}

function formatHand(hand: string) {
  const suitMap: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  const parts = hand.match(/.{2}/g)
  return parts ? parts.map((p) => p[0] + (suitMap[p[1]] || p[1])).join(' ') : hand
}

function formatBoard(board: string) {
  return formatHand(board)
}

function cardDisplay(card: string) {
  return formatHand(card)
}

async function handleDelete() {
  if (!store.current) return
  await store.remove(store.current.id)
  msg.success('已删除')
  router.push('/hand-records')
}

onMounted(async () => {
  await store.fetchById(route.params.id as string)
})
</script>
