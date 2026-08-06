<template>
  <div
    ref="battlePage"
    class="battle-page mx-auto max-w-[1500px] p-4 md:p-6"
    :class="{ 'battle-page-fullscreen': isFullscreen }"
  >
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-xl font-bold">实时对战</h1>
          <span
            class="rounded-full px-2 py-0.5 text-xs"
            :class="battleStore.isActive ? 'bg-green-500/15 text-green-400' : 'bg-[#282837] text-[#B8B8C4]'"
          >
            {{ battleStore.isActive ? '进行中' : '配置中' }}
          </span>
        </div>
        <p class="mt-1 text-xs text-[#8B8B9B]">选择位置并把对手库中的玩家安排到牌桌上</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <n-button aria-keyshortcuts="Shift+P" @click="showHandSimulator = true">
          <template #icon><Calculator :size="18" /></template>
          牌力模拟
        </n-button>
        <n-button @click="toggleFullscreen">
          <span class="mr-1 text-base leading-none">{{ isFullscreen ? '↙' : '⛶' }}</span>
          {{ isFullscreen ? '退出全屏' : '全屏' }}
        </n-button>
        <n-popconfirm @positive-click="battleStore.reset()">
          <template #trigger><n-button>重置牌桌</n-button></template>
          确定清空当前牌桌配置吗？
        </n-popconfirm>
        <n-button :type="battleStore.isActive ? 'warning' : 'primary'" @click="toggleBattle">
          {{ battleStore.isActive ? '结束对战' : '开始对战' }}
        </n-button>
      </div>
    </div>

    <div class="battle-surface overflow-hidden rounded-xl">
      <div class="battle-surface__toolbar flex items-center justify-between gap-3 px-3 py-3 md:px-5">
        <div class="text-sm font-medium text-[--color-text-secondary]">牌桌人数</div>
        <n-radio-group
          :value="battleStore.tableSize"
          size="small"
          @update:value="changeTableSize"
        >
          <n-radio-button v-for="size in tableSizes" :key="size" :value="size">
            {{ size }} 人桌
          </n-radio-button>
        </n-radio-group>
      </div>

      <div class="battle-workspace">
        <OpponentSidebar
          :excluded-player-ids="battleStore.seatedOpponentIds"
          :selected-player-id="pendingPlayer?.id"
          @select="selectPendingPlayer"
          @drag-start="draggedPlayer = $event"
          @drag-end="draggedPlayer = null"
          @create-player="goCreatePlayer"
        />

        <main class="min-w-0 flex-1 p-2 md:p-4">
          <div
            v-if="pendingPlayer"
            class="mx-auto mb-2 flex max-w-xl items-center justify-between gap-2 rounded-lg border border-blue-400/40 bg-blue-500/10 px-3 py-2 text-xs text-blue-200"
          >
            <span>已选择「{{ pendingPlayer.name }}」，点击目标座位完成放置</span>
            <button class="text-blue-300 hover:text-white" @click="pendingPlayer = null">取消</button>
          </div>

          <PokerTable
            :table-size="battleStore.tableSize"
            :seats="battleStore.seats"
            :is-active="battleStore.isActive"
            @select-seat="openSeat"
            @drop-seat="dropOpponent"
            @remove-seat="removeOpponent"
            @view-history="showOpponentHistory"
          />

          <div class="grid gap-3 px-1 pb-1 sm:grid-cols-3">
            <div class="battle-stat rounded-lg p-3">
              <div class="text-xs text-[#8B8B9B]">我的位置</div>
              <div class="mt-1 text-sm font-semibold">
                {{ battleStore.heroSeat ? `座位 ${battleStore.heroSeat.number}` : '尚未选择' }}
              </div>
            </div>
            <div class="battle-stat rounded-lg p-3">
              <div class="text-xs text-[#8B8B9B]">已安排对手</div>
              <div class="mt-1 text-sm font-semibold">{{ battleStore.seatedOpponentIds.length }} 人</div>
            </div>
            <div class="battle-stat rounded-lg p-3">
              <div class="text-xs text-[#8B8B9B]">空余座位</div>
              <div class="mt-1 text-sm font-semibold">{{ emptySeatCount }} 个</div>
            </div>
          </div>
        </main>

        <OpponentHandHistory
          v-if="historyPlayer"
          :player="historyPlayer"
          @close="historyPlayer = null"
        />
      </div>
    </div>

    <SeatActionModal
      v-if="selectedSeat"
      :show="showSeatActions"
      :seat="selectedSeat"
      @close="closeSeatActions"
      @set-hero="setHero"
      @choose-opponent="chooseOpponent"
      @clear="clearSeat"
    />

    <OpponentPicker
      v-if="selectedSeat"
      :show="showOpponentPicker"
      :excluded-player-ids="battleStore.seatedOpponentIds"
      :current-player-id="selectedSeat.player?.id"
      @close="showOpponentPicker = false"
      @select="setOpponent"
      @create-player="goCreatePlayer"
    />

    <HandStrengthSimulatorModal v-model:show="showHandSimulator" :teleport-target="simulatorTeleportTarget" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Calculator } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { NButton, NPopconfirm, NRadioButton, NRadioGroup, useMessage } from 'naive-ui'
import type { Player } from '../api/player'
import { useBattleStore } from '../stores/battle'
import type { TableSeatState, TableSize } from '../stores/battle'
import OpponentPicker from '../components/battle/OpponentPicker.vue'
import OpponentSidebar from '../components/battle/OpponentSidebar.vue'
import PokerTable from '../components/battle/PokerTable.vue'
import SeatActionModal from '../components/battle/SeatActionModal.vue'
import OpponentHandHistory from '../components/battle/OpponentHandHistory.vue'
import HandStrengthSimulatorModal from '../components/battle/HandStrengthSimulatorModal.vue'

const battleStore = useBattleStore()
const router = useRouter()
const message = useMessage()
const tableSizes: TableSize[] = [2, 6, 9]
const selectedSeatNumber = ref<number | null>(null)
const showSeatActions = ref(false)
const showOpponentPicker = ref(false)
const draggedPlayer = ref<Player | null>(null)
const pendingPlayer = ref<Player | null>(null)
const historyPlayer = ref<Player | null>(null)
const battlePage = ref<HTMLElement | null>(null)
const isFullscreen = ref(false)
const showHandSimulator = ref(false)

const selectedSeat = computed(() =>
  battleStore.seats.find((seat) => seat.number === selectedSeatNumber.value) || null
)
const emptySeatCount = computed(() => battleStore.seats.filter((seat) => seat.type === 'empty').length)
const simulatorTeleportTarget = computed(() => isFullscreen.value && battlePage.value ? battlePage.value : 'body')

function changeTableSize(size: TableSize) {
  battleStore.setTableSize(size)
  selectedSeatNumber.value = null
}

function openSeat(seat: TableSeatState) {
  if (pendingPlayer.value) {
    placeOpponent(seat, pendingPlayer.value)
    pendingPlayer.value = null
    return
  }
  selectedSeatNumber.value = seat.number
  showSeatActions.value = true
}

function closeSeatActions() {
  showSeatActions.value = false
}

function setHero() {
  if (!selectedSeat.value) return
  battleStore.setHero(selectedSeat.value.number)
  showSeatActions.value = false
  message.success('已设置你的位置')
}

function chooseOpponent() {
  showSeatActions.value = false
  showOpponentPicker.value = true
}

function setOpponent(player: Player) {
  if (!selectedSeat.value) return
  placeOpponent(selectedSeat.value, player)
  showOpponentPicker.value = false
}

function selectPendingPlayer(player: Player) {
  pendingPlayer.value = pendingPlayer.value?.id === player.id ? null : player
}

function dropOpponent(seat: TableSeatState, droppedPlayer: Player | null) {
  const player = droppedPlayer || draggedPlayer.value
  if (!player) return
  placeOpponent(seat, player)
  draggedPlayer.value = null
  pendingPlayer.value = null
}

function placeOpponent(seat: TableSeatState, player: Player) {
  battleStore.setOpponent(seat.number, player)
  message.success(`${player.name} 已加入座位 ${seat.number}`)
}

function clearSeat() {
  if (!selectedSeat.value) return
  battleStore.clearSeat(selectedSeat.value.number)
  showSeatActions.value = false
}

function removeOpponent(seat: TableSeatState) {
  if (historyPlayer.value?.id === seat.player?.id) historyPlayer.value = null
  battleStore.clearSeat(seat.number)
  message.success(`已移除座位 ${seat.number} 的对手`)
}

function showOpponentHistory(player: Player) {
  historyPlayer.value = player
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else if (battlePage.value?.requestFullscreen) {
      await battlePage.value.requestFullscreen()
    } else {
      message.warning('当前浏览器不支持全屏显示')
    }
  } catch {
    message.warning('无法进入全屏，请检查浏览器权限')
  }
}

function syncFullscreenState() {
  isFullscreen.value = document.fullscreenElement === battlePage.value
}

function toggleBattle() {
  if (!battleStore.isActive && !battleStore.heroSeat) {
    message.warning('请先选择你的位置')
    return
  }
  battleStore.toggleActive()
  message.success(battleStore.isActive ? '对战已开始' : '对战已结束')
}

function goCreatePlayer() {
  showOpponentPicker.value = false
  router.push('/players/new')
}

function handleSimulatorShortcut(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  const isEditing = target instanceof HTMLInputElement
    || target instanceof HTMLTextAreaElement
    || target instanceof HTMLSelectElement
    || target?.isContentEditable
  if (isEditing || !event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.code !== 'KeyP') return
  event.preventDefault()
  showHandSimulator.value = true
}

onMounted(() => {
  document.addEventListener('fullscreenchange', syncFullscreenState)
  window.addEventListener('keydown', handleSimulatorShortcut)
})
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  window.removeEventListener('keydown', handleSimulatorShortcut)
})
</script>

<style scoped>
.battle-workspace {
  display: flex;
  min-height: 690px;
}

.battle-surface {
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
  box-shadow: var(--shadow-card);
}

.battle-surface__toolbar {
  border-bottom: 1px solid var(--color-border);
}

.battle-stat {
  border: 1px solid var(--color-border);
  background: rgba(255, 255, 255, .018);
}

.battle-page-fullscreen {
  width: 100vw;
  max-width: none;
  height: 100vh;
  overflow: auto;
  background: var(--color-bg-body);
}

.battle-page-fullscreen .battle-workspace {
  min-height: calc(100vh - 150px);
}

@media (max-width: 900px) {
  .battle-workspace {
    min-height: 0;
    flex-direction: column;
  }
}
</style>
