<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSiteContact } from '@/services/siteConfig'

const route = useRoute()
const router = useRouter()
const { siteContact } = useSiteContact()
const mobileMenuOpen = ref(false)

const navItems = [
  { label: 'Trang chủ', to: '/', match: (p: string) => p === '/' },
  { label: 'Ngành hàng', to: '/nganh-hang', match: (p: string) => p === '/nganh-hang' },
  { label: 'Phí dịch vụ', to: '/phi-dich-vu', match: (p: string) => p === '/phi-dich-vu' },
  { label: 'Bảng tin', to: '/bang-tin', match: (p: string) => p === '/bang-tin' || p.startsWith('/bang-tin/') },
  { label: 'Blog', to: '/blog', match: (p: string) => p === '/blog' || p.startsWith('/blog/') },
  { label: 'Bảo hành', to: '/bao-hanh', match: (p: string) => p === '/bao-hanh' },
  { label: 'Liên hệ', to: '/lien-he', match: (p: string) => p === '/lien-he' },
]

const scrollToContact = async () => {
  mobileMenuOpen.value = false
  if (route.path === '/' || route.path === '/lien-he') {
    const el = document.getElementById('lien-he')
    if (el) {
      const headerOffset = 100
      const offsetPosition = el.getBoundingClientRect().top + window.pageYOffset - headerOffset
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' })
      return
    }
  }
  await router.push('/lien-he')
}
</script>

<template>
  <header class="site-header">
    <div class="header-content">
      <RouterLink
        to="/"
        class="logo-group"
        :title="`${siteContact.brandName} - ${siteContact.fullName}`"
        @click="mobileMenuOpen = false"
      >
        <img :src="siteContact.logoPrimary" :alt="`${siteContact.brandName} Logo`" class="logo-dakv" />
        <img :src="siteContact.logoSecondary" alt="KiotViet Logo" class="logo-kiotviet" />
      </RouterLink>

      <nav class="header-nav desktop-nav" aria-label="Điều hướng chính">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ active: item.match(route.path) }"
        >
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="header-actions">
        <a href="/lien-he" class="btn-consult hidden-mobile" @click.prevent="scrollToContact">
          Tư vấn ngay
        </a>
        <a
          :href="siteContact.trialLink"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-trial"
        >
          <i class="fas fa-gift"></i> Dùng thử miễn phí
        </a>
        <button
          type="button"
          class="mobile-menu-btn"
          :aria-expanded="mobileMenuOpen"
          aria-label="Mở menu điều hướng"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <i :class="mobileMenuOpen ? 'fas fa-times' : 'fas fa-bars'"></i>
        </button>
      </div>
    </div>

    <!-- Mobile Nav Drawer -->
    <nav v-show="mobileMenuOpen" class="mobile-nav" aria-label="Điều hướng di động">
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="mobile-nav-link"
        :class="{ active: item.match(route.path) }"
        @click="mobileMenuOpen = false"
      >
        {{ item.label }}
      </RouterLink>
      <div class="mobile-nav-ctas">
        <a href="/lien-he" class="mobile-nav-consult" @click.prevent="scrollToContact">
          <i class="fas fa-comments"></i> Tư vấn ngay
        </a>
        <a :href="`tel:${siteContact.phoneRaw}`" class="mobile-nav-phone">
          <i class="fas fa-phone-alt"></i> {{ siteContact.phoneDisplay }}
        </a>
      </div>
    </nav>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  background-color: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(15, 23, 42, 0.07);
  box-shadow: 0 2px 12px rgba(15, 23, 42, 0.04);
  z-index: 100;
}

.header-content {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 1.5rem;
  padding: 0 2rem;
  height: 68px;
  width: 100%;
}

.logo-group {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  justify-self: start;
}

.logo-dakv,
.logo-kiotviet {
  height: 42px;
  object-fit: contain;
}

.header-nav {
  display: flex;
  align-items: center;
  justify-self: center;
  gap: 0.2rem;
  height: 100%;
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 100%;
  padding: 0 12px;
  font-weight: 600;
  font-size: 0.92rem;
  letter-spacing: -0.01em;
  color: #334155;
  transition: color 0.2s ease;
  white-space: nowrap;
}

.nav-link::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 0;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: var(--kv-blue);
  opacity: 0;
  transform: scaleX(0);
  transform-origin: center;
  transition: transform 0.2s ease, opacity 0.2s ease;
  pointer-events: none;
}

.nav-link:hover {
  color: var(--kv-blue);
}

.nav-link:hover::after {
  transform: scaleX(0.5);
  opacity: 0.45;
}

.nav-link.active {
  color: var(--kv-blue);
  font-weight: 700;
}

.nav-link.active::after {
  transform: scaleX(1);
  opacity: 1;
}

.header-actions {
  display: flex;
  align-items: center;
  justify-self: end;
  gap: 0.65rem;
  flex-shrink: 0;
}

.btn-consult {
  border: 1.5px solid var(--kv-blue);
  color: var(--kv-blue);
  background: #ffffff;
  padding: 8px 16px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.87rem;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-consult:hover {
  background: #eff6ff;
  transform: translateY(-1px);
}

.btn-trial {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background-color: var(--kv-green);
  color: white;
  padding: 9px 18px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.87rem;
  transition: all 0.22s ease;
  white-space: nowrap;
  box-shadow: 0 3px 10px rgba(0, 166, 90, 0.24);
}

.btn-trial:hover {
  background-color: var(--kv-green-hover);
  transform: translateY(-1px);
  box-shadow: 0 6px 14px rgba(0, 166, 90, 0.34);
}

.mobile-menu-btn {
  display: none;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #0f172a;
  font-size: 1.05rem;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.mobile-nav {
  display: none;
}

@media (max-width: 1280px) {
  .header-content {
    display: flex;
    justify-content: space-between;
    padding: 0 1.25rem;
  }
  .hidden-mobile {
    display: none;
  }
}

@media (max-width: 1000px) {
  .header-content {
    padding: 0 0.85rem;
    height: 60px;
    gap: 0.5rem;
  }
  .logo-dakv,
  .logo-kiotviet {
    height: 34px;
  }
  .logo-group {
    gap: 6px;
  }
  .desktop-nav {
    display: none;
  }
  .mobile-menu-btn {
    display: inline-flex;
  }
  .btn-trial {
    padding: 7px 12px;
    font-size: 0.8rem;
  }
  .mobile-nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 0.75rem 1rem 0.95rem;
    border-top: 1px solid #e2e8f0;
    background: #fff;
  }
  .mobile-nav-link {
    padding: 10px 12px;
    border-radius: 10px;
    font-weight: 700;
    color: #334155;
    font-size: 0.95rem;
  }
  .mobile-nav-link.active {
    background: #eff6ff;
    color: var(--kv-blue);
  }
  .mobile-nav-ctas {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 6px;
  }
  .mobile-nav-consult {
    padding: 10px 12px;
    border-radius: 10px;
    background: #eff6ff;
    color: var(--kv-blue);
    font-weight: 700;
    font-size: 0.88rem;
    text-align: center;
  }
  .mobile-nav-phone {
    padding: 10px 12px;
    border-radius: 10px;
    background: #ecfdf5;
    color: #047857;
    font-weight: 700;
    font-size: 0.88rem;
    text-align: center;
  }
}
</style>
