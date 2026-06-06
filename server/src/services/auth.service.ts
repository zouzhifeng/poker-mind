import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { config } from '../config'

const prisma = new PrismaClient()

export async function login(username: string, password: string) {
  const user = await prisma.user.findUnique({ where: { username } })
  if (!user) throw new Error('用户名或密码错误')
  if (user.status === 'disabled') throw new Error('账号已被禁用')

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) throw new Error('用户名或密码错误')

  const token = jwt.sign(
    { userId: user.id, username: user.username, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn as any }
  )

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      nickname: user.nickname,
      role: user.role,
    },
  }
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new Error('用户不存在')
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    role: user.role,
  }
}
