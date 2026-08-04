import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as playerApi from '../api/player'
import type { Player } from '../api/player'

export const usePlayerStore = defineStore('player', () => {
  const list = ref<Player[]>([])
  const current = ref<Player | null>(null)
  const total = ref(0)
  const loading = ref(false)
  const noMore = ref(false)
  const filters = ref({ page: 1, pageSize: 30, style: undefined as string | undefined })

  async function fetchList() {
    loading.value = true
    noMore.value = false
    filters.value.page = 1
    try {
      const result = await playerApi.fetchPlayers(1, filters.value.pageSize, filters.value.style)
      list.value = result.items
      total.value = result.total
      noMore.value = list.value.length >= result.total
    } finally {
      loading.value = false
    }
  }

  async function loadMore() {
    if (loading.value || noMore.value) return
    loading.value = true
    const nextPage = filters.value.page + 1
    try {
      const result = await playerApi.fetchPlayers(nextPage, filters.value.pageSize, filters.value.style)
      list.value.push(...result.items)
      filters.value.page = nextPage
      total.value = result.total
      noMore.value = list.value.length >= result.total
    } finally {
      loading.value = false
    }
  }

  async function fetchById(id: string) {
    current.value = await playerApi.fetchPlayer(id)
  }

  async function create(data: playerApi.CreatePlayerData) {
    const player = await playerApi.createPlayer(data)
    list.value.unshift(player)
    return player
  }

  async function update(id: string, data: playerApi.UpdatePlayerData) {
    const player = await playerApi.updatePlayer(id, data)
    const idx = list.value.findIndex((p) => p.id === id)
    if (idx > -1) list.value[idx] = player
    current.value = player
    return player
  }

  async function remove(id: string) {
    await playerApi.deletePlayer(id)
    list.value = list.value.filter((p) => p.id !== id)
  }

  async function setTags(id: string, tagIds: string[]) {
    const result = await playerApi.setPlayerTags(id, tagIds)
    if (current.value) current.value.tags = result.tags
  }

  return { list, current, total, loading, noMore, filters, fetchList, loadMore, fetchById, create, update, remove, setTags }
})
