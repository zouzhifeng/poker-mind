import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as shareApi from '../api/share'
import type { PublicPlayer, FavoritePlayer } from '../api/share'

export const useShareStore = defineStore('share', () => {
  const exploreList = ref<PublicPlayer[]>([])
  const favorites = ref<FavoritePlayer[]>([])
  const exploreTotal = ref(0)
  const filters = ref({ page: 1, pageSize: 20, style: undefined as string | undefined })

  async function fetchExplore() {
    const result = await shareApi.fetchExplore(filters.value.page, filters.value.pageSize, filters.value.style)
    exploreList.value = result.items
    exploreTotal.value = result.total
  }

  async function favorite(playerId: string) {
    await shareApi.favorite(playerId)
  }

  async function unfavorite(playerId: string) {
    await shareApi.unfavorite(playerId)
  }

  async function fetchFavorites() {
    const result = await shareApi.fetchFavorites()
    favorites.value = result.items
  }

  return { exploreList, favorites, exploreTotal, filters, fetchExplore, favorite, unfavorite, fetchFavorites }
})
