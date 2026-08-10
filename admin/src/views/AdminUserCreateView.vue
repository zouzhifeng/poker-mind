<template>
  <div>
    <AdminPageHeader title="创建后台账号" description="设置管理员登录信息并分配一个后台角色。" />

    <div class="max-w-2xl">
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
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
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">后台角色 *</label>
            <select v-model="form.roleCode" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white">
              <option value="" disabled>请选择后台角色</option>
              <option v-for="role in roles" :key="role.code" :value="role.code">{{ role.name }}</option>
            </select>
            <p class="mt-1 text-xs text-gray-400">菜单与操作权限由所选后台角色统一决定</p>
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
import AdminPageHeader from '../components/AdminPageHeader.vue'
import * as adminApi from '../api/admin'
import type { BackendRoleOption } from '../api/admin'

const router = useRouter()
const form = reactive({ username: '', nickname: '', password: '', roleCode: '' })
const roles = ref<BackendRoleOption[]>([])
const loading = ref(false)
const error = ref('')

async function handleCreate() {
  error.value = ''
  if (!form.username || !form.nickname || form.password.length < 6 || !form.roleCode) {
    error.value = '请填写所有必填项、选择后台角色，密码至少6位'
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
  const result = await adminApi.fetchBackendRoleOptions()
  roles.value = result.roles
  form.roleCode = roles.value[0]?.code || ''
})
</script>
