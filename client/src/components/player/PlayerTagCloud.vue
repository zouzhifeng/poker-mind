<template>
  <div>
    <div class="flex flex-wrap gap-1.5 mb-3">
      <TagBadge v-for="tag in tags" :key="tag.id" :tag="tag" @remove="handleRemoveTag(tag.id)" />
      <button
        v-if="tags.length === 0"
        class="text-xs text-[#8B8B9B]"
      >暂无标签</button>
    </div>
    <n-button size="tiny" @click="showSelector = true">编辑标签</n-button>

    <n-modal v-model:show="showSelector" title="选择标签">
      <n-card style="width: 500px; max-width: 90vw" title="选择标签" closable @close="showSelector = false">
        <TagSelector v-model="selectedIds" />
        <template #footer>
          <div class="flex justify-end gap-2">
            <n-button @click="showSelector = false">取消</n-button>
            <n-button type="primary" @click="saveTags">保存</n-button>
          </div>
        </template>
      </n-card>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { NButton, NModal, NCard, useMessage } from 'naive-ui'
import TagBadge from '../tag/TagBadge.vue'
import TagSelector from '../tag/TagSelector.vue'
import { usePlayerStore } from '../../stores/player'
import type { Tag } from '../../api/tag'

const props = defineProps<{ playerId: string; tags: Tag[] }>()
const emit = defineEmits<{ update: [] }>()

const playerStore = usePlayerStore()
const message = useMessage()
const showSelector = ref(false)
const selectedIds = ref<string[]>([])

watch(showSelector, (val) => {
  if (val) {
    selectedIds.value = props.tags.map((t) => t.id)
  }
})

async function saveTags() {
  await playerStore.setTags(props.playerId, selectedIds.value)
  message.success('标签已更新')
  showSelector.value = false
  emit('update')
}

async function handleRemoveTag(tagId: string) {
  const newIds = props.tags.filter((t) => t.id !== tagId).map((t) => t.id)
  await playerStore.setTags(props.playerId, newIds)
  emit('update')
}
</script>
