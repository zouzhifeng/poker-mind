<template>
  <div class="space-y-3">
    <div>
      <div class="text-xs font-medium text-[--color-text-muted] mb-1">选择花色</div>
      <div class="flex gap-1.5">
        <button
          v-for="suit in suits"
          :key="suit.value"
          class="w-9 h-9 rounded-lg text-lg font-bold transition-colors border"
          :class="selectedSuit === suit.value
            ? 'border-primary bg-primary/15 text-primary'
            : 'border-[--color-border] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]'"
          :style="{ color: selectedSuit === suit.value ? suit.color : 'var(--color-text-secondary)' }"
          @click="selectSuit(suit.value)"
        >{{ suit.symbol }}</button>
      </div>
    </div>

    <div>
      <div class="text-xs font-medium text-[--color-text-muted] mb-1">选择点数</div>
      <div class="flex gap-1 flex-wrap">
        <button
          v-for="rank in ranks"
          :key="rank"
          class="w-8 h-8 rounded text-sm font-medium transition-colors border"
          :class="selectedCards.includes(selectedSuit + rank)
            ? 'border-primary bg-primary/15 text-primary'
            : 'border-[--color-border] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]'"
          @click="toggleCard(rank)"
        >{{ rank }}</button>
      </div>
    </div>

    <div class="flex gap-2">
      <div
        v-for="(card, i) in selectedCards"
        :key="i"
        class="w-12 h-16 rounded-lg border border-[--color-border] bg-[--color-bg] flex flex-col items-center justify-center text-lg font-bold cursor-pointer hover:border-primary transition-colors"
        :class="card.length < 2 ? 'border-dashed' : ''"
        @click="removeCard(i)"
      >
        <template v-if="card.length === 2">
          <span :style="{ color: getCardColor(card) }">{{ getCardSymbol(card) }}</span>
          <span :style="{ color: getCardColor(card) }" class="-mt-1">{{ card[0] }}</span>
        </template>
        <span v-else class="text-[--color-text-muted] text-xs">?</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

const props = defineProps<{ modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

const suits = [
  { value: 's', symbol: '♠', color: '#EDEDF2' },
  { value: 'h', symbol: '♥', color: '#F87171' },
  { value: 'd', symbol: '♦', color: '#6BA5F7' },
  { value: 'c', symbol: '♣', color: '#34D399' },
]
const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']
const selectedSuit = ref('s')

const selectedCards = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
})

function selectSuit(suit: string) {
  selectedSuit.value = suit
}

function toggleCard(rank: string) {
  const card = selectedSuit.value + rank
  const cards = [...selectedCards.value]
  const idx = cards.indexOf(card)
  if (idx > -1) {
    cards.splice(idx, 1)
  } else if (cards.length < 2) {
    cards.push(card)
  }
  emit('update:modelValue', cards)
}

function removeCard(idx: number) {
  const cards = [...selectedCards.value]
  cards.splice(idx, 1)
  emit('update:modelValue', cards)
}

function getCardSymbol(card: string) {
  const map: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  return map[card[0]] || card[0]
}

function getCardColor(card: string) {
  const map: Record<string, string> = { s: '#EDEDF2', h: '#F87171', d: '#6BA5F7', c: '#34D399' }
  return map[card[0]] || '#EDEDF2'
}
</script>
