/** 前台页面权限（前台角色可配置） */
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

/** 前台功能权限（功能级控制，如 AI 分析按钮；前台角色可配置） */
export const FEATURE_PERMISSIONS = [
  { code: 'feature:ai-analysis', name: 'AI 牌谱分析' },
] as const

export type FeaturePermission = (typeof FEATURE_PERMISSIONS)[number]['code']

export const USER_ROLE_PERMISSION_CODES = [
  ...PAGE_PERMISSION_CODES,
  ...FEATURE_PERMISSIONS.map((item) => item.code),
] as [PagePermission | FeaturePermission, ...(PagePermission | FeaturePermission)[]]

/** 后台管理员菜单权限 */
export const ADMIN_MENU_PERMISSIONS = [
  { code: 'admin:menu:dashboard', name: '仪表盘' },
  { code: 'admin:menu:user', name: '前台账号管理' },
  { code: 'admin:menu:role', name: '前台角色管理' },
  { code: 'admin:menu:admin-user', name: '后台账号管理' },
  { code: 'admin:menu:admin-role', name: '后台角色管理' },
  { code: 'admin:menu:ai-logs', name: 'AI 分析日志' },
] as const

export type AdminMenuPermission = (typeof ADMIN_MENU_PERMISSIONS)[number]['code']

/** 后台管理员操作权限（按钮级控制） */
export const ADMIN_ACTION_PERMISSIONS = [
  { code: 'admin:user:create', name: '创建前台账号' },
  { code: 'admin:user:update', name: '编辑/禁用前台账号' },
  { code: 'admin:user:reset-pwd', name: '重置前台账号密码' },
  { code: 'admin:admin-user:create', name: '创建后台账号' },
  { code: 'admin:admin-user:update', name: '编辑/禁用后台账号' },
  { code: 'admin:admin-user:reset-pwd', name: '重置后台账号密码' },
  { code: 'admin:admin-role:create', name: '创建后台角色' },
  { code: 'admin:admin-role:update', name: '配置后台角色权限' },
  { code: 'admin:admin-role:delete', name: '删除后台角色' },
  { code: 'admin:role:create', name: '创建前台角色' },
  { code: 'admin:role:update', name: '配置前台角色权限' },
  { code: 'admin:role:delete', name: '删除前台角色' },
  { code: 'admin:ai-logs:view', name: '查看 AI 日志' },
] as const

export type AdminActionPermission = (typeof ADMIN_ACTION_PERMISSIONS)[number]['code']

/** 前台角色可配置的权限点分组（页面 + 功能） */
export const USER_ROLE_PERMISSION_GROUPS = [
  { group: '前台页面', items: PAGE_PERMISSIONS },
  { group: '前台功能', items: FEATURE_PERMISSIONS },
] as const

/** 后台管理员可分配权限点分组（菜单 + 操作） */
export const ADMIN_PERMISSION_GROUPS = [
  { group: '后台菜单', items: ADMIN_MENU_PERMISSIONS },
  { group: '后台操作', items: ADMIN_ACTION_PERMISSIONS },
] as const

export const ADMIN_PERMISSION_CODES = [
  ...ADMIN_MENU_PERMISSIONS.map((item) => item.code),
  ...ADMIN_ACTION_PERMISSIONS.map((item) => item.code),
] as [AdminMenuPermission | AdminActionPermission, ...(AdminMenuPermission | AdminActionPermission)[]]
