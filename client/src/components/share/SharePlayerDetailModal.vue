<template>
  <n-modal v-model:show="visible" :mask-closable="false">
    <n-card v-if="player" style="width: 560px; max-width: 90vw" closable @close="close">
      <div class="flex items-start gap-4">
        <div class="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center text-xl font-bold text-primary flex-shrink-0">
          {{ getAvatarText(player.name) }}
        </div>
        <div class="flex-1 min-w-0">
          <h2 class="text-lg font-bold mb-1">{{ player.name }}</h2>
          <div v-if="player.style" class="flex items-center gap-2">
            <span class="text-xs px-2 py-0.5 rounded" :style="{ background: getStyleColor(player.style) + '20', color: getStyleColor(player.style) }">
              {{ getStyleLabel(player.style) }}
            </span>
          </div>
        </div>
        <FavoriteButton :is-favorited="isFavorited" @toggle="handleToggleFavorite" />
      </div>

      <div v-if="player.note" class="mt-4 p-3 bg-[#1E1E2E] rounded-lg text-sm text-[#A1A1AA] whitespace-pre-wrap">
        {{ player.note }}
      </div>

      <div class="mt-4">
        <div class="text-xs font-medium text-[#71717A] mb-2">标签</div>
        <div class="flex flex-wrap gap-1.5">
          <TagBadge v-for="tag in player.tags" :key="tag.id" :tag="tag" />
          <span v-if="player.tags.length === 0" class="text-xs text-[#71717A]">暂无标签</span>
        </div>
      </div>

      <div class="mt-6 pt-4 border-t border-[#3F3F55]">
        <n-button type="primary" block @click="handleSync">同步到对手库</n-button>
      </div>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { NModal, NCard, NButton, useMessage } from 'naive-ui'
import TagBadge from '../tag/TagBadge.vue'
import FavoriteButton from './FavoriteButton.vue'
import { getAvatarText, getStyleColor, getStyleLabel } from '../../utils'
import type { PublicPlayer } from '../../api/share'
import { useShareStore } from '../../stores/share'

const props = defineProps<{ player: PublicPlayer | null; isFavorited: boolean }>()
const emit = defineEmits<{
  'update:isFavorited': [boolean]
  sync: [player: PublicPlayer]
  close: []
}>()

const visible = ref(true)
const shareStore = useShareStore()
const message = useMessage()

function close() {
  visible.value = false
  emit('close')
}

async function handleToggleFavorite() {
  try {
    if (props.isFavorited) {
      await shareStore.unfavorite(props.player!.id)
      emit('update:isFavorited', false)
      message.success('已取消收藏')
    } else {
      await shareStore.favorite(props.player!.id)
      emit('update:isFavorited', true)
      message.success('已收藏')
    }
  } catch (err: any) {
    message.error(err.response?.data?.error || '操作失败')
  }
}

function handleSync() {
  if (!props.player) return
  emit('sync', props.player)
}
</script>
