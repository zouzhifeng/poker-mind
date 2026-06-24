<template>
  <div>
    <div class="flex items-center justify-between mb-3">
      <span class="text-sm font-medium text-[#B8B8C4]">自定义标签管理</span>
      <n-button size="tiny" @click="showCreate = true">新建标签</n-button>
    </div>

    <div v-if="customTags.length === 0" class="text-xs text-[#8B8B9B]">暂无自定义标签</div>

    <div v-else class="space-y-2">
      <div v-for="tag in customTags" :key="tag.id" class="flex items-center justify-between bg-[#111118] rounded-lg px-3 py-2">
        <div class="flex items-center gap-2">
          <span class="w-2.5 h-2.5 rounded-full" :style="{ background: tag.color || '#6B7280' }"></span>
          <span class="text-sm">{{ tag.name }}</span>
          <span class="text-xs text-[#8B8B9B]">{{ tag.category }}</span>
        </div>
        <div class="flex gap-1">
          <n-button size="tiny" @click="startEdit(tag)">编辑</n-button>
          <n-popconfirm @positive-click="handleDelete(tag.id)">
            <template #trigger><n-button size="tiny" type="error" secondary>删除</n-button></template>
            确定删除该标签？
          </n-popconfirm>
        </div>
      </div>
    </div>

    <n-modal v-model:show="showCreate" title="新建标签">
      <n-card style="width: 400px; max-width: 90vw" closable @close="closeForm">
        <n-form :model="form" label-placement="top">
          <n-form-item label="名称" required>
            <n-input v-model:value="form.name" placeholder="标签名" />
          </n-form-item>
          <n-form-item label="分类">
            <n-select v-model:value="form.category" :options="categoryOptions" />
          </n-form-item>
          <n-form-item label="颜色">
            <n-color-picker v-model:value="form.color" />
          </n-form-item>
        </n-form>
        <template #footer>
          <n-button @click="closeForm">取消</n-button>
          <n-button type="primary" @click="handleSave">保存</n-button>
        </template>
      </n-card>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { NButton, NModal, NCard, NForm, NFormItem, NInput, NSelect, NColorPicker, NPopconfirm, useMessage } from 'naive-ui'
import { useTagStore } from '../../stores/tag'
import type { Tag } from '../../api/tag'

const tagStore = useTagStore()
const message = useMessage()
const showCreate = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({ name: '', category: '翻后', color: '#3B82F6' })
const categoryOptions = tagStore.categories.map((c) => ({ label: c, value: c }))

const customTags = computed(() => tagStore.items.filter((t) => !t.isPreset))

function startEdit(tag: Tag) {
  editingId.value = tag.id
  form.name = tag.name
  form.category = tag.category
  form.color = tag.color || '#3B82F6'
  showCreate.value = true
}

function closeForm() {
  showCreate.value = false
  editingId.value = null
}

async function handleSave() {
  if (!form.name.trim()) {
    message.warning('请输入标签名')
    return
  }
  if (editingId.value) {
    await tagStore.update(editingId.value, { name: form.name, category: form.category, color: form.color })
  } else {
    await tagStore.create({ name: form.name, category: form.category, color: form.color })
  }
  message.success(editingId.value ? '已更新' : '已创建')
  closeForm()
}

async function handleDelete(id: string) {
  await tagStore.remove(id)
  message.success('已删除')
}
</script>
