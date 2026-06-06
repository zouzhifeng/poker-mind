import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as tagApi from '../api/tag'
import type { Tag } from '../api/tag'

export const useTagStore = defineStore('tag', () => {
  const items = ref<Tag[]>([])
  const categories = ['翻前', '翻后', '特殊行为']

  async function fetchAll(category?: string) {
    const result = await tagApi.fetchTags(category)
    items.value = result.items
  }

  async function create(data: { name: string; category: string; color?: string }) {
    const tag = await tagApi.createTag(data)
    items.value.push(tag)
    return tag
  }

  async function update(id: string, data: { name?: string; category?: string; color?: string }) {
    const tag = await tagApi.updateTag(id, data)
    const idx = items.value.findIndex((t) => t.id === id)
    if (idx > -1) items.value[idx] = tag
    return tag
  }

  async function remove(id: string) {
    await tagApi.deleteTag(id)
    items.value = items.value.filter((t) => t.id !== id)
  }

  return { items, categories, fetchAll, create, update, remove }
})
