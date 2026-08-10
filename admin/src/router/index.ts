import { createRouter, createWebHistory } from 'vue-router'
import { useAdminAuthStore } from '../stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('../views/LoginView.vue'),
      meta: { guest: true },
    },
    {
      path: '/',
      component: () => import('../layouts/AdminLayout.vue'),
      children: [
        {
          path: '',
          name: 'Dashboard',
          component: () => import('../views/DashboardView.vue'),
          meta: { permission: 'admin:menu:dashboard' },
        },
        {
          path: 'users',
          name: 'UserList',
          component: () => import('../views/UserListView.vue'),
          meta: { permission: 'admin:menu:user' },
        },
        {
          path: 'users/new',
          name: 'UserCreate',
          component: () => import('../views/UserCreateView.vue'),
          meta: { permission: 'admin:user:create' },
        },
        {
          path: 'admin-users',
          name: 'AdminUserList',
          component: () => import('../views/AdminUserListView.vue'),
          meta: { permission: 'admin:menu:admin-user' },
        },
        {
          path: 'admin-users/new',
          name: 'AdminUserCreate',
          component: () => import('../views/AdminUserCreateView.vue'),
          meta: { permission: 'admin:admin-user:create' },
        },
        {
          path: 'admin-roles',
          name: 'AdminRoleList',
          component: () => import('../views/AdminRoleListView.vue'),
          meta: { permission: 'admin:menu:admin-role' },
        },
        {
          path: 'roles',
          name: 'RoleList',
          component: () => import('../views/RoleListView.vue'),
          meta: { permission: 'admin:menu:role' },
        },
        {
          path: 'ai-analysis-logs',
          name: 'AiAnalysisLogList',
          component: () => import('../views/AiAnalysisLogListView.vue'),
          meta: { permission: 'admin:menu:ai-logs' },
        },
      ],
    },
  ],
})

router.beforeEach((to) => {
  const authStore = useAdminAuthStore()
  if (to.meta.guest) return true
  if (!authStore.isAuthenticated) return '/login'
  const permission = to.meta.permission as string | undefined
  if (permission && !authStore.hasPermission(permission)) return authStore.defaultAccessPath
  return true
})

export default router
