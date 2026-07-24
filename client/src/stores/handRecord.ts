import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as handRecordApi from '../api/handRecord'
import type { HandRecord } from '../api/handRecord'

export const useHandRecordStore = defineStore('handRecord', () => {
  const list = ref<HandRecord[]>([])
  const current = ref<HandRecord | null>(null)
  const total = ref(0)
  const loading = ref(false)

  async function fetchList(page = 1, pageSize = 20, playerId?: string) {
    loading.value = true
    try {
      const result = await handRecordApi.fetchHandRecords(page, pageSize, playerId)
      list.value = result.items
      total.value = result.total
    } finally {
      loading.value = false
    }
  }

  async function fetchById(id: string) {
    current.value = await handRecordApi.fetchHandRecord(id)
    return current.value
  }

  async function create(data: handRecordApi.CreateHandRecordData) {
    const record = await handRecordApi.createHandRecord(data)
    list.value.unshift(record)
    return record
  }

  async function update(id: string, data: handRecordApi.UpdateHandRecordData) {
    const record = await handRecordApi.updateHandRecord(id, data)
    const index = list.value.findIndex((item) => item.id === id)
    if (index > -1) list.value[index] = record
    current.value = record
    return record
  }

  async function remove(id: string) {
    await handRecordApi.deleteHandRecord(id)
    list.value = list.value.filter((r) => r.id !== id)
    total.value = Math.max(0, total.value - 1)
    if (current.value?.id === id) current.value = null
  }

  return { list, current, total, loading, fetchList, fetchById, create, update, remove }
})
