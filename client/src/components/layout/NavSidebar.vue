<template>
  <aside class="nav-sidebar">
    <div class="brand">
      <span class="brand-mark">♠</span>
      <span>Poker<span>Mind</span></span>
    </div>
    <nav class="nav-list">
      <router-link
        v-for="item in visibleNavItems"
        :key="item.path"
        :to="item.path"
        class="nav-item"
        :class="{ active: isActive(item.path) }"
      >
        <span class="nav-icon" aria-hidden="true">{{ item.icon }}</span>
        <span class="nav-label">{{ item.label }}</span>
      </router-link>
    </nav>
    <div class="account-panel">
      <div class="account-avatar">{{ authStore.user?.nickname?.slice(0, 1) || 'P' }}</div>
      <div class="min-w-0 flex-1">
        <div class="truncate text-xs font-semibold text-[#DDE4F4]">{{ authStore.user?.nickname }}</div>
        <button class="mt-1 text-[11px] text-[#7F8AA3] hover:text-white" @click="handleLogout">退出登录</button>
      </div>
    </div>
  </aside>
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
  { path: '/', label: '对手库', icon: '♙', permission: 'players' as PagePermission },
  { path: '/hand-records', label: '牌谱', icon: '♣', permission: 'hand-records' as PagePermission },
  { path: '/battle', label: '实时对战', icon: '♠', permission: 'battle' as PagePermission },
  { path: '/share', label: '共享发现', icon: '◇', permission: 'share' as PagePermission },
  { path: '/settings', label: '设置', icon: '⚙', permission: 'settings' as PagePermission },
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

<style scoped>
.nav-sidebar {
  position: relative;
  width: 232px;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid rgba(63, 77, 108, .76);
  background:
    radial-gradient(circle at 10% 0, rgba(114, 167, 255, .13), transparent 230px),
    linear-gradient(180deg, rgba(20, 25, 41, .98), rgba(11, 14, 24, .98));
  box-shadow: 12px 0 34px rgba(0, 0, 0, .18);
}

.brand {
  display: flex;
  height: 72px;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid rgba(63, 77, 108, .45);
  padding: 0 18px;
  color: #f4f7ff;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -.02em;
}

.brand > span:last-child > span { color: #72a7ff; }

.brand-mark {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid rgba(114, 167, 255, .55);
  border-radius: 10px;
  background: linear-gradient(145deg, #3c74cf, #7557c9);
  color: white;
  box-shadow: 0 8px 22px rgba(73, 104, 214, .34);
}

.nav-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 14px 11px;
}

.nav-item {
  position: relative;
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  min-height: 46px;
  align-items: center;
  border: 1px solid transparent;
  border-radius: 11px;
  padding: 0 12px 0 8px;
  color: #9ea9bf;
  font-size: 14px;
}

.nav-item:hover {
  border-color: rgba(84, 102, 143, .55);
  background: rgba(39, 48, 72, .62);
  color: #f4f7ff;
  transform: translateX(2px);
}

.nav-item.active {
  border-color: rgba(114, 167, 255, .36);
  background: linear-gradient(90deg, rgba(72, 125, 220, .24), rgba(101, 74, 180, .12));
  color: #dce9ff;
  box-shadow: inset 3px 0 #72a7ff, 0 8px 24px rgba(14, 33, 72, .24);
}

.nav-icon {
  display: grid;
  width: 26px;
  height: 26px;
  place-items: center;
  color: #8190ac;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 19px;
  line-height: 1;
}

.nav-item.active .nav-icon { color: #8db8ff; text-shadow: 0 0 14px rgba(114, 167, 255, .65); }
.nav-label { display: block; line-height: 1; text-align: left; }

.account-panel {
  display: flex;
  align-items: center;
  gap: 10px;
  border-top: 1px solid rgba(63, 77, 108, .55);
  padding: 14px 16px;
  background: rgba(7, 10, 18, .34);
}

.account-avatar {
  display: grid;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  place-items: center;
  border: 1px solid rgba(114, 167, 255, .42);
  border-radius: 10px;
  background: rgba(114, 167, 255, .13);
  color: #b9d3ff;
  font-size: 13px;
  font-weight: 800;
}
</style>
