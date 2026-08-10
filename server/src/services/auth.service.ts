import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { config } from '../config'
import { prisma } from '../lib/prisma'

export async function login(username: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { username },
    include: { roleRecord: true },
  })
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
      roleName: user.roleRecord.name,
      permissions: user.roleRecord.permissions,
    },
  }
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { roleRecord: true },
  })
  if (!user) throw new Error('用户不存在')
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    role: user.role,
    roleName: user.roleRecord.name,
    permissions: user.roleRecord.permissions,
  }
}

/** 后台管理员登录（独立账号体系） */
export async function adminLogin(username: string, password: string) {
  const admin = await prisma.adminUser.findUnique({
    where: { username },
    include: { role: true },
  })
  if (!admin) throw new Error('用户名或密码错误')
  if (admin.status === 'disabled') throw new Error('账号已被禁用')

  const valid = await bcrypt.compare(password, admin.passwordHash)
  if (!valid) throw new Error('用户名或密码错误')

  const token = jwt.sign(
    { adminId: admin.id, username: admin.username },
    config.adminJwtSecret,
    { expiresIn: config.adminJwtExpiresIn as any }
  )

  return {
    token,
    admin: {
      id: admin.id,
      username: admin.username,
      nickname: admin.nickname,
      roleCode: admin.roleCode,
      roleName: admin.role.name,
      permissions: admin.role.permissions,
    },
  }
}

/** 后台管理员信息 */
export async function getAdminMe(adminId: string) {
  const admin = await prisma.adminUser.findUnique({
    where: { id: adminId },
    include: { role: true },
  })
  if (!admin) throw new Error('管理员不存在')
  return {
    id: admin.id,
    username: admin.username,
    nickname: admin.nickname,
    roleCode: admin.roleCode,
    roleName: admin.role.name,
    permissions: admin.role.permissions,
  }
}
