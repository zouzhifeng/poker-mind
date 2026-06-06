import apiClient from './client'

export interface Tag {
  id: string
  userId: string | null
  name: string
  category: string
  isPreset: boolean
  color: string | null
  createdAt: string
}

export async function fetchTags(category?: string): Promise<{ items: Tag[] }> {
  const { data } = await apiClient.get('/tags', { params: category ? { category } : {} })
  return data
}

export async function createTag(body: { name: string; category: string; color?: string }): Promise<Tag> {
  const { data } = await apiClient.post('/tags', body)
  return data
}

export async function updateTag(id: string, body: { name?: string; category?: string; color?: string }): Promise<Tag> {
  const { data } = await apiClient.put(`/tags/${id}`, body)
  return data
}

export async function deleteTag(id: string): Promise<void> {
  await apiClient.delete(`/tags/${id}`)
}
