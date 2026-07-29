<template>
  <button
    type="button"
    class="card-summary-zone"
    :class="{ 'is-invalid': invalid }"
    :aria-invalid="invalid"
    @click="$emit('edit')"
  >
    <div class="card-summary-content">
      <span class="shrink-0 text-xs font-medium text-[--color-text-muted]">{{ label }}</span>
      <div class="card-summary-cards">
        <template v-if="hasCards">
          <template v-for="(segment, segIdx) in displaySegments" :key="segIdx">
            <span v-if="segIdx > 0" class="mx-0.5 h-4 w-px bg-[--color-border]" />
            <span v-if="segment.label" class="text-[10px] text-[--color-text-muted]">{{ segment.label }}</span>
            <div
              v-for="card in segment.cards"
              :key="card"
              class="flex h-9 w-7 flex-col items-center justify-center rounded border border-[--color-border] bg-[--color-bg] text-xs font-bold"
            >
              <span :style="{ color: cardColor(card) }">{{ card[0] }}</span>
              <span class="-mt-0.5 text-[10px]" :style="{ color: cardColor(card) }">{{ cardSymbol(card) }}</span>
            </div>
            <span v-if="segment.cards.length === 0" class="text-xs text-[--color-text-muted]">—</span>
          </template>
        </template>
        <span v-else class="text-xs text-[--color-text-muted]">{{ placeholder }}</span>
      </div>
      <Pencil :size="14" class="edit-icon" aria-hidden="true" />
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Pencil } from 'lucide-vue-next'

const props = defineProps<{
  label: string
  cards: string[]
  placeholder?: string
  segments?: { label?: string; cards: string[] }[]
  invalid?: boolean
}>()

defineEmits<{ edit: [] }>()

const suits = [
  { code: 's', symbol: '♠', color: '#EDEDF2' },
  { code: 'h', symbol: '♥', color: '#F87171' },
  { code: 'd', symbol: '♦', color: '#6BA5F7' },
  { code: 'c', symbol: '♣', color: '#34D399' },
]

const hasCards = computed(() => props.cards.length > 0)
const displaySegments = computed(() => props.segments || [{ cards: props.cards }])

function cardSymbol(card: string) {
  return suits.find((s) => s.code === card[1])?.symbol || card[1]
}

function cardColor(card: string) {
  return suits.find((s) => s.code === card[1])?.color || '#EDEDF2'
}
</script>

<style scoped>
.card-summary-zone {
  display: block;
  width: 100%;
  height: 64px;
  overflow: hidden;
  border: 1px dashed var(--color-border);
  border-radius: 9px;
  padding: 8px 12px;
  background: transparent;
  color: var(--color-text-primary);
  text-align: left;
  transition: border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), box-shadow 140ms var(--ease-out);
}

.card-summary-zone.is-invalid {
  border-style: solid;
  border-color: color-mix(in srgb, var(--color-danger) 78%, transparent);
  background: color-mix(in srgb, var(--color-danger) 7%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-danger) 18%, transparent);
}

.card-summary-content {
  display: flex;
  height: 100%;
  align-items: center;
  gap: 9px;
}

.card-summary-cards {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-wrap: nowrap;
  align-items: center;
  gap: 6px;
  overflow: hidden;
}

.edit-icon {
  flex: none;
  color: var(--color-text-muted);
}

@media (hover: hover) and (pointer: fine) {
  .card-summary-zone:hover {
    border-color: var(--color-primary);
    background: var(--color-bg-hover);
  }

  .card-summary-zone:hover .edit-icon {
    color: var(--color-primary);
  }
}
</style>
