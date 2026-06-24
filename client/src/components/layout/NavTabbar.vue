<template>
  <div class="flex border-t border-[#33334D] bg-[#181822]">
    <router-link
      v-for="item in tabItems"
      :key="item.path"
      :to="item.path"
      class="flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors"
      :class="isActive(item.path) ? 'text-primary' : 'text-[#8B8B9B]'"
    >
      <span class="text-lg">{{ item.icon }}</span>
      <span>{{ item.label }}</span>
    </router-link>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

const tabItems = [
  { path: '/', label: '对手库', icon: '👤' },
  { path: '/hand-records', label: '牌谱', icon: '🃏' },
  { path: '/battle', label: '对战', icon: '♠' },
  { path: '/share', label: '共享', icon: '🔍' },
  { path: '/settings', label: '设置', icon: '⚙️' },
]

function isActive(path: string) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
</script>
