<template>
  <div class="mt-3 rounded-lg border border-[--color-border] p-3">
    <div class="flex items-center justify-between gap-3">
      <div>
        <div class="text-xs font-medium text-[--color-text-muted]">参与对手</div>
        <p class="mt-1 text-xs text-[--color-text-muted]">点击桌面位置添加对手；可绑定对手库、记录底牌；最多 3 位。</p>
      </div>
      <n-button size="small" type="primary" secondary @click="showModal = true">配置座位</n-button>
    </div>

    <div v-if="modelValue.length" class="mt-3 space-y-2">
      <div v-for="(opponent, index) in modelValue" :key="opponent.id" class="rounded-lg border border-[--color-border] p-2.5">
        <div class="flex items-center gap-2">
          <span class="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{{ opponent.position }}</span>
          <n-select
            :value="opponent.playerId"
            :options="playerOptions"
            size="small"
            clearable
            filterable
            placeholder="绑定对手库（可选）"
            class="flex-1"
            @update:value="update(index, { playerId: $event, label: labelFor(index, $event) })"
          />
          <button class="text-xs text-[--color-danger]" @click="remove(index)">移除</button>
        </div>
        <div class="mt-2 flex items-center gap-2">
          <n-input
            :value="opponent.stack"
            size="small"
            placeholder="初始后手 (BB)"
            style="width: 130px"
            @update:value="update(index, { stack: $event })"
          />
          <CardSummaryZone
            class="flex-1"
            label="对手手牌"
            :cards="cardsFromString(opponent.holeCards)"
            placeholder="未录入（可选）"
            @edit="editingHoleId = opponent.id"
          />
        </div>
      </div>
    </div>
    <p v-else class="mt-3 text-xs text-[--color-text-muted]">当前为单对单牌局。</p>
  </div>

  <!-- 座位配置弹窗 -->
  <n-modal v-model:show="showModal" preset="card" title="配置对手座位" class="max-w-lg" :bordered="false">
    <p class="mb-4 text-sm text-[--color-text-muted]">在桌面上点击空位添加对手；蓝色座位代表你的位置。</p>
    <div class="poker-table" :class="{ 'table-six': tableSize === 6 }">
      <div class="table-felt">POKER TABLE</div>
      <button
        v-for="(position, index) in positions"
        :key="position"
        class="seat"
        :class="[`seat-${index}`, { 'seat-hero': position === heroPosition, 'seat-opponent': opponentAt(position), 'seat-empty': !opponentAt(position) && position !== heroPosition }]"
        :disabled="position === heroPosition"
        @click="selectSeat(position)"
      >
        <span>{{ position }}</span>
        <small v-if="position === heroPosition">我</small>
        <small v-else-if="opponentAt(position)">已选择</small>
        <small v-else>+ 添加</small>
      </button>
    </div>
  </n-modal>

  <!-- 对手底牌编辑弹窗 -->
  <CardPickerModal
    :show="!!editingHoleId"
    title="对手手牌"
    mode="hole"
    :max-cards="2"
    :cards="editingHoleCards"
    :used-cards="usedCardsExcept(editingHoleId)"
    @update:show="editingHoleId = null"
    @confirm="confirmHoleCards"
  />
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { NButton, NInput, NModal, NSelect } from 'naive-ui'
import CardSummaryZone from './CardSummaryZone.vue'
import CardPickerModal from './CardPickerModal.vue'
import * as playerApi from '../../api/player'

export interface HandParticipant {
  id: string
  playerId: string | null
  label: string
  position: string
  stack: string
  holeCards: string
}

const props = defineProps<{
  modelValue: HandParticipant[]
  heroPosition: string
  tableSize: 6 | 9
  heroCards?: string[]
  boardCards?: string[]
}>()

const emit = defineEmits<{ 'update:modelValue': [value: HandParticipant[]] }>()

const showModal = ref(false)
const editingHoleId = ref<string | null>(null)
const playerOptions = ref<{ label: string; value: string }[]>([])
const playerNameMap = ref<Map<string, string>>(new Map())

const positions = computed(() => props.tableSize === 6
  ? ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB']
  : ['UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'])

const editingHoleCards = computed(() => {
  const target = props.modelValue.find((p) => p.id === editingHoleId.value)
  return target ? cardsFromString(target.holeCards) : []
})

function cardsFromString(s: string | null | undefined): string[] {
  if (!s) return []
  return s.match(/.{2}/g) || []
}

function usedCardsExcept(exceptId: string | null): string[] {
  const used = [...(props.heroCards || []), ...(props.boardCards || [])]
  for (const p of props.modelValue) {
    if (p.id !== exceptId) used.push(...cardsFromString(p.holeCards))
  }
  return used
}

function opponentAt(position: string) {
  return props.modelValue.find((opponent) => opponent.position === position)
}

function selectSeat(position: string) {
  if (opponentAt(position) || props.modelValue.length >= 3) return
  emit('update:modelValue', [...props.modelValue, {
    id: crypto.randomUUID(), playerId: null, label: position, position, stack: '', holeCards: '',
  }])
}

function labelFor(index: number, playerId: string | null) {
  if (playerId && playerNameMap.value.has(playerId)) {
    return playerNameMap.value.get(playerId)!
  }
  return props.modelValue[index]?.position || ''
}

function update(index: number, patch: Partial<HandParticipant>) {
  emit('update:modelValue', props.modelValue.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
}

function remove(index: number) {
  emit('update:modelValue', props.modelValue.filter((_, itemIndex) => itemIndex !== index))
}

function confirmHoleCards(cards: string[]) {
  const index = props.modelValue.findIndex((p) => p.id === editingHoleId.value)
  if (index > -1) update(index, { holeCards: cards.join('') })
  editingHoleId.value = null
}

onMounted(async () => {
  const { items } = await playerApi.fetchPlayers(1, 100)
  playerOptions.value = items.map((p) => ({ label: p.name, value: p.id }))
  playerNameMap.value = new Map(items.map((p) => [p.id, p.name]))
})
</script>

<style scoped>
.poker-table { position: relative; height: 280px; max-width: 440px; margin: auto; }
.table-felt { position: absolute; inset: 60px 72px; display: grid; place-items: center; border: 3px solid #306d5a; border-radius: 48%; background: #173f35; color: #a7d7c6; font-size: 12px; letter-spacing: .12em; }
.seat { position: absolute; z-index: 1; width: 74px; min-height: 46px; transform: translate(-50%, -50%); border: 1px solid var(--color-border); border-radius: 8px; background: var(--color-bg-card); color: var(--color-text-primary); font-size: 12px; }
.seat small { display: block; margin-top: 2px; color: var(--color-text-muted); font-size: 10px; }
.seat-empty { border-style: dashed; color: var(--color-primary); }.seat-opponent { border-color: var(--color-primary); }.seat-hero { background: color-mix(in srgb, var(--color-primary) 15%, var(--color-bg-card)); }
.seat-0 { left: 10%; top: 50%; }.seat-1 { left: 18%; top: 22%; }.seat-2 { left: 38%; top: 8%; }.seat-3 { left: 62%; top: 8%; }.seat-4 { left: 82%; top: 22%; }.seat-5 { left: 90%; top: 50%; }.seat-6 { left: 82%; top: 78%; }.seat-7 { left: 62%; top: 92%; }.seat-8 { left: 38%; top: 92%; }
.table-six .seat-0 { left: 12%; top: 50%; }.table-six .seat-1 { left: 30%; top: 12%; }.table-six .seat-2 { left: 70%; top: 12%; }.table-six .seat-3 { left: 88%; top: 50%; }.table-six .seat-4 { left: 70%; top: 88%; }.table-six .seat-5 { left: 30%; top: 88%; }
@media (max-width: 480px) { .poker-table { transform: scale(.86); margin: -18px auto; } }
</style>
