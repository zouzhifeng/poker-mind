<template>
  <div
    class="entity-card"
    @click="$emit('click')"
  >
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-lg font-bold text-primary flex-shrink-0">
        {{ getAvatarText(player.name) }}
      </div>
      <div class="flex-1 min-w-0">
        <div class="font-medium truncate">{{ player.name }}</div>
        <div class="flex items-center gap-2 mt-1">
          <div v-if="player.style" class="text-xs px-1.5 py-0.5 rounded" :style="{ background: getStyleColor(player.style) + '20', color: getStyleColor(player.style) }">
            {{ getStyleLabel(player.style) }}
          </div>
          <div class="text-xs text-[#8B8B9B]">{{ player.tags.length }} 个标签</div>
        </div>
      </div>
      <ChevronRight class="entity-card__arrow" :size="16" aria-hidden="true" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Player } from '../../api/player'
import { getAvatarText, getStyleColor, getStyleLabel } from '../../utils'
import { ChevronRight } from 'lucide-vue-next'

defineProps<{ player: Player }>()
defineEmits<{ click: [] }>()
</script>

<style scoped>
.entity-card {
  cursor: pointer;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 14px;
  background: var(--color-bg-card);
  box-shadow: var(--shadow-card);
  transition: border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 140ms var(--ease-out);
}

.entity-card:active {
  transform: scale(.985);
}

.entity-card__arrow {
  flex: none;
  color: var(--color-text-muted);
  transition: color 140ms var(--ease-out), transform 140ms var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .entity-card:hover {
    border-color: var(--color-border-strong);
    background: var(--color-bg-hover);
  }

  .entity-card:hover .entity-card__arrow {
    color: var(--color-text-secondary);
    transform: translateX(2px);
  }
}
</style>
