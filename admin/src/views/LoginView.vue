<template>
  <div class="min-h-screen bg-gray-100 flex items-center justify-center p-4">
    <div class="w-full max-w-sm">
      <h1 class="text-2xl font-bold text-center mb-2">PokerMind</h1>
      <p class="text-center text-gray-500 mb-8">后台管理</p>
      <div class="bg-white rounded-lg shadow p-6">
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">用户名</label>
            <input v-model="form.username" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="管理员用户名" autocomplete="username" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">密码</label>
            <input v-model="form.password" type="password" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="管理员密码" autocomplete="current-password" />
          </div>
          <button
            class="w-full bg-blue-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            :disabled="loading"
            @click="handleLogin"
          >登录</button>
        </div>
        <p v-if="error" class="mt-3 text-sm text-center text-red-500">{{ error }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import * as adminApi from '../api/admin'
import { useAdminAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAdminAuthStore()
const form = reactive({ username: '', password: '' })
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    const result = await adminApi.login(form.username, form.password)
    const hasAdminAccess = (result.admin.permissions || []).some((p: string) => p.startsWith('admin:'))
    if (!hasAdminAccess) {
      error.value = '无后台管理权限'
      return
    }
    authStore.setSession(result.token, result.admin)
    router.push(authStore.defaultAccessPath)
  } catch (err: any) {
    error.value = err.response?.data?.error || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>
