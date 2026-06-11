<template>
  <n-modal v-model:show="visible" :mask-closable="false">
    <n-card style="width: 560px; max-width: 90vw" closable @close="close">
      <template #header>
        <span class="text-base font-semibold">同步到对手库</span>
      </template>

      <p class="text-xs text-[#A1A1AA] mb-4">将共享对手信息合并到你的对手库中</p>

      <div class="mb-4">
        <div class="text-xs font-medium text-[#71717A] mb-1">合并到</div>
        <n-select
          v-model:value="selectedPlayerId"
          :options="playerOptions"
          placeholder="选择对手库中的对手"
          filterable
        />
      </div>

      <div v-if="isMerging && selectedPlayerId" class="bg-[#1E1E2E] rounded-lg p-3 space-y-3 text-sm">
        <div>
          <div class="text-xs text-[#71717A] mb-1">标签变更</div>
          <div v-if="newTags.length > 0" class="flex flex-wrap gap-1">
            <span class="text-xs px-1.5 py-0.5 rounded bg-green-500/20 text-green-400">
              +{{ newTags.length }} 个新增
            </span>
            <TagBadge v-for="tag in newTags" :key="tag.id" :tag="tag" />
          </div>
          <span v-else class="text-xs text-[#71717A]">无新标签</span>
        </div>

        <div v-if="noteDiff.hasChange">
          <div class="text-xs text-[#71717A] mb-1">备注变更</div>
          <div class="text-xs text-[#71717A] whitespace-pre-wrap">{{ noteDiff.preview }}</div>
        </div>
      </div>

      <div class="mt-6 flex justify-end gap-2">
        <n-button @click="close">取消</n-button>
        <n-button type="primary" @click="handleConfirm">
          {{ isMerging && selectedPlayerId ? '确认合并' : '确认同步' }}
        </n-button>
      </div>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { NModal, NCard, NButton, NSelect } from 'naive-ui'
import TagBadge from '../tag/TagBadge.vue'
import type { PublicPlayer } from '../../api/share'
import type { Player } from '../../api/player'
import type { Tag } from '../../api/tag'
import * as playerApi from '../../api/player'
import * as shareApi from '../../api/share'
import { getStyleLabel } from '../../utils'

const props = defineProps<{ sharedPlayer: PublicPlayer }>()
const emit = defineEmits<{
  'confirm': [targetPlayerId: string | undefined]
  'close': []
}>()

const visible = ref(true)
const selectedPlayerId = ref<string>('__new__')
const myPlayers = ref<Player[]>([])

const playerOptions = computed(() => [
  { label: '新建对手（不合并）', value: '__new__' },
  ...myPlayers.value.map((p) => ({
    label: `${p.name}${p.style ? ` · ${getStyleLabel(p.style)}` : ''}`,
    value: p.id,
  })),
])

const isMerging = computed(() => selectedPlayerId.value !== '__new__')

const selectedPlayer = computed(() =>
  myPlayers.value.find((p) => p.id === selectedPlayerId.value) || null
)

const newTags = computed(() => {
  if (!selectedPlayer.value) return []
  const existingTagIds = new Set(selectedPlayer.value.tags.map((t) => t.id))
  return props.sharedPlayer.tags.filter((t) => !existingTagIds.has(t.id))
})

const noteDiff = computed(() => {
  const sharedNote = props.sharedPlayer.note || ''
  const myNote = selectedPlayer.value?.note || ''
  if (!sharedNote) return { hasChange: false, preview: '' }
  if (myNote.includes(sharedNote)) return { hasChange: false, preview: '' }

  const preview = myNote
    ? `${myNote}\n\n+ ${sharedNote}`
    : `+ ${sharedNote}`

  return { hasChange: true, preview }
})

function close() {
  visible.value = false
  emit('close')
}

async function handleConfirm() {
  const targetId = selectedPlayerId.value === '__new__' ? undefined : selectedPlayerId.value
  emit('confirm', targetId)
  visible.value = false
}

onMounted(async () => {
  const result = await playerApi.fetchPlayers(1, 100)
  myPlayers.value = result.items

  const match = myPlayers.value.find((p) => p.name === props.sharedPlayer.name)
  if (match) {
    selectedPlayerId.value = match.id
  }
})
</script>
