<template>
  <n-modal :show="show" preset="card" :title="title" class="max-w-2xl" :bordered="false" @update:show="handleClose">
    <div class="mb-3 flex items-center justify-between">
      <p class="text-xs text-[--color-text-muted]">{{ hint }}</p>
      <div class="flex gap-2">
        <button class="text-xs text-primary hover:underline" @click="textMode = !textMode">
          {{ textMode ? '牌库选择' : '文本输入' }}
        </button>
        <button class="text-xs text-[--color-danger] hover:underline" @click="clearAll">清空</button>
      </div>
    </div>

    <!-- 已选槽位 -->
    <div class="mb-4 flex items-center gap-2">
      <div
        v-for="i in maxCards"
        :key="i"
        class="flex h-14 w-10 flex-col items-center justify-center rounded-lg border text-base font-bold transition-colors"
        :class="localCards[i - 1]
          ? 'border-primary bg-primary/10'
          : 'border-dashed border-[--color-border] text-[--color-text-muted]'"
      >
        <template v-if="localCards[i - 1]">
          <span :style="{ color: cardColor(localCards[i - 1]) }">{{ localCards[i - 1][0] }}</span>
          <span class="-mt-1 text-sm" :style="{ color: cardColor(localCards[i - 1]) }">{{ cardSymbol(localCards[i - 1]) }}</span>
        </template>
        <span v-else class="text-xs">{{ slotLabel(i - 1) }}</span>
      </div>
    </div>

    <!-- 文本输入模式 -->
    <div v-if="textMode" class="space-y-2">
      <n-input
        v-model:value="textInput"
        placeholder="例如 AsKh 或 Kd7s2c9hQs"
        class="font-mono"
        @update:value="parseText"
      />
      <p class="text-xs text-[--color-text-muted]">格式：点数 + 花色(s/h/d/c)，连续输入。例如 AsKh = A♠ K♥</p>
      <p v-if="textError" class="text-xs text-[--color-danger]">{{ textError }}</p>
    </div>

    <!-- 牌库模式 -->
    <div v-else class="grid grid-cols-4 gap-2">
      <div v-for="suit in suits" :key="suit.code" class="space-y-1">
        <div class="text-center text-base font-bold" :style="{ color: suit.color }">{{ suit.symbol }}</div>
        <button
          v-for="rank in ranks"
          :key="rank"
          class="flex w-full items-center justify-center gap-1 rounded border py-1 text-xs font-bold transition-colors"
          :class="isUsed(rank + suit.code)
            ? 'cursor-not-allowed border-[--color-border] opacity-20'
            : isSelected(rank + suit.code)
              ? 'border-primary bg-primary/15'
              : 'border-[--color-border] hover:border-primary hover:bg-[--color-bg-hover]'"
          :disabled="isUsed(rank + suit.code)"
          :style="{ color: suit.color }"
          @click="toggleCard(rank + suit.code)"
        >
          {{ rank }}{{ suit.symbol }}
        </button>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <n-button @click="handleClose">取消</n-button>
        <n-button type="primary" :disabled="localCards.length > maxCards" @click="confirm">确定</n-button>
      </div>
    </template>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { NModal, NInput, NButton } from 'naive-ui'

const props = defineProps<{
  show: boolean
  title: string
  cards: string[]
  maxCards: number
  usedCards?: string[]        // 已被其他区域占用的牌（不可选）
  mode: 'hole' | 'board'      // hole=手牌/对手牌(2张), board=公共牌(最多5张)
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  'confirm': [cards: string[]]
}>()

const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']
const suits = [
  { code: 's', symbol: '♠', color: '#EDEDF2' },
  { code: 'h', symbol: '♥', color: '#F87171' },
  { code: 'd', symbol: '♦', color: '#6BA5F7' },
  { code: 'c', symbol: '♣', color: '#34D399' },
]

const localCards = ref<string[]>([])
const textMode = ref(false)
const textInput = ref('')
const textError = ref('')

const hint = props.mode === 'board'
  ? '最多选择 5 张公共牌：前 3 张为翻牌，第 4 张转牌，第 5 张河牌。'
  : `选择 ${props.maxCards} 张手牌。`

watch(() => props.show, (val) => {
  if (val) {
    localCards.value = [...props.cards]
    textInput.value = props.cards.join('')
    textError.value = ''
    textMode.value = false
  }
})

function isSelected(card: string) {
  return localCards.value.includes(card)
}

function isUsed(card: string) {
  if (isSelected(card)) return false
  return (props.usedCards || []).includes(card)
}

function toggleCard(card: string) {
  const idx = localCards.value.indexOf(card)
  if (idx > -1) {
    localCards.value.splice(idx, 1)
  } else if (localCards.value.length < props.maxCards) {
    localCards.value.push(card)
  }
  textInput.value = localCards.value.join('')
}

function clearAll() {
  localCards.value = []
  textInput.value = ''
  textError.value = ''
}

function parseText(value: string) {
  textError.value = ''
  const clean = value.replace(/\s/g, '')
  if (!clean) { localCards.value = []; return }
  if (clean.length % 2 !== 0) { textError.value = '牌面长度必须为偶数'; return }
  const parts = clean.match(/.{2}/g) || []
  const validRanks = new Set(ranks)
  const validSuits = new Set(['s', 'h', 'd', 'c'])
  for (const p of parts) {
    if (!validRanks.has(p[0]) || !validSuits.has(p[1])) {
      textError.value = `无效牌面: ${p}`
      return
    }
  }
  if (new Set(parts).size !== parts.length) { textError.value = '存在重复牌'; return }
  const blocked = parts.filter((p) => (props.usedCards || []).includes(p))
  if (blocked.length) { textError.value = `以下牌已被占用: ${blocked.join(' ')}`; return }
  localCards.value = parts.slice(0, props.maxCards)
  if (parts.length > props.maxCards) {
    textError.value = `最多 ${props.maxCards} 张，已截断`
  }
}

function slotLabel(index: number) {
  if (props.mode === 'board') {
    if (index < 3) return '翻'
    if (index === 3) return '转'
    return '河'
  }
  return `${index + 1}`
}

function cardSymbol(card: string) {
  return suits.find((s) => s.code === card[1])?.symbol || card[1]
}

function cardColor(card: string) {
  return suits.find((s) => s.code === card[1])?.color || '#EDEDF2'
}

function handleClose() {
  emit('update:show', false)
}

function confirm() {
  emit('confirm', [...localCards.value])
  emit('update:show', false)
}
</script>
