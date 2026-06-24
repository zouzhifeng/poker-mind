<template>
  <div class="text-center py-16">
    <div class="text-4xl mb-4 opacity-30">📋</div>
    <div class="text-[#8B8B9B] mb-4">{{ message }}</div>
    <n-button v-if="actionText" type="primary" @click="$emit('action')">{{ actionText }}</n-button>
  </div>
</template>

<script setup lang="ts">
import { NButton } from 'naive-ui'

defineProps<{ message: string; actionText?: string }>()
defineEmits<{ action: [] }>()
</script>
