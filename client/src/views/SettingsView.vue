<template>
  <div class="max-w-2xl mx-auto p-4 md:p-6">
    <h1 class="text-xl font-bold mb-6">设置</h1>
    <n-card>
      <div class="space-y-4">
        <div>
          <div class="text-sm text-[#71717A] mb-1">用户名</div>
          <div>{{ authStore.user?.username }}</div>
        </div>
        <div>
          <div class="text-sm text-[#71717A] mb-1">昵称</div>
          <div>{{ authStore.user?.nickname }}</div>
        </div>
        <n-divider />
        <n-button type="error" secondary @click="handleLogout">退出登录</n-button>
      </div>
    </n-card>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { NCard, NButton, NDivider } from 'naive-ui'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const router = useRouter()

function handleLogout() {
  authStore.logout()
  router.push('/login')
}
</script>
