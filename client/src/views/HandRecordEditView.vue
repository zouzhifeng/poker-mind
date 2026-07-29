<template>
  <div ref="formContainerRef" class="max-w-6xl mx-auto p-4 md:p-6">
    <button class="text-[--color-text-secondary] hover:text-[--color-text-primary] mb-4" @click="$router.back()">← 返回</button>
    <h1 class="text-xl font-bold mb-6">编辑牌谱</h1>

    <div v-if="loading" class="text-center py-10 text-[--color-text-muted]">加载中...</div>

    <div v-else class="space-y-5">
      <section class="validation-section" :class="{ 'is-invalid': cardsSectionInvalid }">
        <n-card size="small" title="手牌与公共牌">
        <div class="card-summary-layout">
          <CardSummaryZone
            data-validation-key="hand"
            label="你的手牌"
            :cards="handCards"
            :invalid="errorKey === 'hand'"
            placeholder="点击选择两张手牌（必选）"
            @edit="pickerTarget = 'hand'"
          />
          <CardSummaryZone
            data-validation-key="board"
            label="公共牌"
            :cards="boardCards"
            :segments="boardSegments"
            :invalid="errorKey === 'board'"
            placeholder="点击录入公共牌（可选，最多 5 张）"
            @edit="pickerTarget = 'board'"
          />
        </div>
        </n-card>
      </section>

      <section class="validation-section" :class="{ 'is-invalid': gameInfoInvalid }">
        <n-card size="small" title="对局信息">
        <div class="grid grid-cols-2 gap-3 mb-3">
          <div>
            <div class="text-xs font-medium text-[--color-text-muted] mb-1">桌型</div>
            <n-select v-model:value="tableSize" :options="tableSizeOptions" />
          </div>
          <div class="flex items-end pb-2">
            <n-switch v-model:value="hasAnte">带 Ante</n-switch>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-3 mb-3">
          <div data-validation-key="smallBlind"><div class="text-xs font-medium text-[--color-text-muted] mb-1">小盲</div><n-input v-model:value="smallBlind" :status="errorKey === 'smallBlind' ? 'error' : undefined" placeholder="0.5" /></div>
          <div data-validation-key="bigBlind"><div class="text-xs font-medium text-[--color-text-muted] mb-1">大盲</div><n-input v-model:value="bigBlind" :status="errorKey === 'bigBlind' ? 'error' : undefined" placeholder="1" /></div>
          <div v-if="hasAnte" data-validation-key="ante"><div class="text-xs font-medium text-[--color-text-muted] mb-1">Ante</div><n-input v-model:value="ante" :status="errorKey === 'ante' ? 'error' : undefined" placeholder="0.5" /></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <div class="text-xs font-medium text-[--color-text-muted] mb-1">你的位置</div>
            <n-select v-model:value="position" :options="positionOptions" />
          </div>
          <div>
            <div class="text-xs font-medium text-[--color-text-muted] mb-1">结果</div>
            <n-select v-model:value="result" :options="resultOptions" clearable placeholder="可选" />
          </div>
        </div>
        <div class="mt-3" data-validation-key="heroStack">
          <div class="text-xs font-medium text-[--color-text-muted] mb-1">我的初始后手</div>
          <n-input v-model:value="heroStack" :status="errorKey === 'heroStack' ? 'error' : undefined" placeholder="例如 100" size="small"><template #suffix>BB</template></n-input>
        </div>
        <div data-validation-key="participants">
          <HandParticipantsEditor v-model="participants" :hero-position="position" :table-size="tableSize" :hero-cards="handCards" :board-cards="boardCards" />
        </div>
        </n-card>
      </section>

      <section data-validation-key="actions" class="validation-section" :class="{ 'is-invalid': errorKey === 'actions' }">
        <n-card size="small" title="行动线">
        <div class="space-y-3">
          <div v-for="street in visibleStreets" :key="street.key" class="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
            <StreetEditor
              v-model="streetTimelines[street.key]"
              :street="street.key"
              :opponents="participants"
              :hero-position="position"
              :inactive-actors="inactiveActorsBeforeStreet(street.key)"
            />
            <StreetPotDisplay
              :street="street.key"
              :table-size="tableSize"
              :small-blind="smallBlind"
              :big-blind="bigBlind"
              :has-ante="hasAnte"
              :ante="ante"
              :position="position"
              :participants="participants"
              :timelines="streetTimelines"
            />
          </div>
        </div>
        </n-card>
      </section>

      <n-card size="small" title="主观感受">
        <n-input v-model:value="note" type="textarea" placeholder="对手的行为模式、自己的决策反思..." rows="3" />
      </n-card>

      <div class="flex gap-3 justify-end">
        <n-button @click="$router.back()">取消</n-button>
        <n-button type="primary" :loading="saving" @click="save">保存修改</n-button>
      </div>
    </div>

    <!-- 牌面选择弹窗 -->
    <CardPickerModal
      :show="pickerTarget === 'hand'"
      title="你的手牌"
      mode="hole"
      :max-cards="2"
      :cards="handCards"
      :used-cards="usedCardsForPicker('hand')"
      @update:show="pickerTarget = null"
      @confirm="(cards) => { handCards = cards; pickerTarget = null }"
    />
    <CardPickerModal
      :show="pickerTarget === 'board'"
      title="公共牌"
      mode="board"
      :max-cards="5"
      :cards="boardCards"
      :used-cards="usedCardsForPicker('board')"
      @update:show="pickerTarget = null"
      @confirm="confirmBoard"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NCard, NSelect, NInput, NButton, NSwitch, useMessage } from 'naive-ui'
import CardSummaryZone from '../components/hand/CardSummaryZone.vue'
import CardPickerModal from '../components/hand/CardPickerModal.vue'
import StreetPotDisplay from '../components/hand/StreetPotDisplay.vue'
import StreetEditor, { type StreetTimelineAction } from '../components/hand/StreetEditor.vue'
import HandParticipantsEditor, { type HandParticipant } from '../components/hand/HandParticipantsEditor.vue'
import { validateHandTimelines } from '../utils/handAction'
import { useFormErrorFocus } from '../composables/useFormErrorFocus'
import { useHandRecordStore } from '../stores/handRecord'

const route = useRoute()
const router = useRouter()
const store = useHandRecordStore()
const message = useMessage()

const loading = ref(true)
const saving = ref(false)
const { formContainerRef, errorKey, focusError, clearError } = useFormErrorFocus()

const handCards = ref<string[]>([])
const boardCards = ref<string[]>([])
const pickerTarget = ref<'hand' | 'board' | null>(null)
const position = ref('BTN')
const tableSize = ref<6 | 9>(9)
const smallBlind = ref('0.5')
const bigBlind = ref('1')
const hasAnte = ref(false)
const ante = ref('')
const heroStack = ref('')
const result = ref('')
const note = ref('')
const participants = ref<HandParticipant[]>([])

const flopCards = computed(() => boardCards.value.slice(0, 3))
const turnCards = computed(() => boardCards.value.slice(3, 4))
const riverCards = computed(() => boardCards.value.slice(4, 5))

const boardSegments = computed(() => [
  { label: '翻牌', cards: flopCards.value },
  { label: '转牌', cards: turnCards.value },
  { label: '河牌', cards: riverCards.value },
])
const cardsSectionInvalid = computed(() => errorKey.value === 'hand' || errorKey.value === 'board')
const gameInfoInvalid = computed(() => ['smallBlind', 'bigBlind', 'ante', 'heroStack', 'participants'].includes(errorKey.value || ''))

const streets = [
  { key: 'preflop' as const },
  { key: 'flop' as const },
  { key: 'turn' as const },
  { key: 'river' as const },
]

const visibleStreets = computed(() => {
  const folded = new Set<string>()
  const opponentIds = participants.value.length
    ? participants.value.map((participant) => participant.id)
    : [...new Set(Object.values(streetTimelines).flat().filter((action) => action.actor !== 'hero').map((action) => action.actor))]

  for (const [index, street] of streets.entries()) {
    for (const action of streetTimelines[street.key]) {
      if (action.action === 'fold') folded.add(action.actor)
      if (action.actor === 'hero' && action.action === 'fold') return streets.slice(0, index + 1)
    }
    if (opponentIds.length && opponentIds.every((id) => folded.has(id))) return streets.slice(0, index + 1)
  }
  return streets
})

const streetTimelines = reactive<Record<string, StreetTimelineAction[]>>({
  preflop: [],
  flop: [],
  turn: [],
  river: [],
})

const sixMaxPositions = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB']
const nineMaxPositions = ['UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB']
const positionOptions = computed(() => (tableSize.value === 6 ? sixMaxPositions : nineMaxPositions).map((value) => ({ label: value, value })))

const resultOptions = [
  { label: '胜出', value: 'win' },
  { label: '落败', value: 'lose' },
  { label: '弃牌', value: 'fold' },
]

const tableSizeOptions = [{ label: '6-max', value: 6 }, { label: '9-max', value: 9 }]

watch(tableSize, () => normalizePositions())
watch(hasAnte, (enabled) => {
  if (enabled && !ante.value.trim()) ante.value = '0.5'
})
watch(handCards, () => clearError('hand'), { deep: true })
watch(boardCards, () => clearError('board'), { deep: true })
watch([smallBlind, bigBlind, ante, heroStack], () => {
  if (['smallBlind', 'bigBlind', 'ante', 'heroStack'].includes(errorKey.value || '')) clearError()
})
watch(participants, () => clearError('participants'), { deep: true })
watch(streetTimelines, () => clearError('actions'), { deep: true })

function normalizePositions() {
  const allowed = tableSize.value === 6 ? sixMaxPositions : nineMaxPositions
  if (!allowed.includes(position.value)) position.value = allowed[0]
  const used = new Set([position.value])
  participants.value = participants.value.map((participant) => {
    const nextPosition = allowed.includes(participant.position) && !used.has(participant.position)
      ? participant.position
      : allowed.find((candidate) => !used.has(candidate)) || participant.position
    used.add(nextPosition)
    return { ...participant, position: nextPosition }
  })
}

function splitCards(s: string | null): string[] {
  if (!s) return []
  const parts = s.match(/.{2}/g)
  return parts || []
}

function usedCardsForPicker(target: 'hand' | 'board'): string[] {
  const used: string[] = []
  if (target !== 'hand') used.push(...handCards.value)
  if (target !== 'board') used.push(...boardCards.value)
  for (const p of participants.value) {
    if (p.holeCards) used.push(...(p.holeCards.match(/.{2}/g) || []))
  }
  return used
}

function confirmBoard(cards: string[]) {
  boardCards.value = cards
  pickerTarget.value = null
}

onMounted(async () => {
  const record = await store.fetchById(route.params.id as string)
  if (!record) { router.push('/hand-records'); return }

  handCards.value = splitCards(record.hand)
  boardCards.value = [
    ...splitCards(record.flop),
    ...splitCards(record.turn),
    ...splitCards(record.river),
  ]
  position.value = record.position || 'BTN'
  tableSize.value = record.tableSize || 9
  smallBlind.value = record.smallBlind || '0.5'
  bigBlind.value = record.bigBlind || '1'
  hasAnte.value = record.hasAnte || false
  ante.value = record.ante || ''
  heroStack.value = record.heroStack || ''
  result.value = record.result || ''
  note.value = record.note || ''

  participants.value = (record.participants || []).map((participant) => ({
    id: participant.id,
    playerId: participant.playerId || null,
    label: participant.label,
    position: participant.position,
    stack: participant.stack || '',
    holeCards: participant.holeCards || '',
  }))
  const allActions: { street: string; action: string; betSize?: string; actor: string; order: number }[] = []

  for (const st of record.streets) {
    allActions.push({ street: st.street, action: st.action, betSize: st.betSize || undefined, actor: 'hero', order: st.order })
  }
  for (const op of record.opponents) {
    allActions.push({ street: op.street, action: op.action, betSize: op.betSize || undefined, actor: op.participantId || 'opponent', order: op.order })
  }
  allActions.sort((a, b) => {
    const streetOrder = ['preflop', 'flop', 'turn', 'river']
    const streetDifference = streetOrder.indexOf(a.street) - streetOrder.indexOf(b.street)
    return streetDifference || a.order - b.order
  })

  for (const street of ['preflop', 'flop', 'turn', 'river'] as const) {
    streetTimelines[street] = allActions
      .filter((a) => a.street === street)
      .map((a) => ({ action: a.action, betSize: a.betSize || '', actor: a.actor }))
  }

  loading.value = false
})

async function save() {
  clearError()
  if (handCards.value.length !== 2) { await showValidationError('hand', '请选择两张手牌'); return }
  if (flopCards.value.length > 0 && flopCards.value.length !== 3) {
    await showValidationError('board', '翻牌需要选择三张牌')
    return
  }
  if (turnCards.value.length > 0 && flopCards.value.length !== 3) {
    await showValidationError('board', '请先完成三张翻牌')
    return
  }
  if (riverCards.value.length > 0 && (flopCards.value.length !== 3 || turnCards.value.length !== 1)) {
    await showValidationError('board', '请先完成翻牌和转牌')
    return
  }
  if (!isPositiveNumber(smallBlind.value)) {
    await showValidationError('smallBlind', '请输入有效的小盲金额')
    return
  }
  if (!isPositiveNumber(bigBlind.value)) {
    await showValidationError('bigBlind', '请输入有效的大盲金额')
    return
  }
  if (hasAnte.value && !isPositiveNumber(ante.value)) {
    await showValidationError('ante', '启用 Ante 后请输入有效金额')
    return
  }
  if (heroStack.value && !isPositiveNumber(heroStack.value)) {
    await showValidationError('heroStack', '初始后手必须是大于 0 的数字')
    return
  }
  const actionError = validateHandTimelines(streetTimelines)
  if (actionError) { await showValidationError('actions', actionError); return }
  const participantError = validateParticipants()
  if (participantError) { await showValidationError('participants', participantError); return }
  saving.value = true
  try {
    const streetsPayload: { street: string; action: string; betSize?: string; order: number }[] = []
    const opponentsPayload: { street: string; action: string; betSize?: string; order: number; participantId?: string }[] = []

    for (const [street, timeline] of Object.entries(streetTimelines)) {
      timeline.forEach((item, index) => {
        const action = { street, action: item.action, betSize: item.betSize || undefined, order: index + 1 }
        if (item.actor === 'hero') streetsPayload.push(action)
        else opponentsPayload.push({ ...action, participantId: item.actor === 'opponent' ? undefined : item.actor })
      })
    }

    await store.update(route.params.id as string, {
      hand: handCards.value.join(''),
      position: position.value,
      tableSize: tableSize.value,
      smallBlind: smallBlind.value,
      bigBlind: bigBlind.value,
      hasAnte: hasAnte.value,
      ante: hasAnte.value ? ante.value || undefined : undefined,
      heroStack: heroStack.value || undefined,
      flop: flopCards.value.join('') || undefined,
      turn: turnCards.value.join('') || undefined,
      river: riverCards.value.join('') || undefined,
      result: result.value || undefined,
      note: note.value || undefined,
      streets: streetsPayload,
      opponents: opponentsPayload,
      participants: participants.value.map((participant, index) => ({ ...participant, order: index + 1 })),
    })
    message.success('牌谱已更新')
    router.push(`/hand-records/${route.params.id}`)
  } catch (err: any) {
    message.error(err.response?.data?.error || '保存失败')
  } finally {
    saving.value = false
  }
}

function isPositiveNumber(value: string) {
  const parsed = Number(value)
  return value.trim() !== '' && Number.isFinite(parsed) && parsed > 0
}

async function showValidationError(key: string, text: string) {
  message.warning(text)
  await focusError(key)
}

function validateParticipants() {
  const positions = [position.value, ...participants.value.map((participant) => participant.position)]
  if (new Set(positions).size !== positions.length) return '我和每位对手的位置不能重复'
  const participantIds = new Set(participants.value.map((participant) => participant.id))
  for (const timeline of Object.values(streetTimelines)) {
    if (participants.value.length && timeline.some((action) => action.actor === 'opponent')) {
      return '请为每一笔“待指定位置”的旧对手动作选择对应位置'
    }
    if (timeline.some((action) => action.actor !== 'hero' && action.actor !== 'opponent' && !participantIds.has(action.actor))) {
      return '有动作关联的对手已被移除，请先删除或重新指定该动作'
    }
  }
  return null
}

function inactiveActorsBeforeStreet(street: string) {
  const inactive = new Set<string>()
  for (const key of ['preflop', 'flop', 'turn', 'river']) {
    if (key === street) break
    streetTimelines[key].forEach((action) => {
      if (['fold', 'all-in', 'allin'].includes(action.action)) inactive.add(action.actor)
    })
  }
  return [...inactive]
}
</script>

<style scoped>
.card-summary-layout {
  display: grid;
  grid-template-columns: minmax(280px, 360px) minmax(360px, 520px);
  justify-content: start;
  gap: 12px;
}

.validation-section {
  border-radius: 11px;
  transition: box-shadow 140ms var(--ease-out);
}

.validation-section.is-invalid {
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-danger) 72%, transparent);
}

@media (max-width: 900px) {
  .card-summary-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
