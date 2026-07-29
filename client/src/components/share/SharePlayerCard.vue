<template>
  <div class="entity-card" @click="$emit('click')">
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
          <div class="text-xs text-[#8B8B9B]">{{ player.tags.length }} 标签</div>
        </div>
        <div v-if="player.tags.length > 0" class="flex flex-wrap gap-1 mt-2">
          <TagBadge v-for="tag in player.tags.slice(0, 4)" :key="tag.id" :tag="tag" />
          <span v-if="player.tags.length > 4" class="text-xs text-[#8B8B9B]">+{{ player.tags.length - 4 }}</span>
        </div>
      </div>
      <FavoriteButton :is-favorited="isFavorited" @toggle="handleToggle" />
    </div>
  </div>
</template>

<script setup lang="ts">
import TagBadge from '../tag/TagBadge.vue'
import FavoriteButton from './FavoriteButton.vue'
import { getAvatarText, getStyleColor, getStyleLabel } from '../../utils'
import type { PublicPlayer } from '../../api/share'

const props = defineProps<{ player: PublicPlayer; isFavorited: boolean }>()
const emit = defineEmits<{ favorite: []; unfavorite: []; click: [] }>()

function handleToggle() {
  if (props.isFavorited) {
    emit('unfavorite')
  } else {
    emit('favorite')
  }
}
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

@media (hover: hover) and (pointer: fine) {
  .entity-card:hover {
    border-color: var(--color-border-strong);
    background: var(--color-bg-hover);
  }
}
</style>
