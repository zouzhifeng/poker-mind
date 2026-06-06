<template>
  <div class="flex h-screen">
    <NavSidebar class="hidden md:flex" />
    <div class="flex-1 flex flex-col overflow-hidden">
      <div class="flex-1 overflow-y-auto">
        <slot />
      </div>
      <NavTabbar class="md:hidden" />
    </div>
  </div>
</template>

<script setup lang="ts">
import NavSidebar from './NavSidebar.vue'
import NavTabbar from './NavTabbar.vue'
</script>
