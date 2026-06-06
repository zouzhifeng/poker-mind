import apiClient from './client'

export interface LoginResponse {
  token: string
  user: { id: string; username: string; nickname: string; role: string }
}

export interface UserInfo {
  id: string
  username: string
  nickname: string
  role: string
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const { data } = await apiClient.post('/auth/login', { username, password })
  return data
}

export async function getMe(): Promise<UserInfo> {
  const { data } = await apiClient.get('/auth/me')
  return data
}
