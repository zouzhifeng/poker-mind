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
  const defaultAccessPath = computed(() => {
    const routes = [
      { path: '/', permission: 'admin:menu:dashboard' },
      { path: '/users', permission: 'admin:menu:user' },
      { path: '/roles', permission: 'admin:menu:role' },
      { path: '/admin-users', permission: 'admin:menu:admin-user' },
      { path: '/admin-roles', permission: 'admin:menu:admin-role' },
      { path: '/ai-analysis-logs', permission: 'admin:menu:ai-logs' },
    ]
    return routes.find((route) => permissions.value.includes(route.permission))?.path || '/login'
  })

  function hasPermission(code: string) {
    return permissions.value.includes(code)
  }

  function hasAnyPermission(codes: string[]) {
    return codes.some((code) => hasPermission(code))
  }

  function setSession(newToken: string, newUser: any) {
    token.value = newToken
    setUser(newUser)
    localStorage.setItem('admin_token', newToken)
  }

  function setUser(newUser: any) {
    user.value = { ...newUser, role: 'admin' }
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
    defaultAccessPath,
    hasPermission,
    hasAnyPermission,
    setSession,
    setUser,
    logout,
  }
})
