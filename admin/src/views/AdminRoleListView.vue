<template>
  <div>
    <AdminPageHeader title="后台角色" description="集中配置后台菜单与操作权限，再将角色分配给后台账号。">
      <button
        v-if="authStore.hasPermission('admin:admin-role:create')"
        class="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
        type="button"
        @click="openCreate"
      >
        <Plus :size="17" aria-hidden="true" />
        添加后台角色
      </button>
    </AdminPageHeader>

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="overflow-x-auto">
        <table class="min-w-[820px] w-full text-sm">
          <thead class="bg-gray-50 text-left">
            <tr>
              <th class="px-4 py-3 font-medium text-gray-500">角色</th>
              <th class="px-4 py-3 font-medium text-gray-500">编码</th>
              <th class="px-4 py-3 font-medium text-gray-500">菜单与操作权限</th>
              <th class="px-4 py-3 font-medium text-gray-500">账号数</th>
              <th class="px-4 py-3 font-medium text-gray-500">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="role in roles" :key="role.code" class="border-t border-gray-100 hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <span class="font-medium">{{ role.name }}</span>
                  <span v-if="role.isSystem" class="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">系统</span>
                </div>
              </td>
              <td class="px-4 py-3 font-mono text-xs text-gray-500">{{ role.code }}</td>
              <td class="px-4 py-3">
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="permission in role.permissions"
                    :key="permission"
                    class="rounded-full px-2 py-0.5 text-xs"
                    :class="permissionClass(permission)"
                  >{{ permissionName(permission) }}</span>
                  <span v-if="!role.permissions.length" class="text-xs text-gray-400">无权限</span>
                </div>
              </td>
              <td class="px-4 py-3 text-gray-500">{{ role._count?.users || 0 }}</td>
              <td class="px-4 py-3">
                <div class="flex gap-3">
                  <button
                    v-if="authStore.hasPermission('admin:admin-role:update')"
                    class="text-xs text-blue-600 hover:underline"
                    type="button"
                    @click="openEdit(role)"
                  >配置权限</button>
                  <button
                    v-if="!role.isSystem && authStore.hasPermission('admin:admin-role:delete')"
                    class="text-xs text-red-600 hover:underline"
                    type="button"
                    @click="handleDelete(role)"
                  >删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!roles.length" class="p-8 text-center text-gray-400">暂无后台角色</div>
      </div>
    </div>

    <div v-if="showEditor" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h3 class="mb-5 text-lg font-semibold">{{ editingCode ? '配置后台角色' : '添加后台角色' }}</h3>

        <div class="space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-sm font-medium text-gray-700">角色名称 *</label>
              <input v-model="form.name" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="例如：运营管理员" />
            </div>
            <div>
              <label class="mb-1 block text-sm font-medium text-gray-700">角色编码 *</label>
              <input
                v-model="form.code"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm disabled:bg-gray-100 disabled:text-gray-500"
                :disabled="Boolean(editingCode)"
                placeholder="例如：operations-admin"
              />
              <p class="mt-1 text-xs text-gray-400">仅支持小写字母、数字和连字符，创建后不能修改</p>
            </div>
          </div>

          <div
            v-for="group in permissionGroups"
            :key="group.group"
            class="rounded-lg border border-gray-200 p-3"
          >
            <div class="mb-2 flex items-center justify-between gap-3">
              <label class="text-sm font-medium text-gray-700">{{ group.group }}</label>
              <div class="flex items-center gap-3">
                <button class="text-xs text-blue-600 hover:underline" type="button" @click="toggleGroup(group, true)">全选</button>
                <button class="text-xs text-gray-500 hover:underline" type="button" @click="toggleGroup(group, false)">清空</button>
              </div>
            </div>
            <div class="grid gap-2 sm:grid-cols-2">
              <label
                v-for="item in group.items"
                :key="item.code"
                class="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 hover:bg-gray-50"
              >
                <input v-model="form.permissions" type="checkbox" :value="item.code" class="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600" />
                <span class="min-w-0">
                  <span class="block text-sm text-gray-700">{{ item.name }}</span>
                  <span class="block break-all font-mono text-[10px] text-gray-400">{{ item.code }}</span>
                </span>
              </label>
            </div>
          </div>
        </div>

        <p v-if="error" class="mt-3 text-sm text-red-500">{{ error }}</p>
        <div class="mt-6 flex justify-end gap-2">
          <button class="px-4 py-2 text-sm text-gray-600 hover:text-gray-900" type="button" @click="closeEditor">取消</button>
          <button
            class="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            type="button"
            :disabled="saving"
            @click="saveRole"
          >保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Plus } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import AdminPageHeader from '../components/AdminPageHeader.vue'
import * as adminApi from '../api/admin'
import type { BackendRole, PermissionGroup } from '../api/admin'
import { useAdminAuthStore } from '../stores/auth'

const authStore = useAdminAuthStore()
const router = useRouter()
const roles = ref<BackendRole[]>([])
const permissionGroups = ref<PermissionGroup[]>([])
const showEditor = ref(false)
const editingCode = ref('')
const saving = ref(false)
const error = ref('')
const form = reactive({
  code: '',
  name: '',
  permissions: [] as string[],
})

const groupStyles: Record<string, string> = {
  后台菜单: 'bg-blue-50 text-blue-700',
  后台操作: 'bg-violet-50 text-violet-700',
}

function permissionClass(code: string) {
  for (const group of permissionGroups.value) {
    if (group.items.some((item) => item.code === code)) {
      return groupStyles[group.group] || 'bg-gray-100 text-gray-600'
    }
  }
  return 'bg-gray-100 text-gray-600'
}

function permissionName(code: string) {
  for (const group of permissionGroups.value) {
    const item = group.items.find((item) => item.code === code)
    if (item) return item.name
  }
  return code
}

async function loadRoles() {
  const result = await adminApi.fetchBackendRoles()
  roles.value = result.roles
  permissionGroups.value = result.permissionGroups
}

function openCreate() {
  editingCode.value = ''
  form.code = ''
  form.name = ''
  form.permissions = []
  error.value = ''
  showEditor.value = true
}

function openEdit(role: BackendRole) {
  editingCode.value = role.code
  form.code = role.code
  form.name = role.name
  form.permissions = [...role.permissions]
  error.value = ''
  showEditor.value = true
}

function closeEditor() {
  showEditor.value = false
}

function toggleGroup(group: PermissionGroup, checked: boolean) {
  const codes = group.items.map((item) => item.code)
  const current = new Set(form.permissions)
  if (checked) codes.forEach((code) => current.add(code))
  else codes.forEach((code) => current.delete(code))
  form.permissions = [...current]
}

async function saveRole() {
  error.value = ''
  if (!form.name.trim() || !form.code.trim()) {
    error.value = '请填写角色名称和编码'
    return
  }

  saving.value = true
  try {
    if (editingCode.value) {
      await adminApi.updateBackendRole(editingCode.value, {
        name: form.name.trim(),
        permissions: form.permissions,
      })
    } else {
      await adminApi.createBackendRole({
        code: form.code.trim(),
        name: form.name.trim(),
        permissions: form.permissions,
      })
    }
    if (editingCode.value && editingCode.value === authStore.user?.roleCode) {
      const admin = await adminApi.fetchAdminMe()
      authStore.setUser(admin)
      if (!authStore.hasPermission('admin:menu:admin-role')) {
        closeEditor()
        await router.replace(authStore.defaultAccessPath)
        return
      }
    }
    closeEditor()
    await loadRoles()
  } catch (err: any) {
    error.value = err.response?.data?.error || '保存失败'
  } finally {
    saving.value = false
  }
}

async function handleDelete(role: BackendRole) {
  if (!window.confirm(`确定删除后台角色“${role.name}”吗？`)) return
  try {
    await adminApi.deleteBackendRole(role.code)
    await loadRoles()
  } catch (err: any) {
    window.alert(err.response?.data?.error || '删除失败')
  }
}

onMounted(loadRoles)
</script>
