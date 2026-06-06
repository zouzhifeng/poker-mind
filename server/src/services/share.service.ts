import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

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
    items: items.map((player) => ({
      id: player.id,
      name: player.name,
      avatar: player.avatar,
      style: player.style,
      note: player.note,
      tags: player.tags.map((pt) => pt.tag),
      createdAt: player.createdAt,
    })),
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
