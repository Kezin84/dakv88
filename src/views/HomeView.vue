<script setup lang="ts">
import { watchEffect, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import AOS from 'aos'
import SiteHeader from '@/components/SiteHeader.vue'
import MainSections from '@/components/MainSections.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import { buildHomeJsonLd } from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const route = useRoute()
const { siteContact } = useSiteContact()

watchEffect(() => {
  const c = siteContact.value
  const origin = resolveSiteOrigin(
    c,
    typeof window !== 'undefined' ? window.location.origin : 'https://dakv88.workers.dev',
  )
  applyPageSeo({
    title: c.seoHomeTitle,
    description: c.seoHomeDescription,
    keywords: c.seoHomeKeywords,
    canonical: `${origin}/`,
    ogType: 'website',
    ogImage: c.shareImage,
    jsonLd: buildHomeJsonLd(c, origin),
  })
})

onMounted(async () => {
  await nextTick()
  AOS.refresh()
  if (route.hash === '#lien-he') {
    setTimeout(() => {
      const el = document.getElementById('lien-he')
      if (el) {
        const y = el.getBoundingClientRect().top + window.pageYOffset - 100
        window.scrollTo({ top: y, behavior: 'smooth' })
      }
    }, 150)
  }
})
</script>

<template>
  <SiteHeader />
  <main>
    <MainSections />
  </main>
  <SiteFooter />
  <FloatingActions />
</template>
