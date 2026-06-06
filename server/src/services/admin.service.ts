import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

export async function listUsers(page: number, pageSize: number) {
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        username: true,
        nickname: true,
        role: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count(),
  ])
  return { items, total }
}

export async function createUser(data: { username: string; nickname: string; password: string; role: string }) {
  const existing = await prisma.user.findUnique({ where: { username: data.username } })
  if (existing) throw new Error('用户名已存在')

  const passwordHash = await bcrypt.hash(data.password, 10)
  return prisma.user.create({
    data: {
      username: data.username,
      nickname: data.nickname,
      passwordHash,
      role: data.role,
    },
    select: {
      id: true,
      username: true,
      nickname: true,
      role: true,
      status: true,
      createdAt: true,
    },
  })
}

export async function updateUser(id: string, data: { nickname?: string; status?: string; role?: string }) {
  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      username: true,
      nickname: true,
      role: true,
      status: true,
      createdAt: true,
    },
  })
}

export async function resetPassword(id: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 10)
  await prisma.user.update({
    where: { id },
    data: { passwordHash },
  })
}
