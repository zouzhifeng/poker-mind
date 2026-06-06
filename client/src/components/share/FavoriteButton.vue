<template>
  <button
    class="flex-shrink-0 p-2 rounded-full transition-colors"
    :class="isFavorited ? 'text-yellow-400 hover:text-yellow-300' : 'text-[#71717A] hover:text-yellow-400'"
    @click.stop="$emit('toggle')"
  >
    {{ isFavorited ? '★' : '☆' }}
  </button>
</template>

<script setup lang="ts">
defineProps<{ isFavorited: boolean }>()
defineEmits<{ toggle: [] }>()
</script>
