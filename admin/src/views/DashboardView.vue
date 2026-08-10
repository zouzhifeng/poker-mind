<template>
  <div>
    <AdminPageHeader
      title="概览"
      :description="`欢迎回来，${authStore.user?.nickname || authStore.user?.username || '管理员'}。这里汇总后台的关键状态。`"
    />

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <article v-if="authStore.hasPermission('admin:menu:user')" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-slate-500">前台用户总数</p>
            <p class="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{{ stats.userCount }}</p>
          </div>
          <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <UsersRound :size="20" aria-hidden="true" />
          </span>
        </div>
        <p class="mt-4 text-xs text-slate-400">当前系统内的全部前台账号</p>
      </article>

      <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-slate-500">当前管理员</p>
            <p class="mt-3 truncate text-xl font-semibold text-slate-950">{{ authStore.user?.nickname || '管理员' }}</p>
          </div>
          <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <ShieldCheck :size="20" aria-hidden="true" />
          </span>
        </div>
        <p class="mt-4 truncate text-xs text-slate-400">账号：{{ authStore.user?.username }}</p>
      </article>

      <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-slate-500">可用管理模块</p>
            <p class="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{{ availableModuleCount }}</p>
          </div>
          <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
            <PanelsTopLeft :size="20" aria-hidden="true" />
          </span>
        </div>
        <p class="mt-4 text-xs text-slate-400">由当前后台账号权限动态决定</p>
      </article>
    </div>

    <section class="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="flex items-start gap-3">
        <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <CircleCheck :size="18" aria-hidden="true" />
        </span>
        <div>
          <h2 class="text-sm font-semibold text-slate-900">后台服务运行正常</h2>
          <p class="mt-1 text-sm leading-6 text-slate-500">
            所有管理模块已集中到左侧导航。页面内仅保留与当前任务直接相关的操作。
          </p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CircleCheck, PanelsTopLeft, ShieldCheck, UsersRound } from 'lucide-vue-next'
import AdminPageHeader from '../components/AdminPageHeader.vue'
import * as adminApi from '../api/admin'
import { useAdminAuthStore } from '../stores/auth'

const authStore = useAdminAuthStore()
const stats = ref({ userCount: 0 })

const availableModuleCount = computed(() => [
  'admin:menu:dashboard',
  'admin:menu:user',
  'admin:menu:role',
  'admin:menu:admin-user',
  'admin:menu:admin-role',
  'admin:menu:ai-logs',
].filter((permission) => authStore.hasPermission(permission)).length)

onMounted(async () => {
  if (authStore.hasPermission('admin:menu:user')) {
    const result = await adminApi.fetchUsers(1, 1)
    stats.value.userCount = result.total
  }
})
</script>
