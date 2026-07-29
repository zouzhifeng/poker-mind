export interface HandActionLike {
  action: string
}

export interface TimelineActionLike extends HandActionLike {
  actor: string
  betSize: string
}

const actionLabels: Record<string, string> = {
  call: 'call',
  fold: 'fold',
  check: 'check',
  bet: 'bet',
  raise: 'raise',
  'check-raise': 'check-raise',
  'all-in': 'allin',
  allin: 'allin',
}

export function isAggressiveAction(action: string) {
  return ['bet', 'raise', 'check-raise', 'all-in', 'allin'].includes(action) || /^\d+bet$/.test(action)
}

export function getHandActionLabel(action: string, previousActions: HandActionLike[] = []) {
  if (action === 'raise') {
    const previousAggression = previousActions.filter((item) => isAggressiveAction(item.action)).length
    return previousAggression >= 2 ? `${previousAggression + 1}-bet` : 'raise'
  }
  if (/^\d+bet$/.test(action)) return action.replace('bet', '-bet')
  return actionLabels[action] || action
}

export function needsBetSize(action: string) {
  return ['raise', 'bet', 'check-raise', 'all-in', 'allin'].includes(action) || /^\d+bet$/.test(action)
}

function isSameActor(left: TimelineActionLike, right: TimelineActionLike) {
  return left.actor === right.actor
}

export function validateHandTimelines(timelines: Record<string, TimelineActionLike[]>) {
  const streetLabels: Record<string, string> = { preflop: '翻前', flop: '翻牌', turn: '转牌', river: '河牌' }

  const inactiveActors = new Set<string>()
  for (const street of ['preflop', 'flop', 'turn', 'river']) {
    const timeline = timelines[street] || []
    for (const [index, item] of timeline.entries()) {
      const prefix = `${streetLabels[street] || street}第 ${index + 1} 个动作`
      if (inactiveActors.has(item.actor)) return `${prefix}中的玩家此前已弃牌或全下，不能继续行动`
      if (!item.action) return `${prefix}请选择动作`
      if (needsBetSize(item.action) && !item.betSize.trim()) return `${prefix}请填写注码`

      const previous = timeline[index - 1]
      if (previous && isSameActor(previous, item)) {
        return `${prefix}与上一个动作属于同一玩家，请补充中间玩家的动作`
      }

      if (street !== 'preflop' && item.action === 'call') {
        const hasOpponentBet = timeline
          .slice(0, index)
          .some((previousAction) => !isSameActor(previousAction, item) && isAggressiveAction(previousAction.action))
        if (!hasOpponentBet) return `${prefix}前缺少其他玩家的下注或加注`
      }
      if (['fold', 'all-in', 'allin'].includes(item.action)) inactiveActors.add(item.actor)
    }
  }
  return null
}

export interface HandPotConfig {
  tableSize: number
  smallBlind: string
  bigBlind: string
  hasAnte: boolean
  ante: string
  position: string
  participants?: { id: string; position: string }[]
}

function toAmount(value: string) {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

export function calculateHandPots(config: HandPotConfig, timelines: Record<string, TimelineActionLike[]>) {
  const smallBlind = toAmount(config.smallBlind)
  const bigBlind = toAmount(config.bigBlind)
  const ante = config.hasAnte ? toAmount(config.ante) : 0
  const initialPot = smallBlind + bigBlind + ante * config.tableSize
  let actionContribution = 0
  const streets: Record<string, { total: number; streetContribution: number }> = {}

  for (const street of ['preflop', 'flop', 'turn', 'river']) {
    const contributionBeforeStreet = actionContribution
    const commitments = new Map<string, number>()
    if (street === 'preflop') {
      const seatedPlayers = [
        { id: 'hero', position: config.position },
        ...(config.participants || []),
      ]
      seatedPlayers.forEach((player) => {
        if (player.position === 'SB') commitments.set(player.id, smallBlind)
        if (player.position === 'BB') commitments.set(player.id, bigBlind)
      })
    }
    let currentBet = Math.max(...commitments.values(), 0)

    for (const [index, action] of (timelines[street] || []).entries()) {
      const actorKey = action.actor
      const committed = commitments.get(actorKey) || 0
      if (action.action === 'call') {
        actionContribution += Math.max(0, currentBet - committed)
        commitments.set(actorKey, currentBet)
        continue
      }
      if (isAggressiveAction(action.action) || action.action === 'all-in') {
        const target = toAmount(action.betSize)
        actionContribution += Math.max(0, target - committed)
        commitments.set(actorKey, Math.max(committed, target))
        currentBet = Math.max(currentBet, target)
      }
    }
    streets[street] = {
      total: initialPot + actionContribution,
      streetContribution: actionContribution - contributionBeforeStreet,
    }
  }

  return { initialPot, actionContribution, total: initialPot + actionContribution, streets }
}

export function calculateHandPot(config: HandPotConfig, timelines: Record<string, TimelineActionLike[]>) {
  return calculateHandPots(config, timelines)
}

export interface HandStackConfig extends HandPotConfig {
  heroStack: string | null
  participants: { id: string; position: string; stack: string | null }[]
}

export function calculateHandStackStates(config: HandStackConfig, timelines: Record<string, TimelineActionLike[]>) {
  const initialStacks = new Map<string, number>()
  const positions = new Map<string, string>([['hero', config.position]])
  const heroStack = toAmount(config.heroStack || '')
  if (heroStack) initialStacks.set('hero', heroStack)
  config.participants.forEach((participant) => {
    positions.set(participant.id, participant.position)
    const stack = toAmount(participant.stack || '')
    if (stack) initialStacks.set(participant.id, stack)
  })

  const totalContributions = new Map<string, number>()
  const states: Record<string, Record<string, number>> = {}
  const smallBlind = toAmount(config.smallBlind)
  const bigBlind = toAmount(config.bigBlind)
  const ante = config.hasAnte ? toAmount(config.ante) : 0

  for (const street of ['preflop', 'flop', 'turn', 'river']) {
    const commitments = new Map<string, number>()
    if (street === 'preflop') {
      for (const [actor, position] of positions) {
        const blind = position === 'SB' ? smallBlind : position === 'BB' ? bigBlind : 0
        const startingContribution = blind + (initialStacks.has(actor) ? ante : 0)
        if (startingContribution) {
          commitments.set(actor, startingContribution)
          totalContributions.set(actor, startingContribution)
        }
      }
    }
    let currentBet = Math.max(...commitments.values(), 0)
    for (const action of timelines[street] || []) {
      const committed = commitments.get(action.actor) || 0
      let added = 0
      if (action.action === 'call') {
        added = Math.max(0, currentBet - committed)
        commitments.set(action.actor, currentBet)
      } else if (isAggressiveAction(action.action) || action.action === 'all-in') {
        const target = toAmount(action.betSize)
        added = Math.max(0, target - committed)
        commitments.set(action.actor, Math.max(committed, target))
        currentBet = Math.max(currentBet, target)
      }
      if (added) totalContributions.set(action.actor, (totalContributions.get(action.actor) || 0) + added)
    }
    states[street] = Object.fromEntries([...initialStacks.entries()].map(([actor, stack]) => [actor, Math.max(0, stack - (totalContributions.get(actor) || 0))]))
  }
  return states
}
