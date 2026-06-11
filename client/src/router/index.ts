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
    },
    {
      path: '/players/new',
      name: 'PlayerCreate',
      component: () => import('../views/PlayerCreateView.vue'),
    },
    {
      path: '/players/:id',
      name: 'PlayerDetail',
      component: () => import('../views/PlayerDetailView.vue'),
    },
    {
      path: '/players/:id/edit',
      name: 'PlayerEdit',
      component: () => import('../views/PlayerEditView.vue'),
    },
    {
      path: '/share',
      name: 'ShareExplore',
      component: () => import('../views/ShareExploreView.vue'),
    },
    {
      path: '/battle',
      name: 'Battle',
      component: () => import('../views/BattleView.vue'),
    },
    {
      path: '/settings',
      name: 'Settings',
      component: () => import('../views/SettingsView.vue'),
    },
  ],
})

router.beforeEach((to, _from) => {
  const authStore = useAuthStore()
  if (to.meta.guest) return true
  if (!authStore.isAuthenticated) return '/login'
  return true
})

export default router
