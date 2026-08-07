import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAdminAuthStore = defineStore('adminAuth', () => {
  const token = ref<string | null>(localStorage.getItem('admin_token'))
  const user = ref<any>(null)

  const storedUser = localStorage.getItem('admin_user')
  if (storedUser) {
    try { user.value = JSON.parse(storedUser) } catch {}
  }

  const isAuthenticated = computed(() => !!token.value)
  const permissions = computed<string[]>(() => user.value?.permissions || [])

  function hasPermission(code: string) {
    return permissions.value.includes(code)
  }

  function hasAnyPermission(codes: string[]) {
    return codes.some((code) => hasPermission(code))
  }

  function setSession(newToken: string, newUser: any) {
    token.value = newToken
    user.value = { ...newUser, role: 'admin' }
    localStorage.setItem('admin_token', newToken)
    localStorage.setItem('admin_user', JSON.stringify(user.value))
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_user')
  }

  return {
    token,
    user,
    isAuthenticated,
    permissions,
    hasPermission,
    hasAnyPermission,
    setSession,
    logout,
  }
})
