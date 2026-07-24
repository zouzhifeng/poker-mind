import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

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
      name: 'PlayerList',
      component: () => import('../views/PlayerListView.vue'),
      meta: { permission: 'players' },
    },
    {
      path: '/players/new',
      name: 'PlayerCreate',
      component: () => import('../views/PlayerCreateView.vue'),
      meta: { permission: 'players' },
    },
    {
      path: '/players/:id',
      name: 'PlayerDetail',
      component: () => import('../views/PlayerDetailView.vue'),
      meta: { permission: 'players' },
    },
    {
      path: '/players/:id/edit',
      name: 'PlayerEdit',
      component: () => import('../views/PlayerEditView.vue'),
      meta: { permission: 'players' },
    },
    {
      path: '/share',
      name: 'ShareExplore',
      component: () => import('../views/ShareExploreView.vue'),
      meta: { permission: 'share' },
    },
    {
      path: '/battle',
      name: 'Battle',
      component: () => import('../views/BattleView.vue'),
      meta: { permission: 'battle' },
    },
    {
      path: '/hand-records',
      name: 'HandRecordList',
      component: () => import('../views/HandRecordListView.vue'),
      meta: { permission: 'hand-records' },
    },
    {
      path: '/hand-records/new',
      name: 'HandRecordCreate',
      component: () => import('../views/HandRecordCreateView.vue'),
      meta: { permission: 'hand-records' },
    },
    {
      path: '/hand-records/:id/edit',
      name: 'HandRecordEdit',
      component: () => import('../views/HandRecordEditView.vue'),
      meta: { permission: 'hand-records' },
    },
    {
      path: '/hand-records/:id',
      name: 'HandRecordDetail',
      component: () => import('../views/HandRecordDetailView.vue'),
      meta: { permission: 'hand-records' },
    },
    {
      path: '/settings',
      name: 'Settings',
      component: () => import('../views/SettingsView.vue'),
      meta: { permission: 'settings' },
    },
    {
      path: '/forbidden',
      name: 'Forbidden',
      component: () => import('../views/AccessDeniedView.vue'),
    },
  ],
})

router.beforeEach(async (to, _from) => {
  const authStore = useAuthStore()
  if (to.meta.guest) return true
  if (!authStore.isAuthenticated) return '/login'
  await authStore.ensureUser()
  if (!authStore.isAuthenticated) return '/login'
  const permission = to.meta.permission as Parameters<typeof authStore.hasPermission>[0] | undefined
  if (permission && !authStore.hasPermission(permission)) return authStore.defaultAccessPath
  return true
})

export default router
