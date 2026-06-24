<template>
  <div
    class="bg-[#1C1C28] rounded-lg p-4 cursor-pointer hover:bg-[#282837] transition-colors border border-[#33334D]"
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
      <span class="text-[#8B8B9B]">›</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Player } from '../../api/player'
import { getAvatarText, getStyleColor, getStyleLabel } from '../../utils'

defineProps<{ player: Player }>()
defineEmits<{ click: [] }>()
</script>
