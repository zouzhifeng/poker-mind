<template>
  <n-card>
    <n-form ref="formRef" :model="form" :rules="rules" label-placement="top">
      <n-form-item path="name" label="姓名">
        <n-input v-model:value="form.name" placeholder="对手姓名或昵称" />
      </n-form-item>

      <n-form-item label="整体风格">
        <PlayerStyleSelect v-model="form.style" />
      </n-form-item>

      <n-form-item label="备注">
        <n-input v-model:value="form.note" type="textarea" placeholder="外貌、口头禅等补充信息" rows="3" />
      </n-form-item>

      <n-form-item label="标签">
        <TagSelector v-model="form.tagIds" />
      </n-form-item>

      <div class="flex gap-3 justify-end">
        <n-button @click="$emit('cancel')">取消</n-button>
        <n-button type="primary" :loading="submitting" @click="handleSubmit">保存</n-button>
      </div>
    </n-form>
  </n-card>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { NForm, NFormItem, NInput, NButton, NCard, useMessage } from 'naive-ui'
import PlayerStyleSelect from './PlayerStyleSelect.vue'
import TagSelector from '../tag/TagSelector.vue'
import { useTagStore } from '../../stores/tag'
import type { Player } from '../../api/player'
import type { FormInst } from 'naive-ui'

const props = defineProps<{ initial?: Player | null }>()
const emit = defineEmits<{ submit: [data: any]; cancel: [] }>()

const message = useMessage()
const formRef = ref<FormInst>()
const submitting = ref(false)

const form = reactive({
  name: props.initial?.name || '',
  style: props.initial?.style || '',
  note: props.initial?.note || '',
  tagIds: props.initial?.tags.map((t) => t.id) || [] as string[],
})

const rules = {
  name: { required: true, message: '请输入姓名', trigger: 'blur' },
}

async function handleSubmit() {
  try {
    await formRef.value?.validate()
  } catch { return }

  submitting.value = true
  try {
    emit('submit', {
      name: form.name,
      style: form.style || undefined,
      note: form.note || undefined,
      tagIds: form.tagIds,
    })
  } catch (err: any) {
    message.error(err.response?.data?.error || '操作失败')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  const tagStore = useTagStore()
  await tagStore.fetchAll()
})
</script>
