import {
  HAND_CATEGORY_LABELS,
  compareRank,
  evaluateBest,
  parseCards,
  type Card,
  type HandRank,
} from './handEvaluator'

const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const
const SUITS = ['s', 'h', 'd', 'c'] as const
const RANK_VALUE: Record<string, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  T: 10, J: 11, Q: 12, K: 13, A: 14,
}
const RANK_SYMBOL: Record<number, string> = {
  14: 'A', 13: 'K', 12: 'Q', 11: 'J', 10: 'T',
  9: '9', 8: '8', 7: '7', 6: '6', 5: '5', 4: '4', 3: '3', 2: '2',
}
const SUIT_SYMBOL: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }

export const CARD_RANKS = [...RANKS]
export const CARD_SUITS = [...SUITS]

export interface CardInputResult {
  cards: string[]
  normalized: string
  error: string | null
}

export interface ComboGroup {
  id: string
  category: string
  handClass: string
  count: number
  combos: string[]
}

export interface DrawGroup {
  id: 'flush' | 'open-ended' | 'gutshot'
  label: string
  count: number
  combos: string[]
}

export interface HandRangeAnalysis {
  valid: boolean
  error: string | null
  heroLabel: string
  totalCombos: number
  strongerCount: number
  tieCount: number
  weakerCount: number
  strongerGroups: ComboGroup[]
  drawGroups: DrawGroup[]
  uniqueThreatCount: number
}

interface MutableComboGroup extends ComboGroup {
  rank: HandRank
}

const EMPTY_ANALYSIS: HandRangeAnalysis = {
  valid: false,
  error: null,
  heroLabel: '',
  totalCombos: 0,
  strongerCount: 0,
  tieCount: 0,
  weakerCount: 0,
  strongerGroups: [],
  drawGroups: [],
  uniqueThreatCount: 0,
}

export function parseCardInput(value: string, maxCards: number): CardInputResult {
  const clean = value
    .trim()
    .replace(/10(?=\s*[shdc♠♥♦♣])/gi, 'T')
    .replace(/♠/g, 's')
    .replace(/♥/g, 'h')
    .replace(/♦/g, 'd')
    .replace(/♣/g, 'c')
    .replace(/[\s,，、/|]+/g, '')

  if (!clean) return { cards: [], normalized: '', error: null }
  if (clean.length % 2 !== 0) {
    return { cards: [], normalized: clean, error: '请输入完整的“点数 + 花色”，例如 AhKh' }
  }

  const cards: string[] = []
  for (let index = 0; index < clean.length; index += 2) {
    const rank = clean[index].toUpperCase()
    const suit = clean[index + 1].toLowerCase()
    if (!RANKS.includes(rank as typeof RANKS[number]) || !SUITS.includes(suit as typeof SUITS[number])) {
      return { cards: [], normalized: clean, error: `无法识别“${clean.slice(index, index + 2)}”` }
    }
    cards.push(rank + suit)
  }

  if (cards.length > maxCards) {
    return { cards: [], normalized: cards.join(''), error: `最多输入 ${maxCards} 张牌` }
  }
  if (new Set(cards).size !== cards.length) {
    return { cards: [], normalized: cards.join(''), error: '不能重复输入同一张牌' }
  }

  return { cards, normalized: cards.join(''), error: null }
}

export function formatCard(card: string) {
  return `${card[0]}${SUIT_SYMBOL[card[1]] || card[1]}`
}

export function formatCombo(cards: string[]) {
  return cards.map(formatCard).join(' ')
}

export function describeHandRank(rank: HandRank) {
  const label = HAND_CATEGORY_LABELS[rank.category] || '高牌'
  if (rank.category === 2) {
    return `一对 ${RANK_SYMBOL[rank.tiebreakers[0]]}，${RANK_SYMBOL[rank.tiebreakers[1]]} 踢脚`
  }
  if (rank.category === 3) {
    return `两对 ${RANK_SYMBOL[rank.tiebreakers[0]]} 和 ${RANK_SYMBOL[rank.tiebreakers[1]]}`
  }
  if (rank.category === 4) return `三条 ${RANK_SYMBOL[rank.tiebreakers[0]]}`
  if (rank.category === 5 || rank.category === 9) {
    return `${label}，${RANK_SYMBOL[rank.tiebreakers[0]]} 高`
  }
  return label
}

function createDeck() {
  return RANKS.flatMap((rank) => SUITS.map((suit) => rank + suit))
}

function cardCombinations(cards: string[]) {
  const result: string[][] = []
  for (let first = 0; first < cards.length - 1; first += 1) {
    for (let second = first + 1; second < cards.length; second += 1) {
      result.push([cards[first], cards[second]])
    }
  }
  return result
}

function handClass(holeCards: string[]) {
  return [...holeCards]
    .map((card) => card[0])
    .sort((a, b) => RANK_VALUE[b] - RANK_VALUE[a])
    .join('')
}

function groupCategory(holeCards: string[], boardCards: string[], rank: HandRank) {
  const firstRank = RANK_VALUE[holeCards[0][0]]
  const secondRank = RANK_VALUE[holeCards[1][0]]
  const boardRanks = boardCards.map((card) => RANK_VALUE[card[0]])
  const isPocketPair = firstRank === secondRank

  if (rank.category === 4 && isPocketPair && boardRanks.includes(firstRank)) return '暗三条'
  if (rank.category === 2 && isPocketPair && firstRank > Math.max(...boardRanks)) return '超对'
  return HAND_CATEGORY_LABELS[rank.category] || '高牌'
}

function hasStraight(cards: Card[]) {
  const ranks = new Set(cards.map((card) => card.rank))
  if (ranks.has(14)) ranks.add(1)
  for (let high = 14; high >= 5; high -= 1) {
    if ([0, 1, 2, 3, 4].every((offset) => ranks.has(high - offset))) return true
  }
  return false
}

function straightOutRanks(cards: Card[]) {
  if (hasStraight(cards)) return []
  const present = new Set(cards.map((card) => card.rank))
  const outs: number[] = []
  for (let rank = 2; rank <= 14; rank += 1) {
    if (present.has(rank)) continue
    if (hasStraight([...cards, { rank, suit: '?' }])) outs.push(rank)
  }
  return outs
}

function drawTypes(opponentCards: string[], boardCards: string[]) {
  if (boardCards.length >= 5) return []
  const cards = parseCards([...opponentCards, ...boardCards].join(''))
  const types: DrawGroup['id'][] = []
  const suitCounts = new Map<string, number>()
  cards.forEach((card) => suitCounts.set(card.suit, (suitCounts.get(card.suit) || 0) + 1))
  if ([...suitCounts.values()].some((count) => count === 4)) types.push('flush')

  const outs = straightOutRanks(cards)
  if (outs.length >= 2) types.push('open-ended')
  else if (outs.length === 1) types.push('gutshot')
  return types
}

export function analyzeHandRange(heroCards: string[], boardCards: string[]): HandRangeAnalysis {
  if (heroCards.length !== 2) {
    return { ...EMPTY_ANALYSIS, error: '请选择两张我的手牌' }
  }
  if (![3, 4, 5].includes(boardCards.length)) {
    const error = boardCards.length === 0
      ? '请至少录入完整翻牌'
      : boardCards.length < 3
        ? '翻牌需要完整录入三张牌'
        : '公共牌最多五张'
    return { ...EMPTY_ANALYSIS, error }
  }

  const knownCards = [...heroCards, ...boardCards]
  if (new Set(knownCards).size !== knownCards.length) {
    return { ...EMPTY_ANALYSIS, error: '我的手牌与公共牌中存在重复牌' }
  }

  const parsedHero = parseCards(heroCards.join(''))
  const parsedBoard = parseCards(boardCards.join(''))
  if (parsedHero.length !== 2 || parsedBoard.length !== boardCards.length) {
    return { ...EMPTY_ANALYSIS, error: '存在无法识别的牌面' }
  }

  const remainingCards = createDeck().filter((card) => !knownCards.includes(card))
  const combinations = cardCombinations(remainingCards)
  const heroRank = evaluateBest([...parsedHero, ...parsedBoard])
  const groups = new Map<string, MutableComboGroup>()
  const drawMap = new Map<DrawGroup['id'], Set<string>>([
    ['flush', new Set()],
    ['open-ended', new Set()],
    ['gutshot', new Set()],
  ])
  const uniqueThreats = new Set<string>()
  let strongerCount = 0
  let tieCount = 0

  combinations.forEach((opponentCards) => {
    const opponentRank = evaluateBest([...parseCards(opponentCards.join('')), ...parsedBoard])
    const comparison = compareRank(opponentRank, heroRank)
    const comboText = formatCombo(opponentCards)

    if (comparison > 0) {
      strongerCount += 1
      const category = groupCategory(opponentCards, boardCards, opponentRank)
      const compactHand = handClass(opponentCards)
      const id = `${category}:${compactHand}`
      const existing = groups.get(id)
      if (existing) {
        existing.count += 1
        existing.combos.push(comboText)
      } else {
        groups.set(id, {
          id,
          category,
          handClass: compactHand,
          count: 1,
          combos: [comboText],
          rank: opponentRank,
        })
      }
      return
    }

    if (comparison === 0) tieCount += 1
    drawTypes(opponentCards, boardCards).forEach((type) => {
      drawMap.get(type)?.add(comboText)
      uniqueThreats.add(comboText)
    })
  })

  const strongerGroups = [...groups.values()]
    .sort((a, b) => compareRank(b.rank, a.rank)
      || RANK_VALUE[b.handClass[0]] - RANK_VALUE[a.handClass[0]]
      || RANK_VALUE[b.handClass[1]] - RANK_VALUE[a.handClass[1]])
    .map(({ rank: _rank, ...group }) => group)

  const drawLabels: Record<DrawGroup['id'], string> = {
    flush: '同花听牌',
    'open-ended': '开放式顺子听牌',
    gutshot: '卡顺听牌',
  }
  const drawEntries = [...drawMap.entries()] as [DrawGroup['id'], Set<string>][]
  const drawGroups = drawEntries
    .filter(([, combos]) => combos.size > 0)
    .map(([id, combos]) => ({ id, label: drawLabels[id], count: combos.size, combos: [...combos] }))

  return {
    valid: true,
    error: null,
    heroLabel: describeHandRank(heroRank),
    totalCombos: combinations.length,
    strongerCount,
    tieCount,
    weakerCount: combinations.length - strongerCount - tieCount,
    strongerGroups,
    drawGroups,
    uniqueThreatCount: uniqueThreats.size,
  }
}
