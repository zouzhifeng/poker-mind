import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Player } from '../api/player'

export type TableSize = 2 | 6 | 9
export type SeatType = 'empty' | 'hero' | 'opponent'

export interface TableSeatState {
  number: number
  type: SeatType
  player: Player | null
}

interface BattleSnapshot {
  tableSize: TableSize
  seats: TableSeatState[]
  isActive: boolean
  startedAt: string | null
  simulatorHeroCards?: string[]
  simulatorBoardCards?: string[]
}

const STORAGE_KEY = 'poker-mind:battle'
const DEFAULT_TABLE_SIZE: TableSize = 6

function createEmptySeat(number: number): TableSeatState {
  return { number, type: 'empty', player: null }
}

function createSeats(size: TableSize, existing: TableSeatState[] = []) {
  return Array.from({ length: size }, (_, index) => {
    const number = index + 1
    return existing.find((seat) => seat.number === number) || createEmptySeat(number)
  })
}

function loadSnapshot(): BattleSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const snapshot = JSON.parse(raw) as BattleSnapshot
    if (![2, 6, 9].includes(snapshot.tableSize)) return null
    return snapshot
  } catch {
    return null
  }
}

export const useBattleStore = defineStore('battle', () => {
  const snapshot = loadSnapshot()
  const tableSize = ref<TableSize>(snapshot?.tableSize || DEFAULT_TABLE_SIZE)
  const seats = ref<TableSeatState[]>(createSeats(tableSize.value, snapshot?.seats))
  const isActive = ref(snapshot?.isActive || false)
  const startedAt = ref<string | null>(snapshot?.startedAt || null)
  const simulatorHeroCards = ref<string[]>(
    Array.isArray(snapshot?.simulatorHeroCards) ? snapshot.simulatorHeroCards.slice(0, 2) : [],
  )
  const simulatorBoardCards = ref<string[]>(
    Array.isArray(snapshot?.simulatorBoardCards) ? snapshot.simulatorBoardCards.slice(0, 5) : [],
  )

  const heroSeat = computed(() => seats.value.find((seat) => seat.type === 'hero') || null)
  const seatedOpponentIds = computed(() =>
    seats.value
      .filter((seat) => seat.type === 'opponent' && seat.player)
      .map((seat) => seat.player!.id)
  )

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      tableSize: tableSize.value,
      seats: seats.value,
      isActive: isActive.value,
      startedAt: startedAt.value,
      simulatorHeroCards: simulatorHeroCards.value,
      simulatorBoardCards: simulatorBoardCards.value,
    }))
  }

  function setTableSize(size: TableSize) {
    tableSize.value = size
    seats.value = createSeats(size, seats.value)
    persist()
  }

  function setHero(seatNumber: number) {
    seats.value = seats.value.map((seat) => {
      if (seat.number === seatNumber) return { ...seat, type: 'hero', player: null }
      if (seat.type === 'hero') return createEmptySeat(seat.number)
      return seat
    })
    persist()
  }

  function setOpponent(seatNumber: number, player: Player) {
    seats.value = seats.value.map((seat) => {
      if (seat.type === 'opponent' && seat.player?.id === player.id) return createEmptySeat(seat.number)
      if (seat.number === seatNumber) return { ...seat, type: 'opponent', player }
      return seat
    })
    persist()
  }

  function clearSeat(seatNumber: number) {
    seats.value = seats.value.map((seat) =>
      seat.number === seatNumber ? createEmptySeat(seat.number) : seat
    )
    persist()
  }

  function reset() {
    seats.value = createSeats(tableSize.value)
    isActive.value = false
    startedAt.value = null
    simulatorHeroCards.value = []
    simulatorBoardCards.value = []
    persist()
  }

  function setSimulatorCards(heroCards: string[], boardCards: string[]) {
    simulatorHeroCards.value = heroCards.slice(0, 2)
    simulatorBoardCards.value = boardCards.slice(0, 5)
    persist()
  }

  function resetSimulator() {
    simulatorHeroCards.value = []
    simulatorBoardCards.value = []
    persist()
  }

  function toggleActive() {
    isActive.value = !isActive.value
    startedAt.value = isActive.value ? new Date().toISOString() : null
    persist()
  }

  return {
    tableSize,
    seats,
    isActive,
    startedAt,
    simulatorHeroCards,
    simulatorBoardCards,
    heroSeat,
    seatedOpponentIds,
    setTableSize,
    setHero,
    setOpponent,
    clearSeat,
    setSimulatorCards,
    resetSimulator,
    reset,
    toggleActive,
  }
})
