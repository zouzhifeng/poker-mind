<template>
  <div class="w-56 flex flex-col border-r border-[#33334D] bg-[#181822]">
    <div class="p-4 font-bold text-lg text-primary">PokerMind</div>
    <nav class="flex-1 px-2 py-2 space-y-1">
      <router-link
        v-for="item in visibleNavItems"
        :key="item.path"
        :to="item.path"
        class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors"
        :class="isActive(item.path) ? 'bg-primary/15 text-primary' : 'text-[#B8B8C4] hover:bg-[#282837] hover:text-[#EDEDF2]'"
      >
        <span class="text-lg">{{ item.icon }}</span>
        <span>{{ item.label }}</span>
      </router-link>
    </nav>
    <div class="p-4 border-t border-[#33334D]">
      <div class="text-xs text-[#8B8B9B] mb-2">{{ authStore.user?.nickname }}</div>
      <button class="text-xs text-[#B8B8C4] hover:text-[#EDEDF2]" @click="handleLogout">退出登录</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import type { PagePermission } from '../../constants/permissions'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const navItems = [
  { path: '/', label: '对手库', icon: '👤', permission: 'players' as PagePermission },
  { path: '/hand-records', label: '牌谱', icon: '🃏', permission: 'hand-records' as PagePermission },
  { path: '/battle', label: '实时对战', icon: '♠', permission: 'battle' as PagePermission },
  { path: '/share', label: '共享发现', icon: '🔍', permission: 'share' as PagePermission },
  { path: '/settings', label: '设置', icon: '⚙️', permission: 'settings' as PagePermission },
]
const visibleNavItems = computed(() => navItems.filter((item) => authStore.hasPermission(item.permission)))

function isActive(path: string) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

function handleLogout() {
  authStore.logout()
  router.push('/login')
}
</script>
