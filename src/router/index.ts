import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import IndustriesView from '../views/IndustriesView.vue'
import PricingView from '../views/PricingView.vue'
import WarrantyView from '../views/WarrantyView.vue'
import ContactView from '../views/ContactView.vue'
import NewsFeedView from '../views/NewsFeedView.vue'
import BlogList from '../views/BlogList.vue'
import BlogDetail from '../views/BlogDetail.vue'
import { getAuthorizedAdminUser } from '@/config/adminAuth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) {
      return { el: to.hash, top: 100, behavior: 'smooth' }
    }
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/nganh-hang',
      name: 'industries',
      component: IndustriesView,
    },
    {
      path: '/phi-dich-vu',
      name: 'pricing',
      component: PricingView,
    },
    {
      path: '/bang-gia',
      redirect: '/phi-dich-vu',
    },
    {
      path: '/bao-hanh',
      name: 'warranty',
      component: WarrantyView,
    },
    {
      path: '/lien-he',
      name: 'contact',
      component: ContactView,
    },
    {
      path: '/bang-tin/:postId?',
      name: 'news-feed',
      component: NewsFeedView,
    },
    {
      path: '/blog',
      name: 'blog-list',
      component: BlogList,
    },
    {
      path: '/blog/danh-muc/:categorySlug',
      name: 'blog-category',
      component: BlogList,
    },
    {
      path: '/blog/:slug',
      name: 'blog-detail',
      component: BlogDetail,
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { noindex: true },
    },
    {
      path: '/admin',
      component: () => import('../layouts/AdminLayout.vue'),
      meta: { requiresAuth: true, noindex: true },
      children: [
        { path: '', redirect: '/admin/bai-viet' },
        {
          path: 'bai-viet',
          name: 'admin-blog',
          component: () => import('../views/AdminBlog.vue'),
        },
        {
          path: 'bang-tin',
          name: 'admin-feed',
          component: () => import('../views/AdminFeed.vue'),
        },
        {
          path: 'lien-he',
          name: 'admin-contact',
          component: () => import('../views/AdminContact.vue'),
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

router.beforeEach(async (to) => {
  const requiresAuth = to.matched.some((record) => Boolean(record.meta?.requiresAuth))
  if (requiresAuth) {
    const user = await getAuthorizedAdminUser()
    if (!user) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
  }
  if (to.name === 'login') {
    const user = await getAuthorizedAdminUser()
    if (user) {
      const redirect = typeof to.query.redirect === 'string' ? to.query.redirect : '/admin/bai-viet'
      return redirect
    }
  }
})

const GA4_MEASUREMENT_ID = 'G-XKSYJ9YKW3'

router.afterEach((to) => {
  if (typeof window === 'undefined') return
  const isNoIndex = to.matched.some((record) => Boolean(record.meta?.noindex))
  if (isNoIndex) return

  const gtagFn = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
  if (typeof gtagFn !== 'function') return

  window.setTimeout(() => {
    gtagFn('event', 'page_view', {
      send_to: GA4_MEASUREMENT_ID,
      page_title: document.title,
      page_path: to.fullPath,
      page_location: window.location.href,
    })
  }, 80)
})

export default router
