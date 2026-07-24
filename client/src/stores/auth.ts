import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '../api/auth'
import type { UserInfo } from '../api/auth'
import { DEFAULT_PERMISSION_PATHS } from '../constants/permissions'
import type { PagePermission } from '../constants/permissions'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'))
  const user = ref<UserInfo | null>(null)

  const storedUser = localStorage.getItem('user')
  if (storedUser) {
    try { user.value = JSON.parse(storedUser) } catch {}
  }

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const initialized = ref(false)
  const defaultAccessPath = computed(() => DEFAULT_PERMISSION_PATHS
    .find((item) => user.value?.permissions?.includes(item.permission))?.path || '/forbidden')

  function hasPermission(permission: PagePermission) {
    return Boolean(user.value?.permissions?.includes(permission))
  }

  async function login(username: string, password: string) {
    const result = await authApi.login(username, password)
    token.value = result.token
    user.value = result.user
    localStorage.setItem('token', result.token)
    localStorage.setItem('user', JSON.stringify(result.user))
    initialized.value = true
  }

  async function fetchMe() {
    try {
      const result = await authApi.getMe()
      user.value = result
      localStorage.setItem('user', JSON.stringify(result))
    } catch {
      logout()
    }
  }

  async function ensureUser() {
    if (initialized.value || !token.value) return
    await fetchMe()
    initialized.value = true
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    initialized.value = false
  }

  return {
    token,
    user,
    isAuthenticated,
    isAdmin,
    initialized,
    defaultAccessPath,
    hasPermission,
    login,
    fetchMe,
    ensureUser,
    logout,
  }
})
