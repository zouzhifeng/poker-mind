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

export interface AdminRole {
  code: string
  name: string
  permissions: string[]
  isSystem: boolean
  createdAt: string
  updatedAt: string
  _count?: { users: number }
}

export interface PagePermission {
  code: string
  name: string
}

export interface UserListResponse {
  items: AdminUser[]
  total: number
}

export async function login(username: string, password: string) {
  const { data } = await apiClient.post('/auth/login', { username, password })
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

export async function fetchRoles(): Promise<{ roles: AdminRole[]; pages: PagePermission[] }> {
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
