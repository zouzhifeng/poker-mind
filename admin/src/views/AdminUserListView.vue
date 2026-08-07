<template>
  <div class="min-h-screen bg-gray-100">
    <div class="bg-white shadow">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <router-link to="/" class="text-sm text-gray-500 hover:text-gray-700">← 返回</router-link>
          <div>
            <h1 class="text-lg font-bold">后台账号管理</h1>
            <p class="text-xs text-gray-400">管理系统后台管理员账号及其权限</p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <router-link v-if="authStore.hasPermission('admin:user:create')" to="/users/new" class="border border-blue-200 bg-blue-50 text-blue-700 px-4 py-1.5 rounded-lg text-sm hover:bg-blue-100">前台账号</router-link>
          <router-link v-if="authStore.hasPermission('admin:admin-user:create')" to="/admin-users/new" class="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700">创建后台账号</router-link>
        </div>
      </div>
    </div>

    <div class="max-w-6xl mx-auto px-4 py-6">
      <div class="bg-white rounded-lg shadow overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-gray-50 text-left">
            <tr>
              <th class="px-4 py-3 font-medium text-gray-500">用户名</th>
              <th class="px-4 py-3 font-medium text-gray-500">昵称</th>
              <th class="px-4 py-3 font-medium text-gray-500">权限</th>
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
                <div class="flex flex-wrap gap-1">
                  <span
                    v-for="code in admin.permissions"
                    :key="code"
                    class="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] text-purple-700"
                  >{{ permissionName(code) }}</span>
                  <span v-if="!admin.permissions.length" class="text-xs text-gray-400">无权限</span>
                </div>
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
                    <button class="text-xs text-blue-600 hover:underline" @click="openEdit(admin)">配置权限</button>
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

    <div v-if="editingAdmin" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div class="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <h3 class="mb-5 text-lg font-semibold">配置权限 - {{ editingAdmin.username }}</h3>
        <div
          v-for="group in permissionGroups"
          :key="group.group"
          class="mb-4 rounded-lg border border-gray-200 p-3"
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
              <input v-model="editPermissions" type="checkbox" :value="item.code" class="h-4 w-4 rounded border-gray-300 text-blue-600" />
              <span class="text-sm text-gray-700">{{ item.name }}</span>
            </label>
          </div>
        </div>
        <div class="mt-6 flex justify-end gap-2">
          <button class="px-4 py-2 text-sm text-gray-600 hover:text-gray-900" @click="editingAdmin = null">取消</button>
          <button class="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700" @click="savePermissions">保存</button>
        </div>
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
import * as adminApi from '../api/admin'
import type { BackendAdmin, PermissionGroup } from '../api/admin'
import { useAdminAuthStore } from '../stores/auth'

const authStore = useAdminAuthStore()
const admins = ref<BackendAdmin[]>([])
const permissionGroups = ref<PermissionGroup[]>([])
const editingAdmin = ref<BackendAdmin | null>(null)
const editPermissions = ref<string[]>([])
const resetAdmin = ref<BackendAdmin | null>(null)
const newPassword = ref('')

function permissionName(code: string) {
  for (const group of permissionGroups.value) {
    const item = group.items.find((i) => i.code === code)
    if (item) return item.name
  }
  return code
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('zh-CN')
}

async function load() {
  const [adminResult, groupResult] = await Promise.all([
    adminApi.fetchBackendAdmins(),
    adminApi.fetchAdminPermissionGroups(),
  ])
  admins.value = adminResult.items
  permissionGroups.value = groupResult.permissionGroups
}

function toggleGroup(group: PermissionGroup, checked: boolean) {
  const codes = group.items.map((item) => item.code)
  const current = new Set(editPermissions.value)
  if (checked) codes.forEach((c) => current.add(c))
  else codes.forEach((c) => current.delete(c))
  editPermissions.value = [...current]
}

function openEdit(admin: BackendAdmin) {
  editingAdmin.value = admin
  editPermissions.value = [...admin.permissions]
}

async function savePermissions() {
  if (!editingAdmin.value) return
  await adminApi.updateBackendAdmin(editingAdmin.value.id, { permissions: editPermissions.value })
  editingAdmin.value = null
  await load()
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
