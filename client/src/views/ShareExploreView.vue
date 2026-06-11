<template>
  <div class="max-w-4xl mx-auto p-4 md:p-6">
    <h1 class="text-xl font-bold mb-6">共享发现</h1>

    <div class="mb-4">
      <n-select
        v-model:value="shareStore.filters.style"
        placeholder="按风格筛选"
        clearable
        :options="styleOptions"
        @update:value="onFilterChange"
      />
    </div>

    <div v-if="shareStore.exploreList.length > 0">
      <div class="grid gap-3 md:grid-cols-2">
        <SharePlayerCard
          v-for="player in shareStore.exploreList"
          :key="player.id"
          :player="player"
          :is-favorited="favoritedIds.has(player.id)"
          @click="openDetail(player)"
          @favorite="handleFavorite(player.id)"
          @unfavorite="handleUnfavorite(player.id)"
        />
      </div>
      <div class="flex justify-center mt-6">
        <n-pagination
          v-model:page="shareStore.filters.page"
          :page-size="shareStore.filters.pageSize"
          :item-count="shareStore.exploreTotal"
          @update:page="shareStore.fetchExplore()"
        />
      </div>
    </div>

    <EmptyState v-else message="暂时没有公开的对手" />

    <SharePlayerDetailModal
      v-if="selectedPlayer"
      :player="selectedPlayer"
      :is-favorited="favoritedIds.has(selectedPlayer.id)"
      @close="selectedPlayer = null"
      @update:is-favorited="handleFavoritedChange(selectedPlayer!.id, $event)"
      @sync="handleShowSyncDialog"
    />

    <SyncMergeDialog
      v-if="syncingPlayer"
      :shared-player="syncingPlayer"
      @close="syncingPlayer = null"
      @confirm="handleSyncConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { NSelect, NPagination, useMessage } from 'naive-ui'
import { useShareStore } from '../stores/share'
import * as shareApi from '../api/share'
import SharePlayerCard from '../components/share/SharePlayerCard.vue'
import SharePlayerDetailModal from '../components/share/SharePlayerDetailModal.vue'
import SyncMergeDialog from '../components/share/SyncMergeDialog.vue'
import EmptyState from '../components/common/EmptyState.vue'
import type { PublicPlayer } from '../api/share'

const shareStore = useShareStore()
const message = useMessage()
const favoritedIds = ref(new Set<string>())
const selectedPlayer = ref<PublicPlayer | null>(null)
const syncingPlayer = ref<PublicPlayer | null>(null)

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
  shareStore.filters.style = value || undefined
  shareStore.filters.page = 1
  shareStore.fetchExplore()
}

function openDetail(player: PublicPlayer) {
  selectedPlayer.value = player
}

function handleShowSyncDialog(player: PublicPlayer) {
  selectedPlayer.value = null
  syncingPlayer.value = player
}

async function handleSyncConfirm(targetPlayerId: string | undefined) {
  if (!syncingPlayer.value) return
  try {
    const result = await shareApi.syncPlayer(syncingPlayer.value.id, targetPlayerId)
    favoritedIds.value.add(syncingPlayer.value.id)
    const actionLabel = result.action === 'merged' ? '合并' : '同步'
    message.success(`${actionLabel}完成`)
    syncingPlayer.value = null
    await shareStore.fetchExplore()
  } catch (err: any) {
    message.error(err.response?.data?.error || '同步失败')
  }
}

async function handleFavorite(playerId: string) {
  try {
    await shareStore.favorite(playerId)
    favoritedIds.value.add(playerId)
    message.success('已收藏')
  } catch (err: any) {
    message.error(err.response?.data?.error || '收藏失败')
  }
}

async function handleUnfavorite(playerId: string) {
  await shareStore.unfavorite(playerId)
  favoritedIds.value.delete(playerId)
  message.success('已取消收藏')
}

function handleFavoritedChange(playerId: string, value: boolean) {
  if (value) {
    favoritedIds.value.add(playerId)
  } else {
    favoritedIds.value.delete(playerId)
  }
}

async function loadFavorites() {
  await shareStore.fetchFavorites()
  favoritedIds.value = new Set(shareStore.favorites.map((f) => f.id))
}

onMounted(async () => {
  await Promise.all([shareStore.fetchExplore(), loadFavorites()])
})
</script>
