import bcrypt from 'bcrypt'
import { prisma } from '../lib/prisma'

export async function listUsers(page: number, pageSize: number) {
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        username: true,
        nickname: true,
        role: true,
        roleRecord: { select: { name: true } },
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count(),
  ])
  return {
    items: items.map(({ roleRecord, ...user }) => ({ ...user, roleName: roleRecord.name })),
    total,
  }
}

export async function createUser(data: { username: string; nickname: string; password: string; role: string }) {
  const existing = await prisma.user.findUnique({ where: { username: data.username } })
  if (existing) throw new Error('用户名已存在')
  const role = await prisma.role.findUnique({ where: { code: data.role } })
  if (!role) throw new Error('角色不存在')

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
      roleRecord: { select: { name: true } },
      status: true,
      createdAt: true,
    },
  }).then(({ roleRecord, ...user }) => ({ ...user, roleName: roleRecord.name }))
}

export async function updateUser(id: string, data: { nickname?: string; status?: string; role?: string }) {
  if (data.role) {
    const role = await prisma.role.findUnique({ where: { code: data.role } })
    if (!role) throw new Error('角色不存在')
  }
  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      username: true,
      nickname: true,
      role: true,
      roleRecord: { select: { name: true } },
      status: true,
      createdAt: true,
    },
  }).then(({ roleRecord, ...user }) => ({ ...user, roleName: roleRecord.name }))
}

export async function resetPassword(id: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 10)
  await prisma.user.update({
    where: { id },
    data: { passwordHash },
  })
}

export async function listRoles() {
  return prisma.role.findMany({
    include: { _count: { select: { users: true } } },
    orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
  })
}

export async function createRole(data: { code: string; name: string; permissions: string[] }) {
  const existing = await prisma.role.findUnique({ where: { code: data.code } })
  if (existing) throw new Error('角色编码已存在')
  return prisma.role.create({ data })
}

export async function updateRole(code: string, data: { name?: string; permissions?: string[] }) {
  return prisma.role.update({ where: { code }, data })
}

export async function deleteRole(code: string) {
  const role = await prisma.role.findUnique({
    where: { code },
    include: { _count: { select: { users: true } } },
  })
  if (!role) throw new Error('角色不存在')
  if (role.isSystem) throw new Error('系统预置角色不能删除')
  if (role._count.users > 0) throw new Error('该角色仍有用户，不能删除')
  await prisma.role.delete({ where: { code } })
}

export async function listAiAnalysisLogs(params: {
  page: number
  pageSize: number
  status?: string
  username?: string
}) {
  const where: any = {}
  if (params.status) where.status = params.status
  if (params.username) {
    where.user = { username: { contains: params.username, mode: 'insensitive' } }
  }

  const [items, total] = await Promise.all([
    prisma.handAiAnalysis.findMany({
      where,
      select: {
        id: true,
        status: true,
        provider: true,
        model: true,
        promptVersion: true,
        error: true,
        rawResponse: true,
        durationMs: true,
        inputTokens: true,
        outputTokens: true,
        attempts: true,
        createdAt: true,
        updatedAt: true,
        completedAt: true,
        user: { select: { id: true, username: true, nickname: true } },
        handRecord: { select: { id: true, hand: true, position: true, flop: true, turn: true, river: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.handAiAnalysis.count({ where }),
  ])

  return { items, total }
}

export async function listAdminUsers(page: number, pageSize: number) {
  const [items, total] = await Promise.all([
    prisma.adminUser.findMany({
      select: {
        id: true,
        username: true,
        nickname: true,
        roleCode: true,
        role: { select: { name: true } },
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.adminUser.count(),
  ])
  return {
    items: items.map(({ role, ...admin }) => ({ ...admin, roleName: role.name })),
    total,
  }
}

export async function listAdminRoleOptions() {
  return prisma.adminRole.findMany({
    select: { code: true, name: true },
    orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
  })
}

export async function createAdminUser(data: { username: string; nickname: string; password: string; roleCode: string }) {
  const existing = await prisma.adminUser.findUnique({ where: { username: data.username } })
  if (existing) throw new Error('用户名已存在')
  const role = await prisma.adminRole.findUnique({ where: { code: data.roleCode } })
  if (!role) throw new Error('后台角色不存在')

  const passwordHash = await bcrypt.hash(data.password, 10)
  return prisma.adminUser.create({
    data: {
      username: data.username,
      nickname: data.nickname,
      passwordHash,
      roleCode: data.roleCode,
    },
    select: {
      id: true,
      username: true,
      nickname: true,
      roleCode: true,
      role: { select: { name: true } },
      status: true,
      createdAt: true,
    },
  }).then(({ role: adminRole, ...admin }) => ({ ...admin, roleName: adminRole.name }))
}

export async function updateAdminUser(id: string, data: { nickname?: string; status?: string; roleCode?: string }) {
  if (data.roleCode) {
    const role = await prisma.adminRole.findUnique({ where: { code: data.roleCode } })
    if (!role) throw new Error('后台角色不存在')
  }
  return prisma.adminUser.update({
    where: { id },
    data,
    select: {
      id: true,
      username: true,
      nickname: true,
      roleCode: true,
      role: { select: { name: true } },
      status: true,
      createdAt: true,
    },
  }).then(({ role, ...admin }) => ({ ...admin, roleName: role.name }))
}

export async function resetAdminPassword(id: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 10)
  await prisma.adminUser.update({
    where: { id },
    data: { passwordHash },
  })
}

export async function listAdminRoles() {
  return prisma.adminRole.findMany({
    include: { _count: { select: { users: true } } },
    orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
  })
}

export async function createAdminRole(data: { code: string; name: string; permissions: string[] }) {
  const existing = await prisma.adminRole.findUnique({ where: { code: data.code } })
  if (existing) throw new Error('后台角色编码已存在')
  return prisma.adminRole.create({ data })
}

export async function updateAdminRole(code: string, data: { name?: string; permissions?: string[] }) {
  const role = await prisma.adminRole.findUnique({ where: { code } })
  if (!role) throw new Error('后台角色不存在')
  return prisma.adminRole.update({ where: { code }, data })
}

export async function deleteAdminRole(code: string) {
  const role = await prisma.adminRole.findUnique({
    where: { code },
    include: { _count: { select: { users: true } } },
  })
  if (!role) throw new Error('后台角色不存在')
  if (role.isSystem) throw new Error('系统预置后台角色不能删除')
  if (role._count.users > 0) throw new Error('该后台角色仍有账号，不能删除')
  await prisma.adminRole.delete({ where: { code } })
}
