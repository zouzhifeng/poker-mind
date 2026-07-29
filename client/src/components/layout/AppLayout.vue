<template>
  <div class="app-shell flex h-screen">
    <NavSidebar class="hidden md:flex" />
    <div class="app-main flex-1 flex flex-col overflow-hidden">
      <header class="mobile-header flex md:hidden">
        <button class="mobile-menu-button" type="button" aria-label="打开导航" @click="mobileNavOpen = true">
          <Menu :size="19" />
        </button>
        <div class="mobile-brand"><span>♠</span> PokerMind</div>
        <div class="mobile-header-spacer" />
      </header>
      <div class="app-content flex-1 overflow-y-auto">
        <slot />
      </div>
    </div>

    <Transition name="drawer">
      <div v-if="mobileNavOpen" class="mobile-drawer md:hidden">
        <button class="mobile-backdrop" aria-label="关闭导航" @click="mobileNavOpen = false" />
        <div class="mobile-drawer-panel">
          <button class="mobile-close-button" aria-label="关闭导航" @click="mobileNavOpen = false">
            <X :size="17" />
          </button>
          <NavSidebar class="flex h-full" />
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Menu, X } from 'lucide-vue-next'
import NavSidebar from './NavSidebar.vue'

const route = useRoute()
const mobileNavOpen = ref(false)
watch(() => route.fullPath, () => { mobileNavOpen.value = false })
</script>

<style scoped>
.mobile-header {
  height: 52px;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, .07);
  padding: 0 12px;
  background: rgba(13, 14, 17, .88);
  backdrop-filter: blur(16px);
}

.mobile-menu-button,
.mobile-close-button {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, .08);
  border-radius: 7px;
  background: rgba(255, 255, 255, .035);
  color: var(--color-text-secondary);
}

.mobile-brand {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--color-text-primary);
  font-size: 13px;
  font-weight: 650;
}

.mobile-brand span { color: #989eff; font-family: Georgia, serif; }
.mobile-header-spacer { width: 32px; }
.mobile-drawer { position: fixed; inset: 0; z-index: 80; }
.mobile-backdrop { position: absolute; inset: 0; width: 100%; background: rgba(0, 0, 0, .58); }
.mobile-drawer-panel { position: absolute; inset: 0 auto 0 0; width: 248px; box-shadow: var(--shadow-overlay); }
.mobile-drawer-panel :deep(.nav-sidebar) { width: 248px; }
.mobile-close-button { position: absolute; z-index: 2; top: 16px; right: 12px; }

.drawer-enter-active,
.drawer-leave-active { transition: opacity 220ms ease; }
.drawer-enter-active .mobile-drawer-panel,
.drawer-leave-active .mobile-drawer-panel { transition: transform 260ms var(--ease-drawer); }
.drawer-enter-from,
.drawer-leave-to { opacity: 0; }
.drawer-enter-from .mobile-drawer-panel,
.drawer-leave-to .mobile-drawer-panel { transform: translateX(-100%); }
</style>
