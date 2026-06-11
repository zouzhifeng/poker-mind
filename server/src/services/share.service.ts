import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

function formatPlayerItem(player: any) {
  return {
    id: player.id,
    name: player.name,
    avatar: player.avatar,
    style: player.style,
    note: player.note,
    tags: player.tags.map((pt: any) => pt.tag),
    createdAt: player.createdAt,
    updatedAt: player.updatedAt,
  }
}

export async function explorePlayers(currentUserId: string, page: number, pageSize: number, style?: string) {
  const where: any = {
    isPublic: true,
    userId: { not: currentUserId },
  }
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
    items: items.map(formatPlayerItem),
    total,
  }
}

export async function favoritePlayer(userId: string, playerId: string) {
  const player = await prisma.player.findUnique({ where: { id: playerId } })
  if (!player) throw new Error('对手不存在')
  if (!player.isPublic) throw new Error('该对手未公开')
  if (player.userId === userId) throw new Error('不能收藏自己的对手')

  const existing = await prisma.favoritePlayer.findUnique({
    where: { userId_playerId: { userId, playerId } },
  })
  if (existing) throw new Error('已经收藏过该对手')

  const fav = await prisma.favoritePlayer.create({
    data: { userId, playerId },
  })
  return { favoriteId: fav.id }
}

export async function unfavoritePlayer(userId: string, playerId: string) {
  await prisma.favoritePlayer.deleteMany({
    where: { userId, playerId },
  })
}

export async function syncPlayer(userId: string, sharedPlayerId: string, targetPlayerId?: string) {
  const shared = await prisma.player.findUnique({
    where: { id: sharedPlayerId },
    include: { tags: { include: { tag: true } } },
  })
  if (!shared) throw new Error('对手不存在')
  if (!shared.isPublic) throw new Error('该对手未公开')
  if (shared.userId === userId) throw new Error('不能同步自己的对手')

  const sharedTagIds = shared.tags.map((pt) => pt.tagId)

  if (!targetPlayerId) {
    const newPlayer = await prisma.player.create({
      data: {
        userId,
        name: shared.name,
        avatar: shared.avatar,
        style: shared.style,
        note: shared.note,
        isPublic: false,
        tags: sharedTagIds.length
          ? { create: sharedTagIds.map((tagId) => ({ tagId })) }
          : undefined,
      },
      include: { tags: { include: { tag: true } } },
    })

    await prisma.favoritePlayer.upsert({
      where: { userId_playerId: { userId, playerId: sharedPlayerId } },
      create: { userId, playerId: sharedPlayerId },
      update: {},
    })

    return { action: 'created', player: formatPlayerItem(newPlayer) }
  }

  const target = await prisma.player.findFirst({
    where: { id: targetPlayerId, userId },
    include: { tags: { include: { tag: true } } },
  })
  if (!target) throw new Error('目标对手不存在')

  const existingTagIds = new Set(target.tags.map((pt) => pt.tagId))
  const newTagIds = sharedTagIds.filter((id) => !existingTagIds.has(id))

  if (newTagIds.length > 0) {
    await prisma.playerTag.createMany({
      data: newTagIds.map((tagId) => ({ playerId: targetPlayerId, tagId })),
      skipDuplicates: true,
    })
  }

  let mergedNote = target.note || ''
  const sharedNote = shared.note || ''
  if (sharedNote) {
    if (mergedNote && mergedNote.includes(sharedNote)) {
      // 已包含，不追加
    } else if (mergedNote) {
      mergedNote = mergedNote + '\n\n' + sharedNote
    } else {
      mergedNote = sharedNote
    }
  }

  const updated = await prisma.player.update({
    where: { id: targetPlayerId },
    data: { note: mergedNote || null },
    include: { tags: { include: { tag: true } } },
  })

  await prisma.favoritePlayer.upsert({
    where: { userId_playerId: { userId, playerId: sharedPlayerId } },
    create: { userId, playerId: sharedPlayerId },
    update: {},
  })

  return { action: 'merged', player: formatPlayerItem(updated), newTagIds }
}

export async function listFavorites(userId: string) {
  const favorites = await prisma.favoritePlayer.findMany({
    where: { userId },
    include: { player: { include: { tags: { include: { tag: true } } } } },
    orderBy: { createdAt: 'desc' },
  })

  return {
    items: favorites.map((fav) => ({
      id: fav.player.id,
      name: fav.player.name,
      avatar: fav.player.avatar,
      style: fav.player.style,
      note: fav.player.note,
      isPublic: fav.player.isPublic,
      tags: fav.player.tags.map((pt) => pt.tag),
      createdAt: fav.player.createdAt,
      updatedAt: fav.player.updatedAt,
      favoriteId: fav.id,
      favoritedAt: fav.createdAt,
    })),
  }
}
