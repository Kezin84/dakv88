<script setup lang="ts">
import { onMounted } from 'vue'
import AOS from 'aos'
import { initSiteContactSubscription } from '@/services/siteConfig'

onMounted(() => {
  initSiteContactSubscription()
  AOS.init({
    duration: 750,
    easing: 'ease-out-cubic',
    once: true,
    offset: 40,
  })
})
</script>

<template>
  <RouterView />
</template>
