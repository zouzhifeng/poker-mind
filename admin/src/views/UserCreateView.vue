<template>
  <div>
    <AdminPageHeader title="创建前台账号" description="设置登录信息并分配一个前台角色。" />

    <div class="max-w-2xl">
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">用户名 *</label>
            <input v-model="form.username" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="登录用户名" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">昵称 *</label>
            <input v-model="form.nickname" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="显示名称" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">密码 *</label>
            <input v-model="form.password" type="password" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="初始密码（至少6位）" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">角色</label>
            <select v-model="form.role" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option v-for="role in roles" :key="role.code" :value="role.code">{{ role.name }}</option>
            </select>
            <p class="mt-1 text-xs text-gray-400">页面访问权限可在“角色管理”中配置</p>
          </div>
          <div class="flex gap-3 justify-end pt-2">
            <router-link to="/users" class="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg">取消</router-link>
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

const router = useRouter()
const form = reactive({ username: '', nickname: '', password: '', role: 'user' })
const loading = ref(false)
const error = ref('')
const roles = ref<adminApi.AdminRole[]>([])

async function handleCreate() {
  error.value = ''
  if (!form.username || !form.nickname || form.password.length < 6) {
    error.value = '请填写所有必填项，密码至少6位'
    return
  }
  loading.value = true
  try {
    await adminApi.createUser({ username: form.username, nickname: form.nickname, password: form.password, role: form.role })
    router.push('/users')
  } catch (err: any) {
    error.value = err.response?.data?.error || '创建失败'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const result = await adminApi.fetchRoles()
  roles.value = result.roles
  if (!roles.value.some((role) => role.code === form.role) && roles.value.length) {
    form.role = roles.value[0].code
  }
})
</script>
