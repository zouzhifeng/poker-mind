<template>
  <div class="max-w-2xl mx-auto p-4 md:p-6">
    <div v-if="playerStore.loading" class="text-center py-10 text-[#8B8B9B]">加载中...</div>
    <template v-else-if="playerStore.current">
      <button class="text-[#B8B8C4] hover:text-[#EDEDF2] mb-4" @click="$router.back()">← 返回</button>
      <h1 class="text-xl font-bold mb-6">编辑对手</h1>
      <PlayerForm :initial="playerStore.current" @submit="handleUpdate" @cancel="$router.back()" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMessage } from 'naive-ui'
import { usePlayerStore } from '../stores/player'
import PlayerForm from '../components/player/PlayerForm.vue'

const route = useRoute()
const router = useRouter()
const playerStore = usePlayerStore()
const message = useMessage()

async function handleUpdate(data: any) {
  await playerStore.update(playerStore.current!.id, data)
  message.success('更新成功')
  router.push(`/players/${playerStore.current!.id}`)
}

onMounted(async () => {
  await playerStore.fetchById(route.params.id as string)
})
</script>
