<template>
  <n-config-provider :theme="darkTheme" :theme-overrides="themeOverrides">
    <n-message-provider>
      <AppLayout v-if="authStore.isAuthenticated">
        <router-view />
      </AppLayout>
      <router-view v-else />
    </n-message-provider>
  </n-config-provider>
</template>

<script setup lang="ts">
import { NConfigProvider, NMessageProvider, darkTheme } from 'naive-ui'
import { useAuthStore } from './stores/auth'
import AppLayout from './components/layout/AppLayout.vue'

const authStore = useAuthStore()

const themeOverrides = {
  common: {
    bodyColor: '#1E1E2E',
    cardColor: '#2A2A3E',
    modalColor: '#2A2A3E',
    popoverColor: '#2A2A3E',
    borderColor: '#3F3F55',
    textColor1: '#E4E4E7',
    textColor2: '#A1A1AA',
    textColor3: '#71717A',
    primaryColor: '#3B82F6',
    primaryColorHover: '#2563EB',
    errorColor: '#EF4444',
    successColor: '#10B981',
    warningColor: '#F59E0B',
  },
}
</script>
