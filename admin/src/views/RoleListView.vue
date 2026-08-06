<template>
  <div class="min-h-screen bg-gray-100">
    <div class="bg-white shadow">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <router-link to="/" class="text-sm text-gray-500 hover:text-gray-700">← 返回</router-link>
          <div>
            <h1 class="text-lg font-bold">角色管理</h1>
            <p class="text-xs text-gray-400">配置角色能够访问的前台页面</p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <router-link to="/ai-analysis-logs" class="border border-teal-200 bg-teal-50 text-teal-700 px-4 py-1.5 rounded-lg text-sm hover:bg-teal-100">AI 分析日志</router-link>
          <button class="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700" @click="openCreate">
            添加角色
          </button>
        </div>
      </div>
    </div>

    <div class="max-w-6xl mx-auto px-4 py-6">
      <div class="bg-white rounded-lg shadow overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-gray-50 text-left">
            <tr>
              <th class="px-4 py-3 font-medium text-gray-500">角色</th>
              <th class="px-4 py-3 font-medium text-gray-500">编码</th>
              <th class="px-4 py-3 font-medium text-gray-500">页面访问权限</th>
              <th class="px-4 py-3 font-medium text-gray-500">用户数</th>
              <th class="px-4 py-3 font-medium text-gray-500">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="role in roles" :key="role.code" class="border-t border-gray-100 hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <span class="font-medium">{{ role.name }}</span>
                  <span v-if="role.isSystem" class="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">预置</span>
                </div>
              </td>
              <td class="px-4 py-3 font-mono text-xs text-gray-500">{{ role.code }}</td>
              <td class="px-4 py-3">
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="permission in role.permissions"
                    :key="permission"
                    class="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700"
                  >{{ pageName(permission) }}</span>
                  <span v-if="!role.permissions.length" class="text-xs text-gray-400">无页面权限</span>
                </div>
              </td>
              <td class="px-4 py-3 text-gray-500">{{ role._count?.users || 0 }}</td>
              <td class="px-4 py-3">
                <div class="flex gap-3">
                  <button class="text-xs text-blue-600 hover:underline" @click="openEdit(role)">配置权限</button>
                  <button
                    v-if="!role.isSystem"
                    class="text-xs text-red-600 hover:underline"
                    @click="handleDelete(role)"
                  >删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!roles.length" class="p-8 text-center text-gray-400">暂无角色</div>
      </div>
    </div>

    <div v-if="showEditor" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div class="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <h3 class="mb-5 text-lg font-semibold">{{ editingCode ? '配置角色' : '添加角色' }}</h3>

        <div class="space-y-4">
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">角色名称 *</label>
            <input v-model="form.name" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="例如：内容运营" />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">角色编码 *</label>
            <input
              v-model="form.code"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm disabled:bg-gray-100 disabled:text-gray-500"
              :disabled="Boolean(editingCode)"
              placeholder="例如：content-operator"
            />
            <p class="mt-1 text-xs text-gray-400">仅支持小写字母、数字和连字符，创建后不能修改</p>
          </div>
          <div>
            <label class="mb-2 block text-sm font-medium text-gray-700">页面访问权限</label>
            <div class="grid grid-cols-2 gap-2 rounded-lg border border-gray-200 p-3">
              <label
                v-for="page in pages"
                :key="page.code"
                class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 hover:bg-gray-50"
              >
                <input v-model="form.permissions" type="checkbox" :value="page.code" class="h-4 w-4 rounded border-gray-300 text-blue-600" />
                <span class="text-sm text-gray-700">{{ page.name }}</span>
              </label>
            </div>
          </div>
        </div>

        <p v-if="error" class="mt-3 text-sm text-red-500">{{ error }}</p>
        <div class="mt-6 flex justify-end gap-2">
          <button class="px-4 py-2 text-sm text-gray-600 hover:text-gray-900" @click="closeEditor">取消</button>
          <button
            class="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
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
import * as adminApi from '../api/admin'
import type { AdminRole, PagePermission } from '../api/admin'

const roles = ref<AdminRole[]>([])
const pages = ref<PagePermission[]>([])
const showEditor = ref(false)
const editingCode = ref('')
const saving = ref(false)
const error = ref('')
const form = reactive({
  code: '',
  name: '',
  permissions: [] as string[],
})

function pageName(code: string) {
  return pages.value.find((page) => page.code === code)?.name || code
}

async function loadRoles() {
  const result = await adminApi.fetchRoles()
  roles.value = result.roles
  pages.value = result.pages
}

function openCreate() {
  editingCode.value = ''
  form.code = ''
  form.name = ''
  form.permissions = []
  error.value = ''
  showEditor.value = true
}

function openEdit(role: AdminRole) {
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

async function saveRole() {
  error.value = ''
  if (!form.name.trim() || !form.code.trim()) {
    error.value = '请填写角色名称和编码'
    return
  }

  saving.value = true
  try {
    if (editingCode.value) {
      await adminApi.updateRole(editingCode.value, {
        name: form.name.trim(),
        permissions: form.permissions,
      })
    } else {
      await adminApi.createRole({
        code: form.code.trim(),
        name: form.name.trim(),
        permissions: form.permissions,
      })
    }
    closeEditor()
    await loadRoles()
  } catch (err: any) {
    error.value = err.response?.data?.error || '保存失败'
  } finally {
    saving.value = false
  }
}

async function handleDelete(role: AdminRole) {
  if (!window.confirm(`确定删除角色“${role.name}”吗？`)) return
  try {
    await adminApi.deleteRole(role.code)
    await loadRoles()
  } catch (err: any) {
    window.alert(err.response?.data?.error || '删除失败')
  }
}

onMounted(loadRoles)
</script>
