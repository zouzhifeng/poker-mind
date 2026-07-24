export const PAGE_PERMISSIONS = [
  { code: 'players', name: '对手库' },
  { code: 'hand-records', name: '牌谱' },
  { code: 'battle', name: '实时对战' },
  { code: 'share', name: '共享发现' },
  { code: 'settings', name: '设置' },
] as const

export type PagePermission = (typeof PAGE_PERMISSIONS)[number]['code']

export const PAGE_PERMISSION_CODES = PAGE_PERMISSIONS.map((item) => item.code) as [
  PagePermission,
  ...PagePermission[],
]
