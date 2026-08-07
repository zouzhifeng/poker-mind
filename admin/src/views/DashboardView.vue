<template>
  <div class="min-h-screen bg-gray-100">
    <div class="bg-white shadow">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <h1 class="text-lg font-bold">PokerMind 后台管理</h1>
        <div class="flex gap-3">
          <template v-if="authStore.hasPermission('admin:menu:user')">
            <router-link to="/users" class="text-sm text-gray-600 hover:text-gray-900">前台账号</router-link>
          </template>
          <template v-if="authStore.hasPermission('admin:menu:admin-user')">
            <router-link to="/admin-users" class="text-sm text-gray-600 hover:text-gray-900">后台账号</router-link>
          </template>
          <template v-if="authStore.hasPermission('admin:menu:role')">
            <router-link to="/roles" class="text-sm text-gray-600 hover:text-gray-900">角色管理</router-link>
          </template>
          <template v-if="authStore.hasPermission('admin:ai-logs:view')">
            <router-link to="/ai-analysis-logs" class="text-sm text-gray-600 hover:text-gray-900">AI 分析日志</router-link>
          </template>
          <button class="text-sm text-gray-500 hover:text-gray-700" @click="logout">退出</button>
        </div>
      </div>
    </div>
    <div class="max-w-6xl mx-auto px-4 py-8">
      <h2 class="text-lg font-semibold mb-4">概览</h2>
      <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
        <router-link v-if="authStore.hasPermission('admin:menu:user')" to="/users" class="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow">
          <div class="text-3xl font-bold text-blue-600">{{ stats.userCount }}</div>
          <div class="text-sm text-gray-500 mt-1">前台用户总数</div>
        </router-link>
        <router-link v-if="authStore.hasPermission('admin:user:create')" to="/users/new" class="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow">
          <div class="text-2xl font-bold text-green-600">+</div>
          <div class="text-sm text-gray-500 mt-1">创建前台账号</div>
        </router-link>
        <router-link v-if="authStore.hasPermission('admin:admin-user:create')" to="/admin-users/new" class="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow">
          <div class="text-2xl font-bold text-indigo-600">@</div>
          <div class="text-sm text-gray-500 mt-1">创建后台账号</div>
        </router-link>
        <router-link v-if="authStore.hasPermission('admin:menu:role')" to="/roles" class="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow">
          <div class="text-2xl font-bold text-purple-600">⚿</div>
          <div class="text-sm text-gray-500 mt-1">前台角色与权限</div>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as adminApi from '../api/admin'
import { useAdminAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAdminAuthStore()
const stats = ref({ userCount: 0 })

function logout() {
  authStore.logout()
  router.push('/login')
}

onMounted(async () => {
  if (authStore.hasPermission('admin:menu:user')) {
    const result = await adminApi.fetchUsers(1, 1)
    stats.value.userCount = result.total
  }
})
</script>
