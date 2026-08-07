<template>
  <div class="min-h-screen bg-gray-100">
    <div class="bg-white shadow">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
        <router-link to="/admin-users" class="text-sm text-gray-500 hover:text-gray-700">← 返回</router-link>
        <h1 class="text-lg font-bold">创建后台账号</h1>
      </div>
    </div>
    <div class="max-w-2xl mx-auto px-4 py-8">
      <div class="bg-white rounded-lg shadow p-6">
        <div class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">用户名 *</label>
              <input v-model="form.username" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="登录用户名" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">昵称 *</label>
              <input v-model="form.nickname" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="显示名称" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">密码 *</label>
            <input v-model="form.password" type="password" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="初始密码（至少6位）" />
          </div>
          <div
            v-for="group in permissionGroups"
            :key="group.group"
            class="rounded-lg border border-gray-200 p-3"
          >
            <div class="mb-2 flex items-center justify-between">
              <label class="text-sm font-medium text-gray-700">{{ group.group }}</label>
              <button class="text-xs text-blue-600 hover:underline" @click="toggleGroup(group, true)">全选</button>
              <button class="text-xs text-gray-500 hover:underline" @click="toggleGroup(group, false)">清空</button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <label
                v-for="item in group.items"
                :key="item.code"
                class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-gray-50"
              >
                <input v-model="form.permissions" type="checkbox" :value="item.code" class="h-4 w-4 rounded border-gray-300 text-blue-600" />
                <span class="text-sm text-gray-700">{{ item.name }}</span>
              </label>
            </div>
          </div>
          <div class="flex gap-3 justify-end pt-2">
            <router-link to="/admin-users" class="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg">取消</router-link>
            <button
              class="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              :disabled="loading"
              @click="handleCreate"
            >创建</button>
          </div>
        </div>
        <p v-if="error" class="mt-3 text-sm text-red-500">{{ error }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as adminApi from '../api/admin'
import type { PermissionGroup } from '../api/admin'

const router = useRouter()
const form = reactive({ username: '', nickname: '', password: '', permissions: [] as string[] })
const permissionGroups = ref<PermissionGroup[]>([])
const loading = ref(false)
const error = ref('')

function toggleGroup(group: PermissionGroup, checked: boolean) {
  const codes = group.items.map((item) => item.code)
  const current = new Set(form.permissions)
  if (checked) codes.forEach((c) => current.add(c))
  else codes.forEach((c) => current.delete(c))
  form.permissions = [...current]
}

async function handleCreate() {
  error.value = ''
  if (!form.username || !form.nickname || form.password.length < 6) {
    error.value = '请填写所有必填项，密码至少6位'
    return
  }
  loading.value = true
  try {
    await adminApi.createBackendAdmin({ ...form })
    router.push('/admin-users')
  } catch (err: any) {
    error.value = err.response?.data?.error || '创建失败'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const result = await adminApi.fetchAdminPermissionGroups()
  permissionGroups.value = result.permissionGroups
})
</script>
