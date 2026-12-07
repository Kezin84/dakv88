<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import {
  fetchBlogCategories,
  fetchBlogPosts,
  getCachedBlogCategories,
  getCachedBlogPosts,
  type BlogCategoryRecord,
  type BlogPostRecord,
} from '@/services/blogApi'
import {
  isPostPubliclyVisible,
  buildAutoExcerpt,
  estimateReadingMinutes,
  buildBlogListJsonLd,
  buildBlogCategoryJsonLd,
} from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const route = useRoute()
const { siteContact } = useSiteContact()

const BLOG_PAGE_SIZE = 6
const initialCats = getCachedBlogCategories()
const initialPosts = getCachedBlogPosts()
const loading = ref(initialPosts.length === 0)
const categories = ref<BlogCategoryRecord[]>(initialCats)
const allPosts = ref<BlogPostRecord[]>(initialPosts)
const searchQuery = ref('')
const visibleCount = ref(BLOG_PAGE_SIZE)
const loadMoreSentinel = ref<HTMLElement | null>(null)
let sentinelObserver: IntersectionObserver | null = null

const activeCategorySlug = computed(() => String(route.params.categorySlug || '').trim())

const activeCategory = computed(() => {
  if (!activeCategorySlug.value) return null
  return categories.value.find((c) => c.Slug === activeCategorySlug.value) || null
})

const publishedPosts = computed(() => allPosts.value.filter(isPostPubliclyVisible))

const visibleCategories = computed(() => {
  const used = new Set(publishedPosts.value.map((p) => p.Category_Slug).filter(Boolean))
  const list = categories.value.filter((c) => used.has(c.Slug) || c.Slug === activeCategorySlug.value)
  if (list.length > 0) return list
  return categories.value
})

const filteredPosts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return publishedPosts.value.filter((p) => {
    if (activeCategorySlug.value && p.Category_Slug !== activeCategorySlug.value) return false
    if (!q) return true
    const hay = `${p.Title} ${p.Excerpt} ${p.Tags} ${p.Category_Name}`.toLowerCase()
    return hay.includes(q)
  })
})

const visiblePosts = computed(() => filteredPosts.value.slice(0, visibleCount.value))
const remainingCount = computed(() => Math.max(0, filteredPosts.value.length - visibleCount.value))

function loadMorePosts() {
  if (remainingCount.value > 0) {
    visibleCount.value += BLOG_PAGE_SIZE
  }
}

watch([activeCategorySlug, searchQuery], () => {
  visibleCount.value = BLOG_PAGE_SIZE
})

watch(loadMoreSentinel, (el) => {
  if (sentinelObserver) {
    sentinelObserver.disconnect()
    sentinelObserver = null
  }
  if (!el || typeof window === 'undefined' || !('IntersectionObserver' in window)) return
  sentinelObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        loadMorePosts()
      }
    },
    { rootMargin: '280px 0px' },
  )
  sentinelObserver.observe(el)
})

function formatDateVi(ts: number): string {
  if (!ts) return ''
  try {
    return new Date(ts).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

watchEffect(() => {
  const c = siteContact.value
  const origin = resolveSiteOrigin(
    c,
    typeof window !== 'undefined' ? window.location.origin : 'https://dakv88.workers.dev',
  )
  if (activeCategorySlug.value) {
    const cat = activeCategory.value || {
      Name: activeCategorySlug.value,
      Slug: activeCategorySlug.value,
      Description: c.blogSectionDescription,
    }
    applyPageSeo({
      title: `${cat.Name} — Blog ${c.brandName}`,
      description: cat.Description || c.blogSectionDescription,
      canonical: `${origin}/blog/danh-muc/${encodeURIComponent(cat.Slug)}`,
      ogType: 'website',
      ogImage: c.shareImage,
      jsonLd: buildBlogCategoryJsonLd(cat, c, origin),
    })
  } else {
    applyPageSeo({
      title: `${c.blogSectionTitle} | ${c.brandName}`,
      description: c.blogSectionDescription,
      canonical: `${origin}/blog`,
      ogType: 'website',
      ogImage: c.shareImage,
      jsonLd: buildBlogListJsonLd(c, origin),
    })
  }
})

onMounted(async () => {
  if (allPosts.value.length === 0) {
    loading.value = true
  }
  try {
    const [cats, posts] = await Promise.all([
      fetchBlogCategories(),
      fetchBlogPosts(siteContact.value),
    ])
    categories.value = cats
    allPosts.value = posts
  } catch {
    if (allPosts.value.length === 0) {
      categories.value = []
      allPosts.value = []
    }
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  if (sentinelObserver) {
    sentinelObserver.disconnect()
    sentinelObserver = null
  }
})
</script>

<template>
  <SiteHeader />

  <main class="blog-list-page">
    <section class="blog-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Trang chủ</RouterLink>
          <span>/</span>
          <RouterLink v-if="activeCategorySlug" to="/blog">Blog</RouterLink>
          <span v-else class="current">Blog</span>
          <template v-if="activeCategorySlug">
            <span>/</span>
            <span class="current">{{ activeCategory?.Name || activeCategorySlug }}</span>
          </template>
        </nav>

        <h1>
          {{ activeCategory ? `${activeCategory.Name} — Blog ${siteContact.brandName}` : siteContact.blogSectionTitle }}
        </h1>
        <p class="hero-desc">
          {{ activeCategory?.Description || siteContact.blogSectionDescription }}
        </p>

        <div class="blog-controls">
          <div class="cat-pills">
            <RouterLink to="/blog" class="cat-pill" :class="{ active: !activeCategorySlug }">
              Tất cả ({{ publishedPosts.length }})
            </RouterLink>
            <RouterLink
              v-for="cat in visibleCategories"
              :key="cat.ID || cat.Slug"
              :to="`/blog/danh-muc/${cat.Slug}`"
              class="cat-pill"
              :class="{ active: activeCategorySlug === cat.Slug }"
            >
              {{ cat.Name }}
            </RouterLink>
          </div>

          <div class="search-box">
            <i class="fas fa-search"></i>
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Tìm bài viết KiotViet, hóa đơn điện tử..."
              aria-label="Tìm kiếm bài viết"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="blog-grid-section">
      <div class="container">
        <div v-if="loading" class="blog-loading">
          <div class="skeleton-card" v-for="n in 3" :key="n"></div>
        </div>

        <template v-else-if="filteredPosts.length > 0">
          <div class="blog-grid">
            <RouterLink
              v-for="post in visiblePosts"
              :key="post.ID || post.Slug"
              :to="`/blog/${post.Slug}`"
              class="post-card"
            >
              <div class="post-thumb">
                <img
                  :src="post.Featured_Image || '/sections/sec-1.jpg'"
                  :alt="post.Featured_Alt || post.Title"
                  loading="lazy"
                  decoding="async"
                />
                <span v-if="post.Pinned" class="pin-badge">
                  <i class="fas fa-thumbtack"></i> Nổi bật
                </span>
                <span v-if="post.Category_Name" class="cat-badge">{{ post.Category_Name }}</span>
              </div>
              <div class="post-body">
                <h2>{{ post.Title }}</h2>
                <p class="post-excerpt">
                  {{ post.Excerpt || buildAutoExcerpt(post.Content_HTML, 145) }}
                </p>
                <div class="post-meta">
                  <span><i class="far fa-user"></i> {{ post.Author }}</span>
                  <span>
                    <i class="far fa-clock"></i> {{ estimateReadingMinutes(post.Content_HTML) }} phút ·
                    {{ formatDateVi(post.Published_at || post.Updated_at) }}
                  </span>
                </div>
              </div>
            </RouterLink>
          </div>

          <div v-if="remainingCount > 0" ref="loadMoreSentinel" class="load-more-wrap">
            <button type="button" class="btn-load-more" @click="loadMorePosts">
              <i class="fas fa-chevron-down"></i>
              Xem thêm bài viết (còn {{ remainingCount }} bài)
            </button>
          </div>
        </template>

        <div v-else class="blog-empty">
          <i class="far fa-newspaper"></i>
          <h2>Chưa có bài viết nào trong mục này</h2>
          <p>Các bài viết cẩm nang KiotViet đang được đội ngũ {{ siteContact.brandName }} cập nhật.</p>
          <RouterLink to="/" class="btn-back-home">Quay về Trang chủ</RouterLink>
        </div>

        <!-- Conversion CTA Bridge to Landing Page -->
        <div class="blog-cta-banner">
          <div>
            <h3>Cần tư vấn lắp đặt KiotViet chuẩn ngành hàng cho cửa hàng của bạn?</h3>
            <p>{{ siteContact.priceNote }} · Hỗ trợ trực tiếp 24/24 bởi {{ siteContact.fullName }}.</p>
          </div>
          <div class="blog-cta-actions">
            <a
              :href="siteContact.trialLink"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-cta-green"
            >
              <i class="fas fa-gift"></i> Dùng thử miễn phí
            </a>
            <a :href="`tel:${siteContact.phoneRaw}`" class="btn-cta-outline">
              <i class="fas fa-phone-alt"></i> {{ siteContact.phoneDisplay }}
            </a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <SiteFooter />
  <FloatingActions />
</template>

<style scoped>
.blog-list-page {
  flex: 1;
  background: #f8fafc;
}

.blog-hero {
  background: linear-gradient(135deg, #eef6ff 0%, #eafcf2 100%);
  padding: 2.75rem 0 2.25rem;
  border-bottom: 1px solid #e2e8f0;
}

.breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.86rem;
  color: #64748b;
  margin-bottom: 1rem;
}

.breadcrumb a {
  color: var(--kv-blue);
  font-weight: 600;
}

.breadcrumb .current {
  color: #334155;
  font-weight: 600;
}

.blog-hero h1 {
  font-size: 2.1rem;
  font-weight: 800;
  color: var(--kv-blue);
  line-height: 1.25;
  margin-bottom: 0.7rem;
}

.hero-desc {
  color: #475569;
  font-size: 1rem;
  max-width: 780px;
  line-height: 1.65;
  margin-bottom: 1.5rem;
}

.blog-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.cat-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cat-pill {
  padding: 7px 15px;
  border-radius: 999px;
  background: #fff;
  border: 1px solid #cbd5e1;
  color: #334155;
  font-size: 0.88rem;
  font-weight: 600;
  transition: all 0.2s ease;
}

.cat-pill:hover {
  border-color: var(--kv-blue);
  color: var(--kv-blue);
}

.cat-pill.active {
  background: var(--kv-blue);
  border-color: var(--kv-blue);
  color: #fff;
}

.search-box {
  position: relative;
  min-width: 260px;
  flex: 1;
  max-width: 340px;
}

.search-box i {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #64748b;
}

.search-box input {
  width: 100%;
  padding: 9px 14px 9px 38px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.9rem;
  outline: none;
}

.search-box input:focus {
  border-color: var(--kv-blue);
  box-shadow: 0 0 0 3px rgba(0, 80, 179, 0.12);
}

.blog-grid-section {
  padding: 2.5rem 0 4rem;
}

.blog-loading,
.blog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
}

.skeleton-card {
  height: 360px;
  border-radius: 16px;
  background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%);
  background-size: 200% 100%;
}

.post-card {
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}

.post-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.08);
}

.post-thumb {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #e2e8f0;
  overflow: hidden;
}

.post-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cat-badge {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background: rgba(0, 80, 179, 0.9);
  color: #fff;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.pin-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  background: #f59e0b;
  color: #fff;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
}

.post-body {
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.post-body h2 {
  font-size: 1.1rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.4;
  margin-bottom: 0.6rem;
}

.post-excerpt {
  font-size: 0.9rem;
  color: #475569;
  line-height: 1.6;
  flex: 1;
  margin-bottom: 1rem;
}

.post-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 0.79rem;
  color: #64748b;
  border-top: 1px solid #f1f5f9;
  padding-top: 0.75rem;
}

.blog-empty {
  background: #fff;
  border: 1px dashed #cbd5e1;
  border-radius: 16px;
  padding: 3rem 1.5rem;
  text-align: center;
  color: #475569;
}

.blog-empty i {
  font-size: 2.5rem;
  color: #94a3b8;
  margin-bottom: 0.75rem;
}

.blog-empty h2 {
  font-size: 1.25rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 0.4rem;
}

.btn-back-home {
  display: inline-block;
  margin-top: 1rem;
  padding: 10px 20px;
  background: var(--kv-blue);
  color: #fff;
  border-radius: 999px;
  font-weight: 600;
}

.load-more-wrap {
  display: flex;
  justify-content: center;
  margin-top: 2rem;
}

.btn-load-more {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 11px 24px;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-weight: 700;
  font-size: 0.92rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-load-more:hover {
  border-color: var(--kv-blue);
  color: var(--kv-blue);
  background: #eff6ff;
}

.blog-cta-banner {
  margin-top: 3rem;
  padding: 1.75rem 2rem;
  border-radius: 18px;
  background: linear-gradient(135deg, #0050b3 0%, #0072ce 100%);
  color: #fff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.blog-cta-banner h3 {
  font-size: 1.25rem;
  font-weight: 700;
  margin-bottom: 0.35rem;
}

.blog-cta-banner p {
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.94rem;
}

.blog-cta-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-cta-green {
  background: var(--kv-green);
  color: #fff;
  padding: 10px 20px;
  border-radius: 999px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.btn-cta-outline {
  border: 1.5px solid rgba(255, 255, 255, 0.8);
  color: #fff;
  padding: 10px 18px;
  border-radius: 999px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 960px) {
  .blog-loading,
  .blog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .blog-hero h1 {
    font-size: 1.55rem;
  }
  .blog-loading,
  .blog-grid {
    grid-template-columns: 1fr;
  }
  .blog-cta-banner {
    padding: 1.35rem;
  }
}
</style>
