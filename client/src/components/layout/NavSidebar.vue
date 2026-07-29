<template>
  <aside class="nav-sidebar">
    <div class="brand">
      <span class="brand-mark">♠</span>
      <span>PokerMind</span>
    </div>
    <nav class="nav-list">
      <router-link
        v-for="item in visibleNavItems"
        :key="item.path"
        :to="item.path"
        class="nav-item"
        :class="{ active: isActive(item.path) }"
      >
        <span class="nav-icon" aria-hidden="true">
          <component :is="item.icon" :size="17" :stroke-width="1.8" />
        </span>
        <span class="nav-label">{{ item.label }}</span>
      </router-link>
    </nav>
    <div class="account-panel">
      <div class="account-avatar">{{ authStore.user?.nickname?.slice(0, 1) || 'P' }}</div>
      <div class="min-w-0 flex-1">
        <div class="truncate text-xs font-semibold text-[--color-text-secondary]">{{ authStore.user?.nickname }}</div>
        <button class="mt-1 text-[11px] text-[--color-text-muted] hover:text-white" @click="handleLogout">退出登录</button>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import type { PagePermission } from '../../constants/permissions'
import { BookOpen, Compass, Settings, Swords, Users } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const navItems = [
  { path: '/', label: '对手库', icon: Users, permission: 'players' as PagePermission },
  { path: '/hand-records', label: '牌谱', icon: BookOpen, permission: 'hand-records' as PagePermission },
  { path: '/battle', label: '实时对战', icon: Swords, permission: 'battle' as PagePermission },
  { path: '/share', label: '共享发现', icon: Compass, permission: 'share' as PagePermission },
  { path: '/settings', label: '设置', icon: Settings, permission: 'settings' as PagePermission },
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
  width: 224px;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid rgba(255, 255, 255, .07);
  background: rgba(16, 17, 20, .96);
}

.brand {
  display: flex;
  height: 64px;
  align-items: center;
  gap: 9px;
  padding: 0 16px;
  color: rgba(255, 255, 255, .9);
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -.02em;
}

.brand-mark {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 1px solid rgba(124, 131, 247, .32);
  border-radius: 8px;
  background: rgba(124, 131, 247, .13);
  color: #a4a9ff;
  font-family: Georgia, serif;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06);
}

.nav-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  padding: 8px;
}

.nav-item {
  position: relative;
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  min-height: 40px;
  align-items: center;
  border: 1px solid transparent;
  border-radius: 7px;
  padding: 0 10px 0 7px;
  color: rgba(255, 255, 255, .52);
  font-size: 13px;
  transition:
    color 130ms ease,
    background-color 130ms ease,
    border-color 130ms ease,
    transform 130ms var(--ease-out);
}

.nav-item.active {
  border-color: rgba(255, 255, 255, .07);
  background: rgba(255, 255, 255, .055);
  color: rgba(255, 255, 255, .9);
  box-shadow: inset 0 1px rgba(255, 255, 255, .025), 0 1px 2px rgba(0, 0, 0, .22);
}

.nav-icon {
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  color: rgba(255, 255, 255, .38);
}

.nav-item.active .nav-icon { color: #989eff; }
.nav-label { display: block; line-height: 1.2; text-align: left; }

.account-panel {
  display: flex;
  align-items: center;
  gap: 10px;
  border-top: 1px solid rgba(255, 255, 255, .07);
  padding: 12px 14px;
}

.account-avatar {
  display: grid;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, .08);
  border-radius: 8px;
  background: rgba(255, 255, 255, .055);
  color: rgba(255, 255, 255, .65);
  font-size: 13px;
  font-weight: 800;
}

@media (hover: hover) and (pointer: fine) {
  .nav-item:hover {
    background: rgba(255, 255, 255, .04);
    color: rgba(255, 255, 255, .82);
  }
}
</style>
