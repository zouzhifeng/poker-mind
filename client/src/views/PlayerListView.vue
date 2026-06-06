<template>
  <div class="max-w-4xl mx-auto p-4 md:p-6">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-xl font-bold">我的对手</h1>
      <n-button type="primary" @click="$router.push('/players/new')">新建对手</n-button>
    </div>

    <div class="mb-4">
      <n-select
        v-model:value="playerStore.filters.style"
        placeholder="按风格筛选"
        clearable
        :options="styleOptions"
        @update:value="onFilterChange"
      />
    </div>

    <div v-if="playerStore.loading" class="text-center py-10 text-[#71717A]">加载中...</div>

    <template v-else-if="playerStore.list.length > 0">
      <div class="grid gap-3 md:grid-cols-2">
        <PlayerCard
          v-for="player in playerStore.list"
          :key="player.id"
          :player="player"
          @click="$router.push(`/players/${player.id}`)"
        />
      </div>
      <div class="flex justify-center mt-6">
        <n-pagination
          v-model:page="playerStore.filters.page"
          :page-size="playerStore.filters.pageSize"
          :item-count="playerStore.total"
          @update:page="playerStore.fetchList()"
        />
      </div>
    </template>

    <EmptyState v-else message="还没有对手记录" action-text="新建对手" @action="$router.push('/players/new')" />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { NButton, NSelect, NPagination, NTag } from 'naive-ui'
import { usePlayerStore } from '../stores/player'
import PlayerCard from '../components/player/PlayerCard.vue'
import EmptyState from '../components/common/EmptyState.vue'

const playerStore = usePlayerStore()

const styleOptions = [
  { label: '全部', value: '' },
  { label: '紧凶 (TAG)', value: 'TAG' },
  { label: '松凶 (LAG)', value: 'LAG' },
  { label: '岩石', value: 'ROCK' },
  { label: '跟注站', value: 'CALLING_STATION' },
  { label: '疯狂型', value: 'MANIAC' },
  { label: '常规', value: 'REGULAR' },
]

function onFilterChange(value: string) {
  playerStore.filters.style = value || undefined
  playerStore.filters.page = 1
  playerStore.fetchList()
}

onMounted(() => {
  playerStore.fetchList()
})
</script>
