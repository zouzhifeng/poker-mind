import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function listTags(userId: string, category?: string) {
  const where: any = {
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
  if (tag.isPreset) throw new Error('不能修改预设标签')
  if (tag.userId !== userId) throw new Error('无权修改此标签')

  return prisma.tag.update({
    where: { id: tagId },
    data,
  })
}

export async function deleteTag(userId: string, tagId: string) {
  const tag = await prisma.tag.findUnique({ where: { id: tagId } })
  if (!tag) throw new Error('标签不存在')
  if (tag.isPreset) throw new Error('不能删除预设标签')
  if (tag.userId !== userId) throw new Error('无权删除此标签')

  await prisma.playerTag.deleteMany({ where: { tagId } })
  await prisma.tag.delete({ where: { id: tagId } })
}
