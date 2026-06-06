<template>
  <span
    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs"
    :style="{ background: (tag.color || '#6B7280') + '20', color: tag.color || '#6B7280' }"
  >
    {{ tag.name }}
    <button
      v-if="showRemove"
      class="ml-0.5 hover:opacity-70"
      @click.stop="$emit('remove')"
    >×</button>
  </span>
</template>

<script setup lang="ts">
import type { Tag } from '../../api/tag'

defineProps<{ tag: Tag; showRemove?: boolean }>()
defineEmits<{ remove: [] }>()
</script>
