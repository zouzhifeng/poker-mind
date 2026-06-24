<template>
  <div class="max-h-64 overflow-y-auto">
    <div v-for="category in tagStore.categories" :key="category" class="mb-4">
      <div class="text-xs font-medium text-[#8B8B9B] mb-2">{{ category }}</div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="tag in tagsByCategory(category)"
          :key="tag.id"
          class="px-2.5 py-1 rounded-full text-xs border transition-colors"
          :class="isSelected(tag.id)
            ? 'border-primary text-primary bg-primary/10'
            : 'border-[#33334D] text-[#B8B8C4] hover:border-[#8B8B9B]'"
          @click="toggle(tag.id)"
        >
          {{ tag.name }}
        </button>
        <button
          class="px-2.5 py-1 rounded-full text-xs border border-dashed border-[#33334D] text-[#8B8B9B] hover:text-primary"
          @click="showCreate(category)"
        >+ 新建</button>
      </div>
    </div>

    <n-modal v-model:show="showForm" title="新建标签">
      <n-card style="width: 400px; max-width: 90vw" title="新建标签" closable @close="showForm = false">
        <n-form :model="newTag" label-placement="top">
          <n-form-item label="名称" required>
            <n-input v-model:value="newTag.name" placeholder="标签名" />
          </n-form-item>
          <n-form-item label="分类">
            <n-select v-model:value="newTag.category" :options="categoryOptions" />
          </n-form-item>
          <n-form-item label="颜色">
            <n-color-picker v-model:value="newTag.color" />
          </n-form-item>
        </n-form>
        <template #footer>
          <n-button @click="showForm = false">取消</n-button>
          <n-button type="primary" @click="handleCreate">创建</n-button>
        </template>
      </n-card>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { NModal, NCard, NForm, NFormItem, NInput, NSelect, NColorPicker, NButton, useMessage } from 'naive-ui'
import { useTagStore } from '../../stores/tag'

const props = defineProps<{ modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

const tagStore = useTagStore()
const message = useMessage()
const showForm = ref(false)
const creatingCategory = ref('翻后')

const newTag = reactive({ name: '', category: '翻后', color: '#3B82F6' })

const categoryOptions = tagStore.categories.map((c) => ({ label: c, value: c }))

function tagsByCategory(category: string) {
  return tagStore.items.filter((t) => t.category === category)
}

function isSelected(tagId: string) {
  return props.modelValue.includes(tagId)
}

function toggle(tagId: string) {
  const current = [...props.modelValue]
  const idx = current.indexOf(tagId)
  if (idx > -1) current.splice(idx, 1)
  else current.push(tagId)
  emit('update:modelValue', current)
}

function showCreate(category: string) {
  creatingCategory.value = category
  newTag.name = ''
  newTag.category = category
  newTag.color = '#3B82F6'
  showForm.value = true
}

async function handleCreate() {
  if (!newTag.name.trim()) {
    message.warning('请输入标签名')
    return
  }
  const tag = await tagStore.create({ name: newTag.name, category: newTag.category, color: newTag.color })
  const current = [...props.modelValue, tag.id]
  emit('update:modelValue', current)
  showForm.value = false
}

onMounted(async () => {
  if (tagStore.items.length === 0) await tagStore.fetchAll()
})
</script>
