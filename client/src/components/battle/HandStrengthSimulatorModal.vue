<template>
  <n-modal
    :show="show"
    preset="card"
    title="牌力模拟器"
    class="hand-simulator-modal"
    :bordered="false"
    :to="teleportTarget"
    @update:show="emit('update:show', $event)"
  >
    <template #header-extra>
      <span class="shortcut-hint">Shift + P 快速打开</span>
    </template>

    <div class="simulator-layout">
      <section class="input-panel" aria-label="牌面录入">
        <div class="section-heading">
          <div>
            <h3>快速录入</h3>
            <p>直接输入牌面，结果会即时更新</p>
          </div>
          <n-button size="small" secondary @click="resetHand">
            <template #icon><RotateCcw :size="16" /></template>
            新一手
          </n-button>
        </div>

        <div class="quick-fields">
          <label class="quick-field">
            <span>我的手牌</span>
            <n-input
              ref="heroInputRef"
              :value="heroText"
              :status="heroInputError ? 'error' : undefined"
              placeholder="例如 AhKh"
              autocomplete="off"
              :input-props="{ spellcheck: false }"
              @focus="activeTarget = 'hero'"
              @blur="normalizeHeroText"
              @update:value="handleHeroInput"
            />
            <small :class="{ 'field-error': heroInputError }">
              {{ heroInputError || '支持 AhKh、A♥ K♥、10h 等格式' }}
            </small>
          </label>

          <label class="quick-field">
            <span>公共牌</span>
            <n-input
              ref="boardInputRef"
              :value="boardText"
              :status="boardInputError ? 'error' : undefined"
              placeholder="例如 Ks3s4c"
              autocomplete="off"
              :input-props="{ spellcheck: false }"
              @focus="activeTarget = 'board'"
              @blur="normalizeBoardText"
              @update:value="handleBoardInput"
            />
            <small :class="{ 'field-error': boardInputError }">
              {{ boardInputError || '依次输入翻牌、转牌、河牌，最多 5 张' }}
            </small>
          </label>
        </div>

        <div class="selected-board" aria-label="当前牌面">
          <div class="selected-group">
            <span class="selected-label">手牌</span>
            <button
              v-for="(card, index) in heroCards"
              :key="card"
              class="selected-card"
              :style="{ color: suitColor(card) }"
              :aria-label="`移除 ${formatCard(card)}`"
              @click="removeCard('hero', index)"
            >
              {{ formatCard(card) }}
            </button>
            <span v-for="slot in Math.max(0, 2 - heroCards.length)" :key="`hero-${slot}`" class="empty-card">—</span>
          </div>
          <div class="selected-group">
            <span class="selected-label">牌面</span>
            <button
              v-for="(card, index) in boardCards"
              :key="card"
              class="selected-card"
              :style="{ color: suitColor(card) }"
              :aria-label="`移除 ${formatCard(card)}`"
              @click="removeCard('board', index)"
            >
              {{ formatCard(card) }}
            </button>
            <span v-for="slot in Math.max(0, 5 - boardCards.length)" :key="`board-${slot}`" class="empty-card">—</span>
          </div>
        </div>

        <div class="target-switch" role="group" aria-label="选择录入区域">
          <button :class="{ active: activeTarget === 'hero' }" @click="focusTarget('hero')">录入我的手牌</button>
          <button :class="{ active: activeTarget === 'board' }" @click="focusTarget('board')">录入公共牌</button>
        </div>

        <div class="card-library" aria-label="完整牌库">
          <div v-for="suit in suits" :key="suit.code" class="suit-row">
            <span class="suit-symbol" :style="{ color: suit.color }">{{ suit.symbol }}</span>
            <button
              v-for="rank in ranks"
              :key="rank + suit.code"
              class="library-card"
              :class="{
                selected: isSelected(rank + suit.code),
                blocked: isBlocked(rank + suit.code),
              }"
              :style="{ color: suit.color }"
              :disabled="isBlocked(rank + suit.code)"
              :aria-label="`${rank}${suit.symbol}`"
              @click="toggleLibraryCard(rank + suit.code)"
            >
              {{ rank }}
            </button>
          </div>
        </div>
      </section>

      <section class="result-panel" aria-live="polite">
        <template v-if="analysis.valid">
          <div class="result-hero">
            <span>我的当前牌力</span>
            <strong>{{ analysis.heroLabel }}</strong>
          </div>

          <div class="result-metrics">
            <div class="metric metric-danger">
              <span>比我强</span>
              <strong>{{ analysis.strongerCount }}</strong>
            </div>
            <div class="metric">
              <span>持平</span>
              <strong>{{ analysis.tieCount }}</strong>
            </div>
            <div class="metric metric-success">
              <span>比我弱</span>
              <strong>{{ analysis.weakerCount }}</strong>
            </div>
          </div>

          <p class="combo-summary">
            未知对手共有 {{ analysis.totalCombos }} 组合法手牌；当前强于你的组合占
            <strong>{{ strongerPercent }}%</strong>。这是组合占比，不是胜率。
          </p>

          <n-tabs v-model:value="activeTab" type="line" animated>
            <n-tab-pane name="stronger" tab="当前强于我">
              <div v-if="analysis.strongerGroups.length" class="group-list">
                <details v-for="group in analysis.strongerGroups" :key="group.id" class="combo-group">
                  <summary>
                    <span><b>{{ group.category }}</b> · {{ group.handClass }}</span>
                    <strong>{{ group.count }} 组</strong>
                  </summary>
                  <div class="combo-list">
                    <span v-for="combo in group.combos" :key="combo">{{ combo }}</span>
                  </div>
                </details>
              </div>
              <div v-else class="empty-result">当前没有已经领先于你的合法手牌组合</div>
            </n-tab-pane>

            <n-tab-pane name="draws" tab="听牌威胁">
              <div class="threat-summary">
                <span>去重后的威胁组合</span>
                <strong>{{ analysis.uniqueThreatCount }} 组</strong>
              </div>
              <p class="threat-note">同一手牌可能同时属于多个听牌分类，分类数量不能直接相加。</p>
              <div v-if="analysis.drawGroups.length" class="group-list">
                <details v-for="group in analysis.drawGroups" :key="group.id" class="combo-group">
                  <summary>
                    <span><b>{{ group.label }}</b></span>
                    <strong>{{ group.count }} 组</strong>
                  </summary>
                  <div class="combo-list">
                    <span v-for="combo in group.combos" :key="combo">{{ combo }}</span>
                  </div>
                </details>
              </div>
              <div v-else class="empty-result">当前牌面没有需要单独标记的听牌威胁</div>
            </n-tab-pane>
          </n-tabs>
        </template>

        <div v-else class="result-placeholder">
          <CircleAlert v-if="blockingMessage" :size="28" />
          <Calculator v-else :size="30" />
          <strong>{{ blockingMessage || '录入手牌与翻牌后自动分析' }}</strong>
          <p>先输入两张手牌和三张完整翻牌；转牌、河牌可以随后继续补充。</p>
        </div>
      </section>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Calculator, CircleAlert, RotateCcw } from 'lucide-vue-next'
import { NButton, NInput, NModal, NTabPane, NTabs } from 'naive-ui'
import { useBattleStore } from '../../stores/battle'
import {
  CARD_RANKS,
  analyzeHandRange,
  formatCard,
  parseCardInput,
} from '../../utils/handRangeAnalyzer'

const props = withDefaults(defineProps<{
  show: boolean
  teleportTarget?: string | HTMLElement
}>(), {
  teleportTarget: 'body',
})
const emit = defineEmits<{ 'update:show': [value: boolean] }>()

const battleStore = useBattleStore()
const ranks = CARD_RANKS
const suits = [
  { code: 's', symbol: '♠', color: '#EDEDF2' },
  { code: 'h', symbol: '♥', color: '#F87171' },
  { code: 'd', symbol: '♦', color: '#6BA5F7' },
  { code: 'c', symbol: '♣', color: '#34D399' },
]

const heroInputRef = ref<{ focus: () => void } | null>(null)
const boardInputRef = ref<{ focus: () => void } | null>(null)
const heroText = ref('')
const boardText = ref('')
const heroInputError = ref('')
const boardInputError = ref('')
const activeTarget = ref<'hero' | 'board'>('hero')
const activeTab = ref<'stronger' | 'draws'>('stronger')
const advancedThisOpen = ref(false)

const heroCards = computed(() => battleStore.simulatorHeroCards)
const boardCards = computed(() => battleStore.simulatorBoardCards)
const analysis = computed(() => analyzeHandRange(heroCards.value, boardCards.value))
const strongerPercent = computed(() => analysis.value.totalCombos
  ? ((analysis.value.strongerCount / analysis.value.totalCombos) * 100).toFixed(2)
  : '0.00')
const blockingMessage = computed(() => heroInputError.value || boardInputError.value || analysis.value.error || '')

watch(() => props.show, async (show) => {
  if (!show) return
  heroText.value = heroCards.value.join('')
  boardText.value = boardCards.value.join('')
  heroInputError.value = ''
  boardInputError.value = ''
  activeTarget.value = 'hero'
  advancedThisOpen.value = heroCards.value.length === 2
  await nextTick()
  heroInputRef.value?.focus()
})

function handleHeroInput(value: string) {
  heroText.value = value
  const parsed = parseCardInput(value, 2)
  heroInputError.value = parsed.error || ''
  battleStore.setSimulatorCards(parsed.error ? [] : parsed.cards, boardCards.value)

  if (!parsed.error && parsed.cards.length === 2 && !advancedThisOpen.value) {
    advancedThisOpen.value = true
    activeTarget.value = 'board'
    nextTick(() => boardInputRef.value?.focus())
  }
}

function handleBoardInput(value: string) {
  boardText.value = value
  const parsed = parseCardInput(value, 5)
  boardInputError.value = parsed.error || ''
  battleStore.setSimulatorCards(heroCards.value, parsed.error ? [] : parsed.cards)
}

function normalizeHeroText() {
  const parsed = parseCardInput(heroText.value, 2)
  if (!parsed.error) heroText.value = parsed.normalized
}

function normalizeBoardText() {
  const parsed = parseCardInput(boardText.value, 5)
  if (!parsed.error) boardText.value = parsed.normalized
}

function focusTarget(target: 'hero' | 'board') {
  activeTarget.value = target
  nextTick(() => (target === 'hero' ? heroInputRef.value : boardInputRef.value)?.focus())
}

function resetHand() {
  battleStore.resetSimulator()
  heroText.value = ''
  boardText.value = ''
  heroInputError.value = ''
  boardInputError.value = ''
  activeTab.value = 'stronger'
  advancedThisOpen.value = false
  focusTarget('hero')
}

function removeCard(target: 'hero' | 'board', index: number) {
  if (target === 'hero') {
    const next = heroCards.value.filter((_, cardIndex) => cardIndex !== index)
    battleStore.setSimulatorCards(next, boardCards.value)
    heroText.value = next.join('')
    advancedThisOpen.value = false
  } else {
    const next = boardCards.value.filter((_, cardIndex) => cardIndex !== index)
    battleStore.setSimulatorCards(heroCards.value, next)
    boardText.value = next.join('')
  }
  activeTarget.value = target
}

function isSelected(card: string) {
  return heroCards.value.includes(card) || boardCards.value.includes(card)
}

function isBlocked(card: string) {
  return activeTarget.value === 'hero'
    ? boardCards.value.includes(card)
    : heroCards.value.includes(card)
}

function toggleLibraryCard(card: string) {
  if (isBlocked(card)) return
  if (activeTarget.value === 'hero') {
    const current = [...heroCards.value]
    const existingIndex = current.indexOf(card)
    if (existingIndex >= 0) current.splice(existingIndex, 1)
    else if (current.length < 2) current.push(card)
    battleStore.setSimulatorCards(current, boardCards.value)
    heroText.value = current.join('')
    heroInputError.value = ''
    if (current.length === 2) {
      advancedThisOpen.value = true
      activeTarget.value = 'board'
    }
    return
  }

  const current = [...boardCards.value]
  const existingIndex = current.indexOf(card)
  if (existingIndex >= 0) current.splice(existingIndex, 1)
  else if (current.length < 5) current.push(card)
  battleStore.setSimulatorCards(heroCards.value, current)
  boardText.value = current.join('')
  boardInputError.value = ''
}

function suitColor(card: string) {
  return suits.find((suit) => suit.code === card[1])?.color || 'var(--color-text-primary)'
}
</script>

<style scoped>
.hand-simulator-modal {
  width: min(1080px, 94vw);
  max-height: 92vh;
  background: var(--surface-overlay);
  box-shadow: var(--shadow-overlay);
}

.shortcut-hint {
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 500;
}

.simulator-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(360px, .85fr);
  gap: 16px;
  max-height: calc(92vh - 96px);
  overflow: hidden;
}

.input-panel,
.result-panel {
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-bg-card);
}

.input-panel {
  padding: 16px;
  overflow: auto;
}

.result-panel {
  padding: 16px;
  overflow-y: auto;
}

.section-heading,
.result-hero,
.threat-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.section-heading h3 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 15px;
}

.section-heading p,
.combo-summary,
.threat-note,
.result-placeholder p {
  margin: 4px 0 0;
  color: var(--color-text-muted);
  font-size: 12px;
}

.quick-fields {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 12px;
  margin-top: 16px;
}

.quick-field {
  display: grid;
  gap: 6px;
  color: var(--color-text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.quick-field small {
  min-height: 18px;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 400;
}

.quick-field small.field-error {
  color: var(--color-danger);
}

.selected-board {
  display: grid;
  gap: 8px;
  margin-top: 12px;
  padding: 10px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-bg);
}

.selected-group {
  display: flex;
  min-height: 34px;
  align-items: center;
  gap: 6px;
}

.selected-label {
  width: 36px;
  flex: 0 0 36px;
  color: var(--color-text-muted);
  font-size: 11px;
}

.selected-card,
.empty-card {
  display: inline-flex;
  min-width: 38px;
  height: 30px;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 700;
}

.selected-card {
  border: 1px solid var(--color-border-strong);
  background: var(--color-bg-card);
  cursor: pointer;
}

.selected-card:focus-visible,
.target-switch button:focus-visible,
.library-card:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.empty-card {
  border: 1px dashed var(--color-border);
  color: var(--color-text-muted);
}

.target-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  margin-top: 14px;
  padding: 4px;
  border-radius: 9px;
  background: var(--color-bg);
}

.target-switch button {
  border: 1px solid transparent;
  border-radius: 7px;
  padding: 7px 10px;
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 600;
  transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), background-color 140ms var(--ease-out);
}

.target-switch button.active {
  border-color: var(--color-border-strong);
  background: var(--color-bg-card);
  color: var(--color-primary);
}

.target-switch button:active,
.library-card:active,
.selected-card:active {
  transform: scale(.98);
}

.card-library {
  min-width: 520px;
  margin-top: 10px;
}

.suit-row {
  display: grid;
  grid-template-columns: 28px repeat(13, minmax(28px, 1fr));
  gap: 4px;
  margin-top: 5px;
}

.suit-symbol {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  font-weight: 700;
}

.library-card {
  height: 32px;
  border: 1px solid var(--color-border);
  border-radius: 7px;
  background: var(--color-bg);
  font-size: 12px;
  font-weight: 700;
  transition: border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), opacity 140ms var(--ease-out);
}

.library-card.selected {
  border-color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 14%, var(--color-bg));
}

.library-card.blocked {
  cursor: not-allowed;
  opacity: .22;
}

.result-hero {
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-border);
}

.result-hero span,
.threat-summary span {
  color: var(--color-text-muted);
  font-size: 12px;
}

.result-hero strong {
  color: var(--color-text-primary);
  font-size: 16px;
}

.result-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 14px;
}

.metric {
  display: grid;
  gap: 4px;
  padding: 10px;
  border: 1px solid var(--color-border);
  border-radius: 9px;
  background: var(--color-bg);
}

.metric span {
  color: var(--color-text-muted);
  font-size: 11px;
}

.metric strong {
  color: var(--color-text-primary);
  font-size: 18px;
}

.metric-danger strong { color: var(--color-danger); }
.metric-success strong { color: var(--color-success); }

.combo-summary {
  margin: 12px 0 6px;
  line-height: 1.65;
}

.combo-summary strong { color: var(--color-text-secondary); }

.group-list {
  display: grid;
  gap: 8px;
  padding-top: 4px;
}

.combo-group {
  border: 1px solid var(--color-border);
  border-radius: 9px;
  background: var(--color-bg);
}

.combo-group summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  color: var(--color-text-secondary);
  cursor: pointer;
  font-size: 12px;
}

.combo-group summary strong { color: var(--color-primary); }

.combo-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  max-height: 150px;
  overflow-y: auto;
  padding: 0 12px 12px;
}

.combo-list span {
  padding: 3px 6px;
  border-radius: 6px;
  background: var(--color-bg-hover);
  color: var(--color-text-secondary);
  font-size: 11px;
}

.threat-summary {
  margin-top: 4px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 9px;
  background: var(--color-bg);
}

.threat-summary strong { color: var(--color-warning); }
.threat-note { margin: 8px 0 10px; line-height: 1.55; }

.empty-result,
.result-placeholder {
  color: var(--color-text-muted);
  text-align: center;
}

.empty-result {
  padding: 28px 12px;
  font-size: 12px;
}

.result-placeholder {
  display: flex;
  min-height: 420px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.result-placeholder strong {
  max-width: 280px;
  color: var(--color-text-secondary);
  font-size: 14px;
}

.result-placeholder p {
  max-width: 300px;
  line-height: 1.6;
}

@media (hover: hover) and (pointer: fine) {
  .selected-card:hover,
  .library-card:not(:disabled):hover {
    border-color: var(--color-primary);
    background: var(--color-bg-hover);
  }

  .target-switch button:not(.active):hover {
    color: var(--color-text-secondary);
  }
}

@media (max-width: 820px) {
  .hand-simulator-modal {
    width: 96vw;
    max-height: 96vh;
  }

  .simulator-layout {
    display: block;
    max-height: calc(96vh - 92px);
    overflow-y: auto;
  }

  .input-panel,
  .result-panel {
    overflow: visible;
  }

  .result-panel { margin-top: 12px; }
  .quick-fields { grid-template-columns: 1fr; }
  .card-library { overflow-x: auto; }
  .result-placeholder { min-height: 240px; }
}
</style>
