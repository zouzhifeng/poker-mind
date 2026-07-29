import { prisma } from '../lib/prisma'

const playerSelect = { id: true, name: true } as const

async function ensureOwnedPlayer(userId: string, playerId?: string | null) {
  if (!playerId) return
  const player = await prisma.player.findFirst({ where: { id: playerId, userId }, select: { id: true } })
  if (!player) throw new Error('关联的对手不存在')
}

export async function listHandRecords(userId: string, page: number, pageSize: number, playerId?: string) {
  const where = playerId
    ? { userId, OR: [{ playerId }, { participants: { some: { playerId } } }] }
    : { userId }
  const [items, total] = await Promise.all([
    prisma.handRecord.findMany({
      where,
      include: { player: { select: playerSelect }, streets: { orderBy: { order: 'asc' } }, opponents: { orderBy: { order: 'asc' } }, participants: { orderBy: { order: 'asc' }, include: { player: { select: { id: true, name: true } } } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.handRecord.count({ where }),
  ])
  return { items, total }
}

export async function getHandRecord(userId: string, id: string) {
  const record = await prisma.handRecord.findFirst({
    where: { id, userId },
    include: {
      streets: { orderBy: { order: 'asc' } },
      opponents: { orderBy: { order: 'asc' } },
      participants: { orderBy: { order: 'asc' }, include: { player: { select: { id: true, name: true } } } },
      player: { select: playerSelect },
    },
  })
  if (!record) throw new Error('牌谱不存在')
  return record
}

export async function createHandRecord(userId: string, data: {
  hand: string
  playerId?: string | null
  position: string
  tableSize?: 6 | 9
  smallBlind?: string
  bigBlind?: string
  hasAnte?: boolean
  ante?: string
  heroStack?: string
  flop?: string
  turn?: string
  river?: string
  result?: string
  potSize?: string
  note?: string
  streets?: { street: string; action: string; betSize?: string; order?: number }[]
  opponents?: { street: string; action: string; betSize?: string; order?: number; participantId?: string }[]
  participants?: { id: string; playerId?: string | null; label: string; position: string; stack?: string; holeCards?: string; order?: number }[]
}) {
  await ensureOwnedPlayer(userId, data.playerId)
  const record = await prisma.handRecord.create({
    data: {
      userId,
      playerId: data.playerId || null,
      hand: data.hand,
      position: data.position,
      tableSize: data.tableSize ?? 9,
      smallBlind: data.smallBlind ?? '0.5',
      bigBlind: data.bigBlind ?? '1',
      hasAnte: data.hasAnte ?? false,
      ante: data.hasAnte ? data.ante || null : null,
      heroStack: data.heroStack || null,
      flop: data.flop || null,
      turn: data.turn || null,
      river: data.river || null,
      result: data.result || null,
      potSize: data.potSize || null,
      note: data.note || null,
      streets: data.streets?.length
        ? { create: data.streets.map((s, i) => ({ ...s, order: s.order ?? i + 1 })) }
        : undefined,
      participants: data.participants?.length
        ? { create: data.participants.map((participant, i) => ({ ...participant, order: participant.order ?? i + 1 })) }
        : undefined,
      opponents: data.opponents?.length
        ? { create: data.opponents.map((opponent, i) => ({ ...opponent, order: opponent.order ?? i + 1 })) }
        : undefined,
    },
    include: {
      streets: { orderBy: { order: 'asc' } },
      opponents: { orderBy: { order: 'asc' } },
      participants: { orderBy: { order: 'asc' }, include: { player: { select: { id: true, name: true } } } },
      player: { select: playerSelect },
    },
  })
  return record
}

export async function updateHandRecord(userId: string, id: string, data: {
  hand: string
  playerId?: string | null
  position: string
  tableSize?: 6 | 9
  smallBlind?: string
  bigBlind?: string
  hasAnte?: boolean
  ante?: string
  heroStack?: string
  flop?: string
  turn?: string
  river?: string
  result?: string
  potSize?: string
  note?: string
  streets?: { street: string; action: string; betSize?: string; order?: number }[]
  opponents?: { street: string; action: string; betSize?: string; order?: number; participantId?: string }[]
  participants?: { id: string; playerId?: string | null; label: string; position: string; stack?: string; holeCards?: string; order?: number }[]
}) {
  const existing = await prisma.handRecord.findFirst({ where: { id, userId } })
  if (!existing) throw new Error('牌谱不存在')
  await ensureOwnedPlayer(userId, data.playerId)

  return prisma.$transaction(async (tx) => {
    // Delete actions before seats so a recreated action never points to a
    // participant row that is about to be removed.
    await tx.handOpponent.deleteMany({ where: { handRecordId: id } })
    await tx.handStreet.deleteMany({ where: { handRecordId: id } })
    await tx.handParticipant.deleteMany({ where: { handRecordId: id } })

    await tx.handRecord.update({
      where: { id },
      data: {
        hand: data.hand,
        playerId: data.playerId === undefined ? existing.playerId : data.playerId || null,
        position: data.position,
        tableSize: data.tableSize ?? existing.tableSize,
        smallBlind: data.smallBlind ?? existing.smallBlind,
        bigBlind: data.bigBlind ?? existing.bigBlind,
        hasAnte: data.hasAnte ?? existing.hasAnte,
        ante: data.hasAnte === false ? null : data.ante ?? existing.ante,
        heroStack: data.heroStack || null,
        flop: data.flop || null,
        turn: data.turn || null,
        river: data.river || null,
        result: data.result || null,
        potSize: data.potSize || null,
        note: data.note || null,
      },
    })

    if (data.participants?.length) {
      await tx.handParticipant.createMany({
        data: data.participants.map((participant, index) => ({
          ...participant,
          handRecordId: id,
          order: participant.order ?? index + 1,
        })),
      })
    }
    if (data.streets?.length) {
      await tx.handStreet.createMany({
        data: data.streets.map((street, index) => ({
          ...street,
          handRecordId: id,
          order: street.order ?? index + 1,
        })),
      })
    }
    if (data.opponents?.length) {
      await tx.handOpponent.createMany({
        data: data.opponents.map((opponent, index) => ({
          ...opponent,
          handRecordId: id,
          order: opponent.order ?? index + 1,
        })),
      })
    }

    const record = await tx.handRecord.findUnique({
      where: { id },
      include: {
        streets: { orderBy: { order: 'asc' } },
        opponents: { orderBy: { order: 'asc' } },
        participants: { orderBy: { order: 'asc' }, include: { player: { select: { id: true, name: true } } } },
        player: { select: playerSelect },
      },
    })
    if (!record) throw new Error('牌谱不存在')
    return record
  })
}

export async function deleteHandRecord(userId: string, id: string) {
  const record = await prisma.handRecord.findFirst({ where: { id, userId } })
  if (!record) throw new Error('牌谱不存在')
  await prisma.handRecord.delete({ where: { id } })
}
