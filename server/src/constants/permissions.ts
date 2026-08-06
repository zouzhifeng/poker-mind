/** 前台页面权限 */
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

/** 前台功能权限（功能级控制，如 AI 分析按钮） */
export const FEATURE_PERMISSIONS = [
  { code: 'feature:ai-analysis', name: 'AI 牌谱分析' },
] as const

export type FeaturePermission = (typeof FEATURE_PERMISSIONS)[number]['code']

/** 后台管理菜单权限 */
export const ADMIN_MENU_PERMISSIONS = [
  { code: 'admin:menu:dashboard', name: '仪表盘' },
  { code: 'admin:menu:user', name: '用户管理' },
  { code: 'admin:menu:role', name: '角色管理' },
  { code: 'admin:menu:ai-logs', name: 'AI 分析日志' },
] as const

export type AdminMenuPermission = (typeof ADMIN_MENU_PERMISSIONS)[number]['code']

/** 后台管理操作权限（按钮级控制） */
export const ADMIN_ACTION_PERMISSIONS = [
  { code: 'admin:user:create', name: '创建用户' },
  { code: 'admin:user:update', name: '编辑/禁用用户' },
  { code: 'admin:user:reset-pwd', name: '重置密码' },
  { code: 'admin:role:create', name: '创建角色' },
  { code: 'admin:role:update', name: '配置角色权限' },
  { code: 'admin:role:delete', name: '删除角色' },
  { code: 'admin:ai-logs:view', name: '查看 AI 日志' },
] as const

export type AdminActionPermission = (typeof ADMIN_ACTION_PERMISSIONS)[number]['code']

export type PermissionCode = PagePermission | FeaturePermission | AdminMenuPermission | AdminActionPermission

/** 全量权限点（供角色管理界面分组展示） */
export const ALL_PERMISSIONS = [
  { group: '前台页面', items: PAGE_PERMISSIONS },
  { group: '前台功能', items: FEATURE_PERMISSIONS },
  { group: '后台菜单', items: ADMIN_MENU_PERMISSIONS },
  { group: '后台操作', items: ADMIN_ACTION_PERMISSIONS },
] as const

export const ALL_PERMISSION_CODES = [
  ...PAGE_PERMISSION_CODES,
  ...FEATURE_PERMISSIONS.map((item) => item.code),
  ...ADMIN_MENU_PERMISSIONS.map((item) => item.code),
  ...ADMIN_ACTION_PERMISSIONS.map((item) => item.code),
] as [PermissionCode, ...PermissionCode[]]
