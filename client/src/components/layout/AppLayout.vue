<template>
  <div class="app-shell flex h-screen">
    <NavSidebar class="hidden md:flex" />
    <div class="app-main flex-1 flex flex-col overflow-hidden">
      <div class="app-content flex-1 overflow-y-auto">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import NavSidebar from './NavSidebar.vue'
</script>
