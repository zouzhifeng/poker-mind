<template>
  <n-modal v-model:show="visible" title="确认操作">
    <n-card style="width: 360px" title="确认" closable @close="visible = false">
      <p>{{ message }}</p>
      <template #footer>
        <div class="flex justify-end gap-2">
          <n-button @click="visible = false">取消</n-button>
          <n-button type="error" @click="confirm">确认</n-button>
        </div>
      </template>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { NModal, NCard, NButton } from 'naive-ui'

const props = defineProps<{ message: string }>()
const emit = defineEmits<{ confirm: [] }>()

const visible = ref(false)

function confirm() {
  emit('confirm')
  visible.value = false
}

function show() {
  visible.value = true
}

defineExpose({ show })
</script>
