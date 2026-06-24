<template>
  <div class="max-w-2xl mx-auto p-4 md:p-6">
    <button class="text-[#B8B8C4] hover:text-[#EDEDF2] mb-4" @click="$router.back()">← 返回</button>
    <h1 class="text-xl font-bold mb-6">新建对手</h1>
    <PlayerForm @submit="handleCreate" @cancel="$router.back()" />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useMessage } from 'naive-ui'
import { usePlayerStore } from '../stores/player'
import PlayerForm from '../components/player/PlayerForm.vue'

const router = useRouter()
const playerStore = usePlayerStore()
const message = useMessage()

async function handleCreate(data: any) {
  const player = await playerStore.create(data)
  message.success('创建成功')
  router.push(`/players/${player.id}`)
}
</script>
