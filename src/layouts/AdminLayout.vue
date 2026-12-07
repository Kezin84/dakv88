<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  logoutAdminFirebase,
  subscribeAdminAuthState,
  type AdminUserSession,
} from '@/config/adminAuth'
import { useSiteContact } from '@/services/siteConfig'
import { applyPageSeo } from '@/utils/headSeo'

const route = useRoute()
const router = useRouter()
const { siteContact } = useSiteContact()

const currentUser = ref<AdminUserSession | null>(null)
const sidebarOpen = ref(false)
let unsubAuth: (() => void) | null = null

async function handleLogout() {
  await logoutAdminFirebase()
  await router.replace('/login')
}

onMounted(() => {
  applyPageSeo({
    title: `Quản trị ${siteContact.value.brandName} | Blog & Liên hệ`,
    description: 'Trang quản trị bài viết chuẩn SEO và thông tin liên hệ.',
    robots: 'noindex, nofollow',
  })
  unsubAuth = subscribeAdminAuthState((session) => {
    currentUser.value = session
    if (!session) {
      router.replace('/login')
    }
  })
})

onUnmounted(() => {
  unsubAuth?.()
})
</script>

<template>
  <div class="admin-shell">
    <aside class="admin-sidebar" :class="{ open: sidebarOpen }">
      <div class="sidebar-head">
        <div class="brand-row">
          <img :src="siteContact.logoPrimary" :alt="siteContact.brandName" />
          <div>
            <strong>{{ siteContact.brandName }} CMS</strong>
            <span>SEO Blog &amp; Liên hệ</span>
          </div>
        </div>
        <button class="close-mobile" type="button" @click="sidebarOpen = false">&times;</button>
      </div>

      <nav class="sidebar-nav">
        <RouterLink
          to="/admin/bai-viet"
          class="side-link"
          :class="{ active: route.path.startsWith('/admin/bai-viet') }"
          @click="sidebarOpen = false"
        >
          <i class="fas fa-newspaper"></i>
          <span>Bài viết Blog &amp; SEO</span>
        </RouterLink>
        <RouterLink
          to="/admin/bang-tin"
          class="side-link"
          :class="{ active: route.path.startsWith('/admin/bang-tin') }"
          @click="sidebarOpen = false"
        >
          <i class="fas fa-images"></i>
          <span>Bảng tin &amp; Feedback</span>
        </RouterLink>
        <RouterLink
          to="/admin/lien-he"
          class="side-link"
          :class="{ active: route.path.startsWith('/admin/lien-he') }"
          @click="sidebarOpen = false"
        >
          <i class="fas fa-address-card"></i>
          <span>Thông tin liên hệ &amp; MXH</span>
        </RouterLink>

        <div class="nav-divider"></div>

        <RouterLink to="/" class="side-link secondary" target="_blank">
          <i class="fas fa-home"></i>
          <span>Xem Trang chủ</span>
        </RouterLink>
        <RouterLink to="/bang-tin" class="side-link secondary" target="_blank">
          <i class="fas fa-camera-retro"></i>
          <span>Xem Bảng tin Live</span>
        </RouterLink>
        <RouterLink to="/blog" class="side-link secondary" target="_blank">
          <i class="fas fa-external-link-alt"></i>
          <span>Xem Trang Blog</span>
        </RouterLink>
      </nav>

      <div class="sidebar-foot">
        <div v-if="currentUser" class="user-chip">
          <div class="user-avatar">
            <img v-if="currentUser.photoURL" :src="currentUser.photoURL" :alt="currentUser.displayName" />
            <span v-else>{{ currentUser.email.slice(0, 1).toUpperCase() }}</span>
          </div>
          <div class="user-meta">
            <strong>{{ currentUser.displayName }}</strong>
            <span>{{ currentUser.email }}</span>
          </div>
        </div>
        <button type="button" class="btn-logout" @click="handleLogout">
          <i class="fas fa-sign-out-alt"></i> Đăng xuất
        </button>
      </div>
    </aside>

    <div v-if="sidebarOpen" class="sidebar-backdrop" @click="sidebarOpen = false"></div>

    <div class="admin-main">
      <header class="admin-topbar">
        <button type="button" class="btn-menu-mobile" @click="sidebarOpen = true">
          <i class="fas fa-bars"></i>
        </button>
        <div class="topbar-title">
          {{
            route.path.includes('lien-he')
              ? 'Quản lý Thông tin liên hệ & SEO Trang chủ'
              : route.path.includes('bang-tin')
                ? 'Quản lý Bảng tin, Ảnh hỗ trợ & Feedback khách hàng'
                : 'Quản lý Bài viết Blog chuẩn SEO & E-E-A-T'
          }}
        </div>
        <div class="topbar-right">
          <RouterLink to="/blog" target="_blank" class="topbar-link">
            <i class="fas fa-globe"></i> Blog Live
          </RouterLink>
        </div>
      </header>

      <div class="admin-content">
        <RouterView />
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  display: flex;
  background: #f1f5f9;
}

.admin-sidebar {
  width: 260px;
  background: #0f172a;
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  position: sticky;
  top: 0;
  height: 100vh;
  z-index: 40;
}

.sidebar-head {
  padding: 1.25rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-row img {
  height: 36px;
  background: #fff;
  padding: 4px;
  border-radius: 8px;
}

.brand-row strong {
  display: block;
  color: #fff;
  font-size: 0.98rem;
  font-weight: 800;
}

.brand-row span {
  font-size: 0.76rem;
  color: #94a3b8;
}

.close-mobile {
  display: none;
  background: none;
  border: none;
  color: #fff;
  font-size: 1.5rem;
  cursor: pointer;
}

.sidebar-nav {
  padding: 1rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.side-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0.72rem 0.95rem;
  border-radius: 10px;
  color: #cbd5e1;
  font-size: 0.92rem;
  font-weight: 600;
  transition: all 0.18s ease;
}

.side-link:hover {
  background: rgba(255, 255, 255, 0.07);
  color: #fff;
}

.side-link.active {
  background: var(--kv-blue);
  color: #fff;
}

.side-link.secondary {
  font-size: 0.86rem;
  color: #94a3b8;
}

.nav-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
  margin: 0.75rem 0.5rem;
}

.sidebar-foot {
  padding: 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--kv-green);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  overflow: hidden;
  flex-shrink: 0;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-meta {
  min-width: 0;
}

.user-meta strong {
  display: block;
  font-size: 0.84rem;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-meta span {
  display: block;
  font-size: 0.74rem;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn-logout {
  width: 100%;
  padding: 0.6rem;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #fca5a5;
  font-weight: 600;
  font-size: 0.86rem;
  cursor: pointer;
}

.btn-logout:hover {
  background: rgba(239, 68, 68, 0.15);
}

.admin-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.admin-topbar {
  height: 58px;
  background: #fff;
  border-bottom: 1px solid #e2e8f0;
  padding: 0 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  position: sticky;
  top: 0;
  z-index: 20;
}

.btn-menu-mobile {
  display: none;
  background: none;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 6px 10px;
  cursor: pointer;
}

.topbar-title {
  font-weight: 700;
  color: #0f172a;
  font-size: 1rem;
}

.topbar-link {
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--kv-blue);
  background: #eff6ff;
  padding: 6px 12px;
  border-radius: 999px;
}

.admin-content {
  padding: 1.5rem;
  flex: 1;
}

.sidebar-backdrop {
  display: none;
}

@media (max-width: 900px) {
  .admin-sidebar {
    position: fixed;
    left: 0;
    top: 0;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }
  .admin-sidebar.open {
    transform: translateX(0);
  }
  .close-mobile,
  .btn-menu-mobile {
    display: inline-flex;
  }
  .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.45);
    z-index: 30;
  }
  .admin-content {
    padding: 1rem;
  }
}
</style>
