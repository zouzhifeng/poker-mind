<template>
  <div class="flex items-center gap-2">
    <div
      v-for="i in maxCards"
      :key="i"
      class="w-10 h-14 rounded border border-dashed flex items-center justify-center text-xs transition-colors"
      :class="cards[i - 1]
        ? 'border-primary bg-primary/10 text-primary font-bold'
        : 'border-[--color-border] text-[--color-text-muted]'"
    >
      <template v-if="cards[i - 1]">
        <span :style="{ color: getCardColor(cards[i - 1]) }">{{ getCardSymbol(cards[i - 1]) }}</span>
        <span :style="{ color: getCardColor(cards[i - 1]) }" class="ml-0.5">{{ cards[i - 1][0] }}</span>
      </template>
      <span v-else>?</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ cards: string[]; maxCards: number }>()

function getCardSymbol(card: string) {
  const map: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  return map[card[0]] || card[0]
}

function getCardColor(card: string) {
  const map: Record<string, string> = { s: '#EDEDF2', h: '#F87171', d: '#6BA5F7', c: '#34D399' }
  return map[card[0]] || '#EDEDF2'
}
</script>
