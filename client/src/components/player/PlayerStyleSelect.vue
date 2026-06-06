<template>
  <div class="flex flex-wrap gap-2">
    <button
      v-for="option in options"
      :key="option.value"
      class="px-3 py-1.5 rounded-full text-xs border transition-colors"
      :class="modelValue === option.value
        ? 'border-primary text-primary bg-primary/10'
        : 'border-[#3F3F55] text-[#A1A1AA] hover:border-[#71717A]'"
      @click="$emit('update:modelValue', modelValue === option.value ? '' : option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ modelValue: string }>()
defineEmits<{ 'update:modelValue': [value: string] }>()

const options = [
  { label: '未知', value: '' },
  { label: '紧凶 (TAG)', value: 'TAG' },
  { label: '松凶 (LAG)', value: 'LAG' },
  { label: '紧弱 (岩石)', value: 'ROCK' },
  { label: '松弱 (跟注站)', value: 'CALLING_STATION' },
  { label: '疯狂型', value: 'MANIAC' },
  { label: '常规', value: 'REGULAR' },
]
</script>
