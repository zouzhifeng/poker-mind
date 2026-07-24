<template>
  <div class="flex border-t border-[#33334D] bg-[#181822]">
    <router-link
      v-for="item in visibleTabItems"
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
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import type { PagePermission } from '../../constants/permissions'

const route = useRoute()
const authStore = useAuthStore()

const tabItems = [
  { path: '/', label: '对手库', icon: '👤', permission: 'players' as PagePermission },
  { path: '/hand-records', label: '牌谱', icon: '🃏', permission: 'hand-records' as PagePermission },
  { path: '/battle', label: '对战', icon: '♠', permission: 'battle' as PagePermission },
  { path: '/share', label: '共享', icon: '🔍', permission: 'share' as PagePermission },
  { path: '/settings', label: '设置', icon: '⚙️', permission: 'settings' as PagePermission },
]
const visibleTabItems = computed(() => tabItems.filter((item) => authStore.hasPermission(item.permission)))

function isActive(path: string) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
</script>
