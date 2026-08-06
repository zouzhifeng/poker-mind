export interface Card { rank: number; suit: string }
export interface HandRank { category: number; tiebreakers: number[] }
type CompareResult = -1 | 0 | 1

const RANK_MAP: Record<string, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  T: 10, J: 11, Q: 12, K: 13, A: 14,
}

export const HAND_CATEGORY_LABELS: Record<number, string> = {
  9: '同花顺', 8: '四条', 7: '葫芦', 6: '同花',
  5: '顺子', 4: '三条', 3: '两对', 2: '一对', 1: '高牌',
}

export function parseCard(card: string): Card | null {
  if (!card || card.length < 2) return null
  const rank = RANK_MAP[card[0]]
  if (!rank) return null
  return { rank, suit: card[1] }
}

export function parseCards(cards: string): Card[] {
  if (!cards) return []
  const parts = cards.match(/.{2}/g) || []
  return parts.map(parseCard).filter((c): c is Card => c !== null)
}

function combinations(arr: Card[], k: number): Card[][] {
  if (k > arr.length) return [arr]
  if (k === 0) return [[]]
  if (arr.length === k) return [arr]
  const [first, ...rest] = arr
  const withFirst = combinations(rest, k - 1).map((c) => [first, ...c])
  const withoutFirst = combinations(rest, k)
  return [...withFirst, ...withoutFirst]
}

function evaluate5(cards: Card[]): HandRank {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank)
  const ranks = sorted.map((c) => c.rank)
  const suits = sorted.map((c) => c.suit)

  const isFlush = suits.every((s) => s === suits[0])

  const isWheel = ranks[0] === 14 && ranks[1] === 5 && ranks[2] === 4 && ranks[3] === 3 && ranks[4] === 2
  const isStraight = isWheel
    ? true
    : ranks[0] - ranks[1] === 1 && ranks[1] - ranks[2] === 1
      && ranks[2] - ranks[3] === 1 && ranks[3] - ranks[4] === 1

  const straightHigh = isWheel ? 5 : ranks[0]

  const rankCounts = new Map<number, number>()
  for (const r of ranks) rankCounts.set(r, (rankCounts.get(r) || 0) + 1)
  const groups = [...rankCounts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0] - a[0])

  if (isFlush && isStraight) return { category: 9, tiebreakers: [straightHigh] }
  if (groups[0][1] === 4) return { category: 8, tiebreakers: [groups[0][0], groups[1][0]] }
  if (groups[0][1] === 3 && groups[1][1] === 2) return { category: 7, tiebreakers: [groups[0][0], groups[1][0]] }
  if (isFlush) return { category: 6, tiebreakers: ranks }
  if (isStraight) return { category: 5, tiebreakers: [straightHigh] }
  if (groups[0][1] === 3) return { category: 4, tiebreakers: [groups[0][0], groups[1][0], groups[2][0]] }
  if (groups[0][1] === 2 && groups[1][1] === 2) return { category: 3, tiebreakers: [groups[0][0], groups[1][0], groups[2][0]] }
  if (groups[0][1] === 2) return { category: 2, tiebreakers: [groups[0][0], ...groups.slice(1).map((g) => g[0])] }
  return { category: 1, tiebreakers: ranks }
}

export function evaluateBest(cards: Card[]): HandRank {
  if (cards.length <= 5) return evaluate5(cards.length === 5 ? cards : [...cards, ...Array(5 - cards.length).fill({ rank: 0, suit: '?' })])
  const combos = combinations(cards, 5)
  let best: HandRank | null = null
  for (const combo of combos) {
    const rank = evaluate5(combo)
    if (!best || compareRank(rank, best) > 0) best = rank
  }
  return best!
}

export function compareRank(a: HandRank, b: HandRank): CompareResult {
  if (a.category !== b.category) return a.category > b.category ? 1 : -1
  for (let i = 0; i < Math.max(a.tiebreakers.length, b.tiebreakers.length); i++) {
    const av = a.tiebreakers[i] ?? 0
    const bv = b.tiebreakers[i] ?? 0
    if (av !== bv) return av > bv ? 1 : -1
  }
  return 0
}

export interface HandResult {
  result: 'win' | 'lose' | 'tie' | 'fold'
  heroRank: HandRank
  opponentRanks: { name: string; rank: HandRank }[]
  heroLabel: string
  detail: string
}

export function autoCompareHands(
  heroHand: string,
  communityCards: string,
  opponents: { name: string; holeCards: string }[],
): HandResult | null {
  const heroCards = parseCards(heroHand)
  if (heroCards.length !== 2) return null

  const boardCards = parseCards(communityCards)
  if (boardCards.length < 3) return null

  const opponentsWithCards = opponents.filter((o) => o.holeCards && parseCards(o.holeCards).length === 2)
  if (opponentsWithCards.length === 0) return null

  const allCards = [...heroCards, ...boardCards]
  if (new Set(allCards.map((c) => c.rank + c.suit)).size !== allCards.length) return null

  for (const op of opponentsWithCards) {
    const opCards = parseCards(op.holeCards)
    if (new Set([...allCards, ...opCards].map((c) => c.rank + c.suit)).size !== allCards.length + opCards.length) return null
  }

  const heroRank = evaluateBest([...heroCards, ...boardCards])
  const opponentRanks = opponentsWithCards.map((op) => ({
    name: op.name,
    rank: evaluateBest([...parseCards(op.holeCards), ...boardCards]),
  }))

  let result: 'win' | 'lose' | 'tie' = 'win'
  for (const op of opponentRanks) {
    const cmp = compareRank(heroRank, op.rank)
    if (cmp < 0) { result = 'lose'; break }
    if (cmp === 0) result = result === 'lose' ? 'lose' : 'tie'
  }

  const heroLabel = HAND_CATEGORY_LABELS[heroRank.category] || '高牌'
  const opLabels = opponentRanks.map((o) => `${o.name}: ${HAND_CATEGORY_LABELS[o.rank.category] || '高牌'}`).join('，')
  const detail = `我的牌力: ${heroLabel}；对手牌力: ${opLabels}`

  return { result, heroRank, opponentRanks, heroLabel, detail }
}
