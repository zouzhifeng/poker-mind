<template>
  <div class="min-h-screen bg-slate-50 text-slate-950 lg:flex">
    <button
      v-if="sidebarOpen"
      class="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"
      type="button"
      aria-label="关闭导航菜单"
      @click="sidebarOpen = false"
    />

    <aside
      class="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800 bg-slate-950 text-slate-200 transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
      :aria-hidden="!sidebarAccessible"
      :inert="!sidebarAccessible"
    >
      <div class="flex h-20 items-center justify-between border-b border-slate-800 px-5">
        <router-link to="/" class="flex min-w-0 items-center gap-3" @click="sidebarOpen = false">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-950/30">
            <Spade :size="20" :stroke-width="2.2" aria-hidden="true" />
          </span>
          <span class="min-w-0">
            <span class="block truncate text-base font-semibold tracking-tight text-white">PokerMind</span>
            <span class="block text-xs text-slate-400">后台管理</span>
          </span>
        </router-link>
        <button
          class="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          type="button"
          aria-label="关闭导航菜单"
          @click="sidebarOpen = false"
        >
          <X :size="19" aria-hidden="true" />
        </button>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-5" aria-label="后台主导航">
        <div v-for="group in visibleGroups" :key="group.label" class="mb-6 last:mb-0">
          <p class="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            {{ group.label }}
          </p>
          <div class="space-y-1">
            <router-link
              v-for="item in group.items"
              :key="item.path"
              :to="item.path"
              class="group flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              :class="isActive(item.path) ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'"
              :aria-current="isActive(item.path) ? 'page' : undefined"
              @click="sidebarOpen = false"
            >
              <component :is="item.icon" :size="18" :stroke-width="2" aria-hidden="true" />
              <span>{{ item.label }}</span>
            </router-link>
          </div>
        </div>
      </nav>

      <div class="border-t border-slate-800 p-3">
        <div class="mb-2 flex items-center gap-3 rounded-lg px-3 py-2.5">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold text-slate-100">
            {{ userInitial }}
          </span>
          <span class="min-w-0">
            <span class="block truncate text-sm font-medium text-slate-100">{{ userDisplayName }}</span>
            <span class="block truncate text-xs text-slate-500">{{ authStore.user?.username }}</span>
          </span>
        </div>
        <button
          class="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          type="button"
          @click="logout"
        >
          <LogOut :size="18" aria-hidden="true" />
          <span>退出登录</span>
        </button>
      </div>
    </aside>

    <div class="min-w-0 flex-1" :inert="sidebarOpen && !isDesktop">
      <header class="sticky top-0 z-30 flex h-16 items-center border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:hidden">
        <button
          class="mr-3 rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          type="button"
          aria-label="打开导航菜单"
          @click="sidebarOpen = true"
        >
          <Menu :size="21" aria-hidden="true" />
        </button>
        <div>
          <p class="text-sm font-semibold text-slate-950">PokerMind</p>
          <p class="text-xs text-slate-500">后台管理</p>
        </div>
      </header>

      <main class="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div class="mx-auto w-full max-w-[1440px]">
          <router-view />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  FileClock,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Spade,
  UserCog,
  UsersRound,
  X,
} from 'lucide-vue-next'
import * as adminApi from '../api/admin'
import { useAdminAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAdminAuthStore()
const sidebarOpen = ref(false)
const isDesktop = ref(false)
let desktopMediaQuery: MediaQueryList | null = null

const navigationGroups = [
  {
    label: '工作台',
    items: [
      { label: '概览', path: '/', permission: 'admin:menu:dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: '前台管理',
    items: [
      { label: '前台账号', path: '/users', permission: 'admin:menu:user', icon: UsersRound },
      { label: '前台角色', path: '/roles', permission: 'admin:menu:role', icon: ShieldCheck },
    ],
  },
  {
    label: '后台管理',
    items: [
      { label: '后台账号', path: '/admin-users', permission: 'admin:menu:admin-user', icon: UserCog },
      { label: '后台角色', path: '/admin-roles', permission: 'admin:menu:admin-role', icon: KeyRound },
    ],
  },
  {
    label: '系统记录',
    items: [
      { label: 'AI 分析日志', path: '/ai-analysis-logs', permission: 'admin:menu:ai-logs', icon: FileClock },
    ],
  },
]

const visibleGroups = computed(() => navigationGroups
  .map((group) => ({
    ...group,
    items: group.items.filter((item) => authStore.hasPermission(item.permission)),
  }))
  .filter((group) => group.items.length > 0))

const userDisplayName = computed(() => authStore.user?.nickname || authStore.user?.username || '管理员')
const userInitial = computed(() => userDisplayName.value.slice(0, 1).toUpperCase())
const sidebarAccessible = computed(() => isDesktop.value || sidebarOpen.value)

function isActive(path: string) {
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(`${path}/`)
}

function logout() {
  authStore.logout()
  router.push('/login')
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') sidebarOpen.value = false
}

function handleDesktopChange(event: MediaQueryListEvent | MediaQueryList) {
  isDesktop.value = event.matches
  if (event.matches) sidebarOpen.value = false
}

watch(() => route.fullPath, () => {
  sidebarOpen.value = false
})

onMounted(() => {
  desktopMediaQuery = window.matchMedia('(min-width: 1024px)')
  handleDesktopChange(desktopMediaQuery)
  desktopMediaQuery.addEventListener('change', handleDesktopChange)
  window.addEventListener('keydown', handleKeydown)
  void adminApi.fetchAdminMe()
    .then((admin) => authStore.setUser(admin))
    .catch(() => undefined)
})

onBeforeUnmount(() => {
  desktopMediaQuery?.removeEventListener('change', handleDesktopChange)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  aside {
    transition-duration: 0.01ms;
  }
}
</style>
