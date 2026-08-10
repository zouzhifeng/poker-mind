import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

const PRESET_TAGS = [
  { name: '紧凶 (TAG)', category: '整体风格', color: '#3B82F6' },
  { name: '松凶 (LAG)', category: '整体风格', color: '#EF4444' },
  { name: '跟注站', category: '整体风格', color: '#F59E0B' },
  { name: '岩石', category: '整体风格', color: '#6B7280' },
  { name: '疯狂型', category: '整体风格', color: '#8B5CF6' },
  { name: '常规', category: '整体风格', color: '#10B981' },
  { name: '频繁4-bet诈唬', category: '翻前', color: '#EC4899' },
  { name: '面对3-bet弃牌率极高', category: '翻前', color: '#EC4899' },
  { name: '小对子总是平跟入池', category: '翻前', color: '#EC4899' },
  { name: '持续下注频率70%+', category: '翻后', color: '#14B8A6' },
  { name: '转牌控池', category: '翻后', color: '#14B8A6' },
  { name: '河牌大注必是坚果', category: '翻后', color: '#14B8A6' },
  { name: '输大底后容易上头', category: '特殊行为', color: '#F97316' },
  { name: '对女性玩家过度攻击', category: '特殊行为', color: '#F97316' },
  { name: '定时频繁看手牌', category: '特殊行为', color: '#F97316' },
]

async function main() {
  console.log('Seeding roles...')
  const roles = [
    { code: 'vip', name: 'VIP', permissions: ['players', 'hand-records', 'battle', 'share', 'settings', 'feature:ai-analysis'], isSystem: true },
    { code: 'user', name: '普通用户', permissions: ['hand-records', 'settings'], isSystem: true },
  ]
  for (const role of roles) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: {
        name: role.name,
        permissions: role.permissions,
        isSystem: role.isSystem,
      },
      create: role,
    })
  }

  console.log('Seeding preset tags...')
  for (const tag of PRESET_TAGS) {
    await prisma.tag.upsert({
      where: { id: `preset-${tag.name}` },
      update: {},
      create: {
        id: `preset-${tag.name}`,
        userId: null,
        name: tag.name,
        category: tag.category,
        isPreset: true,
        color: tag.color,
      },
    })
  }

  const adminPassword = process.env.ADMIN_INIT_PASSWORD || 'admin123'
  const passwordHash = await bcrypt.hash(adminPassword, 10)

  console.log('Seeding admin role and user (后台角色与管理员)...')
  const adminPermissions = [
    'admin:menu:dashboard', 'admin:menu:user', 'admin:menu:role',
    'admin:menu:admin-user', 'admin:menu:admin-role', 'admin:menu:ai-logs',
    'admin:user:create', 'admin:user:update', 'admin:user:reset-pwd',
    'admin:admin-user:create', 'admin:admin-user:update', 'admin:admin-user:reset-pwd',
    'admin:admin-role:create', 'admin:admin-role:update', 'admin:admin-role:delete',
    'admin:role:create', 'admin:role:update', 'admin:role:delete',
    'admin:ai-logs:view',
  ]
  await prisma.adminRole.upsert({
    where: { code: 'super-admin' },
    update: { name: '超级管理员', permissions: adminPermissions, isSystem: true },
    create: { code: 'super-admin', name: '超级管理员', permissions: adminPermissions, isSystem: true },
  })

  await prisma.adminUser.upsert({
    where: { username: 'admin' },
    update: { nickname: '管理员', roleCode: 'super-admin', status: 'active' },
    create: {
      username: 'admin',
      nickname: '管理员',
      passwordHash,
      roleCode: 'super-admin',
      status: 'active',
    },
  })

  console.log('Seed complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
