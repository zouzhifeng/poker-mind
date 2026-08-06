import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/',
      name: 'Dashboard',
      component: () => import('../views/DashboardView.vue'),
    },
    {
      path: '/users',
      name: 'UserList',
      component: () => import('../views/UserListView.vue'),
    },
    {
      path: '/users/new',
      name: 'UserCreate',
      component: () => import('../views/UserCreateView.vue'),
    },
    {
      path: '/roles',
      name: 'RoleList',
      component: () => import('../views/RoleListView.vue'),
    },
    {
      path: '/ai-analysis-logs',
      name: 'AiAnalysisLogList',
      component: () => import('../views/AiAnalysisLogListView.vue'),
    },
  ],
})

router.beforeEach((to) => {
  const token = localStorage.getItem('admin_token')
  if (to.path === '/login') return true
  if (!token) return '/login'
  return true
})

export default router
