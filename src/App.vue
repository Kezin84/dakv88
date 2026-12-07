<script setup lang="ts">
import { onMounted } from 'vue'
import AOS from 'aos'
import { initSiteContactSubscription } from '@/services/siteConfig'
import { fetchBlogCategories, fetchBlogPosts } from '@/services/blogApi'
import { fetchFeedPosts } from '@/services/feedApi'

onMounted(() => {
  initSiteContactSubscription()
  AOS.init({
    duration: 750,
    easing: 'ease-out-cubic',
    once: true,
    offset: 40,
  })

  // Silently warm blog & feed caches in the background so switching tabs is instant
  const warmCaches = () => {
    void fetchBlogCategories().catch(() => {})
    void fetchBlogPosts().catch(() => {})
    void fetchFeedPosts().catch(() => {})
  }
  const win = window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(warmCaches, { timeout: 1000 })
  } else {
    window.setTimeout(warmCaches, 350)
  }
})
</script>

<template>
  <RouterView />
</template>
