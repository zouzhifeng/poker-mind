<template>
  <div class="card-builder">
    <div class="builder-heading">
      <div>
        <div class="text-lg font-semibold">牌面构建</div>
        <p class="mt-1 text-sm text-[--color-text-muted]">点击牌或将牌拖到对应牌槽；已放置的牌可拖动调整，点击即可移除。</p>
      </div>
      <button class="clear-button" type="button" @click="clearAll">清空牌面</button>
    </div>

    <div class="builder-layout">
      <section class="card-library" aria-label="完整牌库">
        <div class="library-title">完整牌库</div>
        <div class="suit-columns">
          <div v-for="suit in suits" :key="suit.code" class="suit-column">
            <div class="suit-header" :style="{ color: suit.color }">{{ suit.symbol }}</div>
            <button
              v-for="rank in ranks"
              :key="`${rank}${suit.code}`"
              class="library-card"
              :class="{ 'is-used': isUsed(`${rank}${suit.code}`) }"
              :style="{ color: suit.color }"
              :disabled="isUsed(`${rank}${suit.code}`)"
              :draggable="!isUsed(`${rank}${suit.code}`)"
              type="button"
              @click="placeCard(`${rank}${suit.code}`)"
              @dragstart="startDrag($event, `${rank}${suit.code}`)"
            >
              <span>{{ rank }}</span><span class="card-suit">{{ suit.symbol }}</span>
            </button>
          </div>
        </div>
      </section>

      <section class="board-targets">
        <div class="target-intro">
          <span class="target-dot" />
          当前放置到：<strong>{{ activeTargetLabel }}</strong>
        </div>

        <div class="all-card-zones">
          <CardDropZone
            label="你的手牌"
            target="hand"
            :cards="hand"
            :max-cards="2"
            :active="activeTarget === 'hand'"
            @activate="activeTarget = 'hand'"
            @drop-card="moveCard($event, 'hand')"
            @remove-card="removeCard($event, 'hand')"
            @drag-card="startDrag($event.event, $event.card)"
          />
          <div class="community-card-zones">
            <CardDropZone
              label="翻牌"
              :cards="flop"
              :max-cards="3"
              :active="activeTarget === 'flop'"
              @activate="activeTarget = 'flop'"
              @drop-card="moveCard($event, 'flop')"
              @remove-card="removeCard($event, 'flop')"
              @drag-card="startDrag($event.event, $event.card)"
            />
            <CardDropZone
              label="转牌"
              :cards="turn"
              :max-cards="1"
              :active="activeTarget === 'turn'"
              @activate="activeTarget = 'turn'"
              @drop-card="moveCard($event, 'turn')"
              @remove-card="removeCard($event, 'turn')"
              @drag-card="startDrag($event.event, $event.card)"
            />
            <CardDropZone
              label="河牌"
              :cards="river"
              :max-cards="1"
              :active="activeTarget === 'river'"
              @activate="activeTarget = 'river'"
              @drop-card="moveCard($event, 'river')"
              @remove-card="removeCard($event, 'river')"
              @drag-card="startDrag($event.event, $event.card)"
            />
          </div>
          <div class="opponent-hand-zones">
            <template v-if="opponents.length">
              <CardDropZone
                v-for="opponent in opponents"
                :key="opponent.id"
                :label="`对手手牌 · ${opponent.position}`"
                :cards="cardsFromString(opponent.holeCards)"
                :max-cards="2"
                :active="activeTarget === opponentTarget(opponent.id)"
                @activate="activeTarget = opponentTarget(opponent.id)"
                @drop-card="moveCard($event, opponentTarget(opponent.id))"
                @remove-card="removeCard($event, opponentTarget(opponent.id))"
                @drag-card="startDrag($event.event, $event.card)"
              />
            </template>
            <div v-else class="opponent-empty">
              <strong>对手手牌</strong>
              在下方“对局信息”配置参与对手后，可在这里放置对手手牌。
            </div>
          </div>
        </div>

      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, ref } from 'vue'

type BoardTarget = 'hand' | 'flop' | 'turn' | 'river'
type Target = BoardTarget | `opponent:${string}`

const props = defineProps<{
  hand: string[]
  flop: string[]
  turn: string[]
  river: string[]
  opponents: { id: string; position: string; holeCards: string }[]
}>()

const emit = defineEmits<{
  'update:hand': [cards: string[]]
  'update:flop': [cards: string[]]
  'update:turn': [cards: string[]]
  'update:river': [cards: string[]]
  'update:opponent-hand': [id: string, cards: string[]]
}>()

const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']
const suits = [
  { code: 's', symbol: '♠', color: '#EDEDF2' },
  { code: 'h', symbol: '♥', color: '#F87171' },
  { code: 'd', symbol: '♦', color: '#6BA5F7' },
  { code: 'c', symbol: '♣', color: '#34D399' },
]
const targetLabels: Record<BoardTarget, string> = {
  hand: '你的手牌',
  flop: '翻牌',
  turn: '转牌',
  river: '河牌',
}
const activeTarget = ref<Target>('hand')

const allCards = computed(() => [
  ...props.hand,
  ...props.flop,
  ...props.turn,
  ...props.river,
  ...props.opponents.flatMap((opponent) => cardsFromString(opponent.holeCards)),
])
const allTargets = computed<Target[]>(() => [
  'hand',
  'flop',
  'turn',
  'river',
  ...props.opponents.map((opponent) => opponentTarget(opponent.id)),
])
const activeTargetLabel = computed(() => {
  if (!activeTarget.value.startsWith('opponent:')) return targetLabels[activeTarget.value as BoardTarget]
  const id = activeTarget.value.slice('opponent:'.length)
  const opponent = props.opponents.find((item) => item.id === id)
  return opponent ? `${opponent.position} 的手牌` : '对手手牌'
})

const CardDropZone = defineComponent({
  props: {
    label: { type: String, required: true },
    cards: { type: Array as () => string[], required: true },
    maxCards: { type: Number, required: true },
    active: { type: Boolean, required: true },
  },
  emits: ['activate', 'drop-card', 'remove-card', 'drag-card'],
  setup(zoneProps, { emit }) {
    const dragOver = ref(false)
    let dragDepth = 0
    const suitMeta = (card: string) => suits.find((suit) => suit.code === card[1]) || suits[0]

    function handleDrop(event: DragEvent) {
      dragDepth = 0
      dragOver.value = false
      const card = event.dataTransfer?.getData('text/plain')
      if (card) emit('drop-card', card)
    }

    return () => h('div', {
      class: ['card-drop-zone', { 'is-active': zoneProps.active, 'is-drag-over': dragOver.value }],
      onClick: () => emit('activate'),
      onDragenter: (event: DragEvent) => {
        event.preventDefault()
        dragDepth += 1
        dragOver.value = true
      },
      onDragover: (event: DragEvent) => event.preventDefault(),
      onDragleave: () => {
        dragDepth = Math.max(0, dragDepth - 1)
        if (dragDepth === 0) dragOver.value = false
      },
      onDrop: handleDrop,
    }, [
      h('div', { class: 'zone-label' }, zoneProps.label),
      h('div', { class: 'card-slots' }, Array.from({ length: zoneProps.maxCards }, (_, index) => {
        const card = zoneProps.cards[index]
        if (!card) return h('div', { class: 'poker-slot', key: index }, '+')
        const suit = suitMeta(card)
        return h('button', {
          class: 'poker-slot is-filled',
          key: card,
          draggable: true,
          type: 'button',
          onClick: (event: MouseEvent) => { event.stopPropagation(); emit('remove-card', card) },
          onDragstart: (event: DragEvent) => emit('drag-card', { event, card }),
        }, [
          h('span', { style: { color: suit.color } }, card[0]),
          h('span', { class: 'slot-suit', style: { color: suit.color } }, suit.symbol),
        ])
      })),
    ])
  },
})

function isUsed(card: string) {
  return allCards.value.includes(card)
}

function cardsFromString(cards: string) {
  return cards.match(/.{2}/g) || []
}

function opponentTarget(id: string): Target {
  return `opponent:${id}`
}

function getTargetCards(target: Target) {
  if (target.startsWith('opponent:')) {
    const id = target.slice('opponent:'.length)
    return cardsFromString(props.opponents.find((opponent) => opponent.id === id)?.holeCards || '')
  }
  return props[target as BoardTarget]
}

function setTargetCards(target: Target, cards: string[]) {
  if (target.startsWith('opponent:')) {
    emit('update:opponent-hand', target.slice('opponent:'.length), cards)
    return
  }
  if (target === 'hand') emit('update:hand', cards)
  if (target === 'flop') emit('update:flop', cards)
  if (target === 'turn') emit('update:turn', cards)
  if (target === 'river') emit('update:river', cards)
}

function getTargetSize(target: Target) {
  if (target.startsWith('opponent:')) return 2
  return ({ hand: 2, flop: 3, turn: 1, river: 1 } as const)[target as BoardTarget]
}

function placeCard(card: string) {
  if (isUsed(card)) return
  const target = activeTarget.value
  const cards = getTargetCards(target)
  if (cards.length >= getTargetSize(target)) return
  setTargetCards(target, [...cards, card])
  advanceTarget(target, cards.length + 1)
}

function moveCard(card: string, target: Target) {
  const source = (Object.keys(targetLabels) as Target[]).find((item) => getTargetCards(item).includes(card))
  if (source === target) return
  const targetCards = getTargetCards(target)
  if (targetCards.length >= getTargetSize(target)) return
  if (source) setTargetCards(source, getTargetCards(source).filter((item) => item !== card))
  setTargetCards(target, [...targetCards, card])
  activeTarget.value = target
}

function removeCard(card: string, target: Target) {
  setTargetCards(target, getTargetCards(target).filter((item) => item !== card))
  activeTarget.value = target
}

function startDrag(event: DragEvent, card: string) {
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', card)
}

function advanceTarget(target: Target, nextLength: number) {
  if (nextLength < getTargetSize(target)) return
  const targets = allTargets.value
  const next = targets.slice(targets.indexOf(target) + 1)
    .find((item) => getTargetCards(item).length < getTargetSize(item))
  if (next) activeTarget.value = next
}

function clearAll() {
  emit('update:hand', [])
  emit('update:flop', [])
  emit('update:turn', [])
  emit('update:river', [])
  props.opponents.forEach((opponent) => emit('update:opponent-hand', opponent.id, []))
  activeTarget.value = 'hand'
}
</script>

<style scoped>
.card-builder { border: 1px solid var(--color-border); border-radius: 10px; overflow: hidden; background: var(--color-bg); }
.builder-heading { display: flex; justify-content: space-between; gap: 12px; padding: 18px 20px; border-bottom: 1px solid var(--color-border); }
.clear-button { color: var(--color-text-secondary); font-size: 15px; white-space: nowrap; }
.clear-button:hover { color: var(--color-danger); }
.builder-layout { display: grid; grid-template-columns: 1fr; }
.card-library { overflow-x: auto; padding: 18px 20px; border-bottom: 1px solid var(--color-border); background: rgb(17 17 24 / 65%); }
.library-title { margin-bottom: 14px; color: var(--color-text-secondary); font-size: 16px; font-weight: 700; }
.suit-columns { display: grid; min-width: 820px; gap: 10px; }
.suit-column { display: grid; grid-template-columns: 42px repeat(13, minmax(48px, 1fr)); gap: 8px; align-items: center; }
.suit-header { display: grid; place-items: center; font-size: 22px; font-weight: 700; }
.library-card { display: flex; min-height: 42px; align-items: center; justify-content: center; gap: 3px; border: 1px solid var(--color-border); border-radius: 7px; background: var(--color-bg-card); font-size: 16px; font-weight: 700; cursor: grab; transition: transform 0.12s, border-color 0.12s, background-color 0.12s; }
.library-card:hover:not(:disabled) { border-color: var(--color-primary); background: var(--color-bg-hover); transform: translateY(-1px); }
.library-card:active { cursor: grabbing; }
.library-card.is-used { cursor: not-allowed; opacity: 0.2; }
.card-suit { font-size: 15px; }
.board-targets { padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 18px; }
.target-intro { display: flex; align-items: center; gap: 9px; color: var(--color-text-secondary); font-size: 16px; }
.target-dot { width: 9px; height: 9px; border-radius: 999px; background: var(--color-primary); box-shadow: 0 0 0 4px rgb(107 165 247 / 15%); }
.all-card-zones { display: grid; grid-template-columns: minmax(180px, .85fr) minmax(390px, 1.8fr) minmax(220px, 1fr); gap: 12px; align-items: start; }
.community-card-zones { display: grid; grid-template-columns: minmax(190px, 3fr) minmax(74px, 1fr) minmax(74px, 1fr); gap: 8px; }
.opponent-hand-zones { display: grid; gap: 8px; min-width: 0; }
.opponent-empty { min-height: 92px; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 6px; border: 1px dashed var(--color-border); border-radius: 10px; padding: 14px; color: var(--color-text-muted); font-size: 12px; line-height: 1.6; text-align: left; }
.opponent-empty strong { color: var(--color-text-secondary); font-size: 15px; }
:deep(.card-drop-zone) { box-sizing: border-box; min-width: 0; overflow: hidden; contain: layout paint; border: 1px dashed var(--color-border); border-radius: 10px; outline: 0; padding: 13px; cursor: pointer; transition: border-color 0.15s, background-color 0.15s, box-shadow 0.15s; }
:deep(.card-drop-zone:hover), :deep(.card-drop-zone.is-active) { border-color: var(--color-primary); background: rgb(107 165 247 / 6%); }
:deep(.card-drop-zone.is-drag-over) { border-color: var(--color-primary); background: rgb(107 165 247 / 15%); box-shadow: inset 0 0 0 2px rgb(107 165 247 / 34%); }
:deep(.zone-label) { margin-bottom: 10px; color: var(--color-text-secondary); font-size: 15px; font-weight: 700; }
:deep(.card-slots) { display: flex; min-width: 0; gap: 8px; }
:deep(.poker-slot) { width: 48px; height: 64px; display: flex; flex-shrink: 1; align-items: center; justify-content: center; gap: 2px; border: 1px dashed var(--color-border); border-radius: 7px; color: var(--color-text-muted); font-size: 20px; }
:deep(.poker-slot.is-filled) { border-style: solid; border-color: rgb(139 92 246 / 65%); background: #26213b; cursor: grab; font-size: 22px; font-weight: 700; }
:deep(.poker-slot.is-filled:active) { cursor: grabbing; }
:deep(.slot-suit) { font-size: 19px; }

@media (max-width: 700px) {
  .card-library { padding: 14px; }
  .suit-columns { min-width: 720px; gap: 7px; }
  .suit-column { grid-template-columns: 34px repeat(13, minmax(40px, 1fr)); gap: 5px; }
  .library-card { min-height: 36px; font-size: 14px; }
  .board-targets { padding: 14px; }
  .all-card-zones { grid-template-columns: 1fr; }
  .community-card-zones { grid-template-columns: minmax(180px, 3fr) minmax(70px, 1fr) minmax(70px, 1fr); }
  :deep(.poker-slot) { width: 46px; height: 60px; }
}
</style>
