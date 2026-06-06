import apiClient from './client'
import type { Tag } from './tag'

export interface PublicPlayer {
  id: string
  name: string
  avatar: string | null
  style: string | null
  note: string | null
  tags: Tag[]
  createdAt: string
}

export interface FavoritePlayer extends PublicPlayer {
  isPublic: boolean
  updatedAt: string
  favoriteId: string
  favoritedAt: string
}

export interface ExploreResponse {
  items: PublicPlayer[]
  total: number
}

export interface FavoriteResponse {
  items: FavoritePlayer[]
}

export async function fetchExplore(page = 1, pageSize = 20, style?: string): Promise<ExploreResponse> {
  const { data } = await apiClient.get('/share/explore', { params: { page, pageSize, style } })
  return data
}

export async function favorite(playerId: string): Promise<{ favoriteId: string }> {
  const { data } = await apiClient.post(`/share/favorite/${playerId}`)
  return data
}

export async function unfavorite(playerId: string): Promise<void> {
  await apiClient.delete(`/share/favorite/${playerId}`)
}

export async function fetchFavorites(): Promise<FavoriteResponse> {
  const { data } = await apiClient.get('/share/favorites')
  return data
}
