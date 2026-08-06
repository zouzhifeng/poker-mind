export type PagePermission = 'players' | 'hand-records' | 'battle' | 'share' | 'settings'
export type FeaturePermission = 'feature:ai-analysis'
export type PermissionCode = PagePermission | FeaturePermission

export const DEFAULT_PERMISSION_PATHS: { permission: PagePermission; path: string }[] = [
  { permission: 'players', path: '/' },
  { permission: 'hand-records', path: '/hand-records' },
  { permission: 'battle', path: '/battle' },
  { permission: 'share', path: '/share' },
  { permission: 'settings', path: '/settings' },
]
