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
    bodyColor: '#0B0E18',
    cardColor: '#151A2A',
    modalColor: '#151A2A',
    popoverColor: '#171D30',
    borderColor: '#303A54',
    textColor1: '#F4F7FF',
    textColor2: '#C0C8DA',
    textColor3: '#7F8AA3',
    primaryColor: '#72A7FF',
    primaryColorHover: '#94BCFF',
    primaryColorPressed: '#568CE8',
    primaryColorSuppl: '#72A7FF',
    errorColor: '#F87171',
    successColor: '#3DD6A5',
    warningColor: '#F7C85B',
    borderRadius: '10px',
    boxShadow1: '0 12px 32px rgba(0, 0, 0, .28)',
    boxShadow2: '0 18px 48px rgba(0, 0, 0, .38)',
  },
  Card: {
    borderColor: '#303A54',
    borderRadius: '14px',
  },
  Button: {
    borderRadiusMedium: '9px',
    borderRadiusSmall: '8px',
  },
  Input: {
    color: '#101522',
    colorFocus: '#12192A',
    border: '1px solid #303A54',
    borderFocus: '1px solid #72A7FF',
  },
}
</script>
