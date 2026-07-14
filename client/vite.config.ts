import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const apiOrigin = process.env.VITE_API_ORIGIN || 'http://49.235.191.165'

export default defineConfig({
  plugins: [vue()],
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
      },
    },
  },
  server: {
    port: 3401,
    proxy: {
      '/api': {
        target: apiOrigin,
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
