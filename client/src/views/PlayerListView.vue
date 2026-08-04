<template>
  <div ref="scrollRef" class="h-full overflow-y-auto px-4 py-6 md:px-6">
    <div class="mx-auto max-w-7xl">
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

      <div v-if="playerStore.loading && playerStore.list.length === 0" class="text-center py-10 text-[--color-text-muted]">加载中...</div>

      <template v-else-if="playerStore.list.length > 0">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-3">
          <PlayerCard
            v-for="player in playerStore.list"
            :key="player.id"
            :player="player"
            @click="$router.push(`/players/${player.id}`)"
          />
        </div>
        <div v-if="playerStore.loading" class="text-center py-6 text-sm text-[--color-text-muted]">加载中...</div>
        <div v-else-if="playerStore.noMore" class="text-center py-6 text-xs text-[--color-text-muted]">没有更多了</div>
        <div v-else ref="loadMoreRef" class="h-1" />
      </template>

      <EmptyState v-else message="还没有对手记录" action-text="新建对手" @action="$router.push('/players/new')" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, onBeforeUnmount, watch } from 'vue'
import { NButton, NSelect } from 'naive-ui'
import { usePlayerStore } from '../stores/player'
import PlayerCard from '../components/player/PlayerCard.vue'
import EmptyState from '../components/common/EmptyState.vue'

const playerStore = usePlayerStore()
const scrollRef = ref<HTMLElement | null>(null)
const loadMoreRef = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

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
  playerStore.fetchList()
}

function setupObserver() {
  if (observer) observer.disconnect()
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting && !playerStore.loading && !playerStore.noMore) {
        playerStore.loadMore()
      }
    },
    { root: scrollRef.value, rootMargin: '200px' }
  )
}

watch(loadMoreRef, (element, previousElement) => {
  if (previousElement) observer?.unobserve(previousElement)
  if (element) observer?.observe(element)
})

onMounted(() => {
  setupObserver()
  playerStore.fetchList()
})

onBeforeUnmount(() => {
  if (observer) observer.disconnect()
})
</script>
