import apiClient from './client'

export interface LoginResponse {
  token: string
  user: UserInfo
}

export interface UserInfo {
  id: string
  username: string
  nickname: string
  role: string
  roleName: string
  permissions: string[]
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const { data } = await apiClient.post('/auth/login', { username, password })
  return data
}

export async function getMe(): Promise<UserInfo> {
  const { data } = await apiClient.get('/auth/me')
  return data
}
