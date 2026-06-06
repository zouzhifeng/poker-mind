import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function listPlayers(userId: string, page: number, pageSize: number, style?: string) {
  const where: any = { userId }
  if (style) where.style = style

  const [items, total] = await Promise.all([
    prisma.player.findMany({
      where,
      include: { tags: { include: { tag: true } } },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.player.count({ where }),
  ])

  return {
    items: items.map(formatPlayer),
    total,
  }
}

export async function getPlayerById(userId: string, playerId: string) {
  const player = await prisma.player.findFirst({
    where: { id: playerId, userId },
    include: { tags: { include: { tag: true } } },
  })
  if (!player) throw new Error('对手不存在')
  return formatPlayer(player)
}

export async function createPlayer(userId: string, data: {
  name: string
  avatar?: string
  style?: string
  note?: string
  tagIds?: string[]
}) {
  const player = await prisma.player.create({
    data: {
      userId,
      name: data.name,
      avatar: data.avatar || null,
      style: data.style || null,
      note: data.note || null,
      tags: data.tagIds?.length
        ? { create: data.tagIds.map((tagId) => ({ tagId })) }
        : undefined,
    },
    include: { tags: { include: { tag: true } } },
  })
  return formatPlayer(player)
}

export async function updatePlayer(userId: string, playerId: string, data: {
  name?: string
  avatar?: string
  style?: string
  note?: string
  isPublic?: boolean
  tagIds?: string[]
}) {
  await getPlayerById(userId, playerId)

  const updateData: any = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.avatar !== undefined) updateData.avatar = data.avatar || null
  if (data.style !== undefined) updateData.style = data.style || null
  if (data.note !== undefined) updateData.note = data.note || null
  if (data.isPublic !== undefined) updateData.isPublic = data.isPublic

  const player = await prisma.player.update({
    where: { id: playerId },
    data: updateData,
    include: { tags: { include: { tag: true } } },
  })

  if (data.tagIds !== undefined) {
    await prisma.playerTag.deleteMany({ where: { playerId } })
    if (data.tagIds.length > 0) {
      await prisma.playerTag.createMany({
        data: data.tagIds.map((tagId) => ({ playerId, tagId })),
      })
    }
    const refreshed = await prisma.player.findUnique({
      where: { id: playerId },
      include: { tags: { include: { tag: true } } },
    })
    return refreshed ? formatPlayer(refreshed) : formatPlayer(player)
  }

  return formatPlayer(player)
}

export async function deletePlayer(userId: string, playerId: string) {
  await getPlayerById(userId, playerId)
  await prisma.player.delete({ where: { id: playerId } })
}

export async function setPlayerTags(userId: string, playerId: string, tagIds: string[]) {
  await getPlayerById(userId, playerId)
  await prisma.playerTag.deleteMany({ where: { playerId } })
  if (tagIds.length > 0) {
    await prisma.playerTag.createMany({
      data: tagIds.map((tagId) => ({ playerId, tagId })),
    })
  }
  return prisma.playerTag.findMany({
    where: { playerId },
    include: { tag: true },
  })
}

function formatPlayer(player: any) {
  return {
    id: player.id,
    userId: player.userId,
    name: player.name,
    avatar: player.avatar,
    style: player.style,
    note: player.note,
    isPublic: player.isPublic,
    tags: player.tags?.map((pt: any) => pt.tag) || [],
    createdAt: player.createdAt,
    updatedAt: player.updatedAt,
  }
}
