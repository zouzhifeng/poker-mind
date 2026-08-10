import apiClient from './client'

export interface AdminUser {
  id: string
  username: string
  nickname: string
  role: string
  roleName: string
  status: string
  createdAt: string
}

export interface BackendAdmin {
  id: string
  username: string
  nickname: string
  roleCode: string
  roleName: string
  status: string
  createdAt: string
}

export interface BackendAdminListResponse {
  items: BackendAdmin[]
  total: number
}

export interface AdminRole {
  code: string
  name: string
  permissions: string[]
  isSystem: boolean
  createdAt: string
  updatedAt: string
  _count?: { users: number }
}

export interface PermissionItem {
  code: string
  name: string
}

export interface PermissionGroup {
  group: string
  items: readonly PermissionItem[]
}

export interface RoleListResponse {
  roles: AdminRole[]
  permissionGroups: PermissionGroup[]
}

export interface BackendRole {
  code: string
  name: string
  permissions: string[]
  isSystem: boolean
  createdAt: string
  updatedAt: string
  _count?: { users: number }
}

export interface BackendRoleListResponse {
  roles: BackendRole[]
  permissionGroups: PermissionGroup[]
}

export interface BackendRoleOption {
  code: string
  name: string
}

export interface UserListResponse {
  items: AdminUser[]
  total: number
}

export async function login(username: string, password: string) {
  const { data } = await apiClient.post('/admin-auth/login', { username, password })
  return data
}

export async function fetchAdminMe() {
  const { data } = await apiClient.get('/admin-auth/me')
  return data
}

export async function fetchUsers(page = 1, pageSize = 20): Promise<UserListResponse> {
  const { data } = await apiClient.get('/admin/users', { params: { page, pageSize } })
  return data
}

export async function createUser(body: { username: string; nickname: string; password: string; role?: string }): Promise<AdminUser> {
  const { data } = await apiClient.post('/admin/users', body)
  return data
}

export async function updateUser(id: string, body: { nickname?: string; status?: string; role?: string }): Promise<AdminUser> {
  const { data } = await apiClient.put(`/admin/users/${id}`, body)
  return data
}

export async function resetPassword(id: string, password: string): Promise<void> {
  await apiClient.post(`/admin/users/${id}/reset-password`, { password })
}

export async function fetchRoles(): Promise<RoleListResponse> {
  const { data } = await apiClient.get('/admin/roles')
  return data
}

export async function createRole(body: { code: string; name: string; permissions: string[] }): Promise<AdminRole> {
  const { data } = await apiClient.post('/admin/roles', body)
  return data
}

export async function updateRole(code: string, body: { name?: string; permissions?: string[] }): Promise<AdminRole> {
  const { data } = await apiClient.put(`/admin/roles/${code}`, body)
  return data
}

export async function deleteRole(code: string): Promise<void> {
  await apiClient.delete(`/admin/roles/${code}`)
}

export interface AiAnalysisLog {
  id: string
  status: string
  provider: string
  model: string
  promptVersion: string
  error: string | null
  rawResponse: string | null
  durationMs: number | null
  inputTokens: number | null
  outputTokens: number | null
  attempts: number
  createdAt: string
  updatedAt: string
  completedAt: string | null
  user: { id: string; username: string; nickname: string }
  handRecord: { id: string; hand: string; position: string; flop: string | null; turn: string | null; river: string | null }
}

export interface AiAnalysisLogResponse {
  items: AiAnalysisLog[]
  total: number
}

export async function fetchAiAnalysisLogs(params: {
  page?: number
  pageSize?: number
  status?: string
  username?: string
} = {}): Promise<AiAnalysisLogResponse> {
  const { data } = await apiClient.get('/admin/ai-analysis-logs', { params })
  return data
}

export async function fetchBackendAdmins(page = 1, pageSize = 20): Promise<BackendAdminListResponse> {
  const { data } = await apiClient.get('/admin/admin-users', { params: { page, pageSize } })
  return data
}

export async function createBackendAdmin(body: {
  username: string
  nickname: string
  password: string
  roleCode: string
}): Promise<BackendAdmin> {
  const { data } = await apiClient.post('/admin/admin-users', body)
  return data
}

export async function updateBackendAdmin(id: string, body: {
  nickname?: string
  status?: string
  roleCode?: string
}): Promise<BackendAdmin> {
  const { data } = await apiClient.put(`/admin/admin-users/${id}`, body)
  return data
}

export async function resetBackendAdminPassword(id: string, password: string): Promise<void> {
  await apiClient.post(`/admin/admin-users/${id}/reset-password`, { password })
}

export async function fetchBackendRoleOptions(): Promise<{ roles: BackendRoleOption[] }> {
  const { data } = await apiClient.get('/admin/admin-user-role-options')
  return data
}

export async function fetchBackendRoles(): Promise<BackendRoleListResponse> {
  const { data } = await apiClient.get('/admin/admin-roles')
  return data
}

export async function createBackendRole(body: { code: string; name: string; permissions: string[] }): Promise<BackendRole> {
  const { data } = await apiClient.post('/admin/admin-roles', body)
  return data
}

export async function updateBackendRole(code: string, body: { name?: string; permissions?: string[] }): Promise<BackendRole> {
  const { data } = await apiClient.put(`/admin/admin-roles/${code}`, body)
  return data
}

export async function deleteBackendRole(code: string): Promise<void> {
  await apiClient.delete(`/admin/admin-roles/${code}`)
}
