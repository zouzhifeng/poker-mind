<template>
  <div class="min-h-screen bg-gray-100">
    <div class="bg-white shadow">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <router-link to="/" class="text-sm text-gray-500 hover:text-gray-700">← 返回</router-link>
          <h1 class="text-lg font-bold">账号管理</h1>
        </div>
        <router-link to="/users/new" class="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700">创建账号</router-link>
      </div>
    </div>
    <div class="max-w-6xl mx-auto px-4 py-6">
      <div class="bg-white rounded-lg shadow overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-gray-50 text-left">
            <tr>
              <th class="px-4 py-3 font-medium text-gray-500">用户名</th>
              <th class="px-4 py-3 font-medium text-gray-500">昵称</th>
              <th class="px-4 py-3 font-medium text-gray-500">角色</th>
              <th class="px-4 py-3 font-medium text-gray-500">状态</th>
              <th class="px-4 py-3 font-medium text-gray-500">创建时间</th>
              <th class="px-4 py-3 font-medium text-gray-500">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.id" class="border-t border-gray-100 hover:bg-gray-50">
              <td class="px-4 py-3">{{ user.username }}</td>
              <td class="px-4 py-3">{{ user.nickname }}</td>
              <td class="px-4 py-3">
                <span class="text-xs px-2 py-0.5 rounded-full" :class="user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'">
                  {{ user.role === 'admin' ? '管理员' : '用户' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span class="text-xs px-2 py-0.5 rounded-full" :class="user.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                  {{ user.status === 'active' ? '正常' : '禁用' }}
                </span>
              </td>
              <td class="px-4 py-3 text-gray-500">{{ formatDate(user.createdAt) }}</td>
              <td class="px-4 py-3">
                <div class="flex gap-2">
                  <button
                    class="text-xs hover:underline"
                    :class="user.status === 'active' ? 'text-red-600' : 'text-green-600'"
                    @click="toggleStatus(user)"
                  >{{ user.status === 'active' ? '禁用' : '启用' }}</button>
                  <button class="text-xs text-blue-600 hover:underline" @click="showReset(user)">重置密码</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="users.length === 0" class="p-8 text-center text-gray-400">暂无用户</div>
      </div>
    </div>

    <div v-if="resetUser" class="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-lg p-6 w-80">
        <h3 class="font-semibold mb-4">重置密码 - {{ resetUser.username }}</h3>
        <input v-model="newPassword" type="password" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4" placeholder="新密码（至少6位）" />
        <div class="flex justify-end gap-2">
          <button class="px-4 py-1.5 text-sm text-gray-600 hover:text-gray-900" @click="resetUser = null; newPassword = ''">取消</button>
          <button class="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700" @click="handleReset">确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as adminApi from '../api/admin'
import type { AdminUser } from '../api/admin'

const router = useRouter()
const users = ref<AdminUser[]>([])
const resetUser = ref<AdminUser | null>(null)
const newPassword = ref('')

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('zh-CN')
}

async function toggleStatus(user: AdminUser) {
  const newStatus = user.status === 'active' ? 'disabled' : 'active'
  await adminApi.updateUser(user.id, { status: newStatus })
  user.status = newStatus
}

function showReset(user: AdminUser) {
  resetUser.value = user
  newPassword.value = ''
}

async function handleReset() {
  if (!resetUser.value || newPassword.value.length < 6) return
  await adminApi.resetPassword(resetUser.value.id, newPassword.value)
  alert('密码重置成功')
  resetUser.value = null
  newPassword.value = ''
}

onMounted(async () => {
  const result = await adminApi.fetchUsers()
  users.value = result.items
})
</script>
