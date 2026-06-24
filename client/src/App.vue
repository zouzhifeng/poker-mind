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
    bodyColor: '#111118',
    cardColor: '#1C1C28',
    modalColor: '#1C1C28',
    popoverColor: '#1C1C28',
    borderColor: '#33334D',
    textColor1: '#EDEDF2',
    textColor2: '#B8B8C4',
    textColor3: '#8B8B9B',
    primaryColor: '#6BA5F7',
    primaryColorHover: '#4B8EEE',
    errorColor: '#F87171',
    successColor: '#34D399',
    warningColor: '#FBBF24',
  },
}
</script>
