<template>
  <div>
    <AdminPageHeader title="后台账号" description="管理后台管理员账号、所属角色与启用状态。">
      <router-link
        v-if="authStore.hasPermission('admin:admin-user:create')"
        to="/admin-users/new"
        class="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
      >
        <Plus :size="17" aria-hidden="true" />
        创建后台账号
      </router-link>
    </AdminPageHeader>

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="overflow-x-auto">
        <table class="min-w-[920px] w-full text-sm">
          <thead class="bg-gray-50 text-left">
            <tr>
              <th class="px-4 py-3 font-medium text-gray-500">用户名</th>
              <th class="px-4 py-3 font-medium text-gray-500">昵称</th>
              <th class="px-4 py-3 font-medium text-gray-500">后台角色</th>
              <th class="px-4 py-3 font-medium text-gray-500">状态</th>
              <th class="px-4 py-3 font-medium text-gray-500">创建时间</th>
              <th class="px-4 py-3 font-medium text-gray-500">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="admin in admins" :key="admin.id" class="border-t border-gray-100 hover:bg-gray-50">
              <td class="px-4 py-3 font-medium">{{ admin.username }}</td>
              <td class="px-4 py-3">{{ admin.nickname }}</td>
              <td class="px-4 py-3">
                <select
                  v-if="authStore.hasPermission('admin:admin-user:update')"
                  v-model="admin.roleCode"
                  class="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                  @change="changeRole(admin)"
                >
                  <option v-for="role in roles" :key="role.code" :value="role.code">{{ role.name }}</option>
                </select>
                <span v-else class="text-xs text-gray-600">{{ admin.roleName }}</span>
              </td>
              <td class="px-4 py-3">
                <span class="text-xs px-2 py-0.5 rounded-full" :class="admin.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                  {{ admin.status === 'active' ? '正常' : '禁用' }}
                </span>
              </td>
              <td class="px-4 py-3 text-gray-500">{{ formatDate(admin.createdAt) }}</td>
              <td class="px-4 py-3">
                <div class="flex gap-2">
                  <template v-if="authStore.hasPermission('admin:admin-user:update')">
                    <button
                      class="text-xs hover:underline"
                      :class="admin.status === 'active' ? 'text-red-600' : 'text-green-600'"
                      @click="toggleStatus(admin)"
                    >{{ admin.status === 'active' ? '禁用' : '启用' }}</button>
                  </template>
                  <template v-if="authStore.hasPermission('admin:admin-user:reset-pwd')">
                    <button class="text-xs text-blue-600 hover:underline" @click="showReset(admin)">重置密码</button>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="admins.length === 0" class="p-8 text-center text-gray-400">暂无后台账号</div>
      </div>
    </div>

    <div v-if="resetAdmin" class="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-lg p-6 w-80">
        <h3 class="font-semibold mb-4">重置密码 - {{ resetAdmin.username }}</h3>
        <input v-model="newPassword" type="password" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4" placeholder="新密码（至少6位）" />
        <div class="flex justify-end gap-2">
          <button class="px-4 py-1.5 text-sm text-gray-600 hover:text-gray-900" @click="resetAdmin = null; newPassword = ''">取消</button>
          <button class="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700" @click="handleReset">确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Plus } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import AdminPageHeader from '../components/AdminPageHeader.vue'
import * as adminApi from '../api/admin'
import type { BackendAdmin, BackendRoleOption } from '../api/admin'
import { useAdminAuthStore } from '../stores/auth'

const authStore = useAdminAuthStore()
const router = useRouter()
const admins = ref<BackendAdmin[]>([])
const roles = ref<BackendRoleOption[]>([])
const resetAdmin = ref<BackendAdmin | null>(null)
const newPassword = ref('')

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('zh-CN')
}

async function load() {
  const [adminResult, roleResult] = await Promise.all([
    adminApi.fetchBackendAdmins(),
    adminApi.fetchBackendRoleOptions(),
  ])
  admins.value = adminResult.items
  roles.value = roleResult.roles
}

async function changeRole(admin: BackendAdmin) {
  const updated = await adminApi.updateBackendAdmin(admin.id, { roleCode: admin.roleCode })
  admin.roleName = updated.roleName
  if (admin.id === authStore.user?.id) {
    const currentAdmin = await adminApi.fetchAdminMe()
    authStore.setUser(currentAdmin)
    if (!authStore.hasPermission('admin:menu:admin-user')) {
      await router.replace(authStore.defaultAccessPath)
    }
  }
}

async function toggleStatus(admin: BackendAdmin) {
  const newStatus = admin.status === 'active' ? 'disabled' : 'active'
  await adminApi.updateBackendAdmin(admin.id, { status: newStatus })
  admin.status = newStatus
}

function showReset(admin: BackendAdmin) {
  resetAdmin.value = admin
  newPassword.value = ''
}

async function handleReset() {
  if (!resetAdmin.value || newPassword.value.length < 6) return
  await adminApi.resetBackendAdminPassword(resetAdmin.value.id, newPassword.value)
  alert('密码重置成功')
  resetAdmin.value = null
  newPassword.value = ''
}

onMounted(load)
</script>
