import apiClient from './client'
import type { Tag } from './tag'

export interface Player {
  id: string
  userId: string
  name: string
  avatar: string | null
  style: string | null
  note: string | null
  isPublic: boolean
  tags: Tag[]
  createdAt: string
  updatedAt: string
}

export interface PlayerListResponse {
  items: Player[]
  total: number
}

export interface CreatePlayerData {
  name: string
  avatar?: string
  style?: string
  note?: string
  tagIds?: string[]
}

export interface UpdatePlayerData {
  name?: string
  avatar?: string
  style?: string
  note?: string
  isPublic?: boolean
  tagIds?: string[]
}

export async function fetchPlayers(page = 1, pageSize = 20, style?: string): Promise<PlayerListResponse> {
  const { data } = await apiClient.get('/players', { params: { page, pageSize, style } })
  return data
}

export async function fetchPlayer(id: string): Promise<Player> {
  const { data } = await apiClient.get(`/players/${id}`)
  return data
}

export async function createPlayer(body: CreatePlayerData): Promise<Player> {
  const { data } = await apiClient.post('/players', body)
  return data
}

export async function updatePlayer(id: string, body: UpdatePlayerData): Promise<Player> {
  const { data } = await apiClient.put(`/players/${id}`, body)
  return data
}

export async function deletePlayer(id: string): Promise<void> {
  await apiClient.delete(`/players/${id}`)
}

export async function setPlayerTags(id: string, tagIds: string[]): Promise<{ tags: Tag[] }> {
  const { data } = await apiClient.put(`/players/${id}/tags`, { tagIds })
  return data
}
