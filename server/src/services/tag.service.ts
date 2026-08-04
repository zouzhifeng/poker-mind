import { prisma } from '../lib/prisma'

export async function listTags(userId: string, category?: string) {
  const hidden = await prisma.hiddenPresetTag.findMany({
    where: { userId },
    select: { tagId: true },
  })
  const hiddenIds = hidden.map((h) => h.tagId)

  const where: any = {
    id: { notIn: hiddenIds },
    OR: [
      { isPreset: true },
      { userId },
    ],
  }
  if (category) where.category = category

  const items = await prisma.tag.findMany({
    where,
    orderBy: [{ isPreset: 'desc' }, { category: 'asc' }, { name: 'asc' }],
  })
  return { items }
}

export async function createTag(userId: string, data: { name: string; category: string; color?: string }) {
  const tag = await prisma.tag.create({
    data: {
      userId,
      name: data.name,
      category: data.category,
      color: data.color || null,
      isPreset: false,
    },
  })
  return tag
}

export async function updateTag(userId: string, tagId: string, data: { name?: string; category?: string; color?: string }) {
  const tag = await prisma.tag.findUnique({ where: { id: tagId } })
  if (!tag) throw new Error('标签不存在')

  if (tag.isPreset) {
    return prisma.$transaction(async (tx) => {
      const newTag = await tx.tag.create({
        data: {
          userId,
          name: data.name || tag.name,
          category: data.category || tag.category,
          color: data.color !== undefined ? data.color : tag.color,
          isPreset: false,
        },
      })

      const playerTags = await tx.playerTag.findMany({
        where: { tagId, player: { userId } },
        select: { playerId: true },
      })
      if (playerTags.length > 0) {
        await tx.playerTag.createMany({
          data: playerTags.map(({ playerId }) => ({ playerId, tagId: newTag.id })),
          skipDuplicates: true,
        })
        await tx.playerTag.deleteMany({
          where: { tagId, playerId: { in: playerTags.map(({ playerId }) => playerId) } },
        })
      }

      await tx.hiddenPresetTag.upsert({
        where: { userId_tagId: { userId, tagId } },
        create: { userId, tagId },
        update: {},
      })

      return newTag
    })
  }

  if (tag.userId !== userId) throw new Error('无权修改此标签')
  return prisma.tag.update({
    where: { id: tagId },
    data,
  })
}

export async function deleteTag(userId: string, tagId: string) {
  const tag = await prisma.tag.findUnique({ where: { id: tagId } })
  if (!tag) throw new Error('标签不存在')

  if (tag.isPreset) {
    await prisma.$transaction(async (tx) => {
      const playerTags = await tx.playerTag.findMany({
        where: { tagId, player: { userId } },
        select: { playerId: true },
      })
      if (playerTags.length > 0) {
        await tx.playerTag.deleteMany({
          where: { tagId, playerId: { in: playerTags.map(({ playerId }) => playerId) } },
        })
      }

      await tx.hiddenPresetTag.upsert({
        where: { userId_tagId: { userId, tagId } },
        create: { userId, tagId },
        update: {},
      })
    })
    return
  }

  if (tag.userId !== userId) throw new Error('无权删除此标签')
  await prisma.playerTag.deleteMany({ where: { tagId } })
  await prisma.tag.delete({ where: { id: tagId } })
}
