<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import {
  fetchFeedPosts,
  getCachedFeedPosts,
  FEED_TYPE_META,
  type FeedPostRecord,
  type FeedPostType,
} from '@/services/feedApi'
import { buildFeedJsonLd, buildFeedPostJsonLd } from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const route = useRoute()
const { siteContact } = useSiteContact()

const FEED_PAGE_SIZE = 5
const initialFeed = getCachedFeedPosts()
const loading = ref(initialFeed.length === 0)
const allPosts = ref<FeedPostRecord[]>(initialFeed)
const activeFilter = ref<'all' | FeedPostType>('all')
const copiedId = ref('')
const visibleCount = ref(FEED_PAGE_SIZE)
const loadMoreSentinel = ref<HTMLElement | null>(null)
let sentinelObserver: IntersectionObserver | null = null

// Lightbox state
const lightboxImages = ref<string[]>([])
const lightboxIndex = ref(0)
const lightboxOpen = ref(false)

const focusedPostId = computed(() => String(route.params.postId || '').trim())

const publicPosts = computed(() => allPosts.value.filter((p) => p.Active !== false))

const filteredPosts = computed(() => {
  if (focusedPostId.value) {
    const exact = publicPosts.value.find((p) => p.ID === focusedPostId.value)
    if (exact) return [exact]
  }
  if (activeFilter.value === 'all') return publicPosts.value
  return publicPosts.value.filter((p) => p.Post_type === activeFilter.value)
})

const visiblePosts = computed(() => filteredPosts.value.slice(0, visibleCount.value))
const remainingCount = computed(() => Math.max(0, filteredPosts.value.length - visibleCount.value))

function loadMorePosts() {
  if (remainingCount.value > 0) {
    visibleCount.value += FEED_PAGE_SIZE
  }
}

watch([activeFilter, focusedPostId], () => {
  visibleCount.value = FEED_PAGE_SIZE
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
    { rootMargin: '320px 0px' },
  )
  sentinelObserver.observe(el)
})

function formatDateTimeVi(ts: number): string {
  if (!ts) return ''
  try {
    return new Date(ts).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function openLightbox(images: string[], startIndex = 0) {
  if (!images.length) return
  lightboxImages.value = images
  lightboxIndex.value = startIndex
  lightboxOpen.value = true
  document.body.style.overflow = 'hidden'
}

function closeLightbox() {
  lightboxOpen.value = false
  document.body.style.overflow = ''
}

function prevLightbox() {
  if (lightboxImages.value.length <= 1) return
  lightboxIndex.value =
    (lightboxIndex.value - 1 + lightboxImages.value.length) % lightboxImages.value.length
}

function nextLightbox() {
  if (lightboxImages.value.length <= 1) return
  lightboxIndex.value = (lightboxIndex.value + 1) % lightboxImages.value.length
}

function onKeydown(e: KeyboardEvent) {
  if (!lightboxOpen.value) return
  if (e.key === 'Escape') closeLightbox()
  else if (e.key === 'ArrowLeft') prevLightbox()
  else if (e.key === 'ArrowRight') nextLightbox()
}

async function copyPostLink(post: FeedPostRecord) {
  const origin = resolveSiteOrigin(
    siteContact.value,
    typeof window !== 'undefined' ? window.location.origin : 'https://dakv88.site',
  )
  const link = `${origin}/bang-tin/${encodeURIComponent(post.ID)}`
  try {
    await navigator.clipboard.writeText(link)
    copiedId.value = post.ID
    setTimeout(() => {
      if (copiedId.value === post.ID) copiedId.value = ''
    }, 2000)
  } catch {
    window.prompt('Sao chép đường dẫn bài viết:', link)
  }
}

watchEffect(() => {
  const c = siteContact.value
  const origin = resolveSiteOrigin(
    c,
    typeof window !== 'undefined' ? window.location.origin : 'https://dakv88.site',
  )
  const focused = focusedPostId.value
    ? publicPosts.value.find((p) => p.ID === focusedPostId.value)
    : null

  if (focused) {
    const snippet = (focused.Title || focused.Content || '').slice(0, 155)
    applyPageSeo({
      title: `${focused.Title || FEED_TYPE_META[focused.Post_type].label} | Bảng tin ${c.brandName}`,
      description: snippet || `Hình ảnh hỗ trợ & feedback khách hàng KiotViet từ ${c.brandName}.`,
      canonical: `${origin}/bang-tin/${encodeURIComponent(focused.ID)}`,
      ogType: 'article',
      ogImage: focused.Images[0] || c.shareImage,
      jsonLd: buildFeedPostJsonLd(focused, c, origin),
    })
  } else {
    applyPageSeo({
      title: `Bảng Tin, Ảnh Hỗ Trợ & Feedback Khách Hàng | ${c.brandName}`,
      description: `Cập nhật hình ảnh lắp đặt phần mềm KiotViet thực tế, feedback từ chủ shop và tin tức ưu đãi mới nhất từ ${c.fullName} (${c.brandName}).`,
      keywords: 'feedback kiotviet, ảnh lắp đặt kiotviet, hỗ trợ khách hàng kiotviet, bảng tin dakv88',
      canonical: `${origin}/bang-tin`,
      ogType: 'website',
      ogImage: c.shareImage,
      jsonLd: buildFeedJsonLd(c, origin),
    })
  }
})

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  if (allPosts.value.length === 0) {
    loading.value = true
  }
  try {
    allPosts.value = await fetchFeedPosts()
  } catch {
    allPosts.value = []
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
  if (sentinelObserver) {
    sentinelObserver.disconnect()
    sentinelObserver = null
  }
})
</script>

<template>
  <SiteHeader />

  <main class="feed-page">
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Trang chủ</RouterLink>
          <span>/</span>
          <RouterLink v-if="focusedPostId" to="/bang-tin">Bảng tin &amp; Feedback</RouterLink>
          <span v-else class="current">Bảng tin &amp; Feedback</span>
          <template v-if="focusedPostId">
            <span>/</span>
            <span class="current">{{ focusedPostId }}</span>
          </template>
        </nav>

        <span class="hero-kicker">
          <i class="fas fa-camera-retro"></i> Nhật ký đồng hành cùng chủ shop thực tế
        </span>
        <h1>Bảng Tin, Ảnh Hỗ Trợ &amp; Feedback Khách Hàng {{ siteContact.brandName }}</h1>
        <p class="hero-desc">
          Tổng hợp hình ảnh bàn giao, hỗ trợ kỹ thuật KiotViet thực tế, phản hồi chân thật từ các chủ cửa hàng và thông báo ưu đãi mới nhất từ <strong>{{ siteContact.fullName }}</strong>.
        </p>

        <div v-if="!focusedPostId" class="filter-bar">
          <button
            type="button"
            class="filter-btn"
            :class="{ active: activeFilter === 'all' }"
            @click="activeFilter = 'all'"
          >
            Tất cả ({{ publicPosts.length }})
          </button>
          <button
            v-for="(meta, key) in FEED_TYPE_META"
            :key="key"
            type="button"
            class="filter-btn"
            :class="{ active: activeFilter === key }"
            @click="activeFilter = key as FeedPostType"
          >
            <i :class="meta.icon"></i> {{ meta.label }}
          </button>
        </div>

        <div v-else class="back-all-wrap">
          <RouterLink to="/bang-tin" class="btn-back-all">
            <i class="fas fa-arrow-left"></i> Xem toàn bộ Bảng tin
          </RouterLink>
        </div>
      </div>
    </section>

    <section class="feed-stream-section">
      <div class="container feed-container">
        <div v-if="loading" class="feed-loading">
          <div v-for="n in 3" :key="n" class="skeleton-post"></div>
        </div>

        <div v-else-if="filteredPosts.length > 0" class="feed-stream">
          <article v-for="post in visiblePosts" :key="post.ID || post._key" class="feed-card">
            <div class="feed-card-head">
              <div class="author-left">
                <img :src="siteContact.logoPrimary" :alt="siteContact.brandName" class="author-logo" />
                <div>
                  <div class="author-name-row">
                    <strong>{{ siteContact.fullName }} ({{ siteContact.brandName }})</strong>
                    <i class="fas fa-check-circle verified-ic" title="Tài khoản chính chủ"></i>
                  </div>
                  <div class="post-sub-meta">
                    <span>{{ formatDateTimeVi(post.Created_at) }}</span>
                    <span v-if="post.Pinned" class="pinned-dot">
                      <i class="fas fa-thumbtack"></i> Ghim
                    </span>
                  </div>
                </div>
              </div>

              <span
                class="type-pill"
                :style="{
                  backgroundColor: FEED_TYPE_META[post.Post_type].bg,
                  color: FEED_TYPE_META[post.Post_type].color,
                }"
              >
                <i :class="FEED_TYPE_META[post.Post_type].icon"></i>
                {{ FEED_TYPE_META[post.Post_type].label }}
              </span>
            </div>

            <div v-if="post.Customer_Name || post.Customer_Tag" class="customer-strip">
              <i class="fas fa-store"></i>
              <strong v-if="post.Customer_Name">{{ post.Customer_Name }}</strong>
              <span v-if="post.Customer_Tag" class="industry-tag">{{ post.Customer_Tag }}</span>
            </div>

            <h2 v-if="post.Title" class="feed-title">{{ post.Title }}</h2>
            <p v-if="post.Content" class="feed-text">{{ post.Content }}</p>

            <!-- Adaptive Multi-Photo Gallery -->
            <div
              v-if="post.Images.length > 0"
              class="photo-grid"
              :class="`count-${Math.min(post.Images.length, 4)}`"
            >
              <button
                v-for="(imgUrl, idx) in post.Images.slice(0, 4)"
                :key="imgUrl + idx"
                type="button"
                class="photo-tile"
                @click="openLightbox(post.Images, idx)"
              >
                <img
                  :src="imgUrl"
                  :alt="post.Title || post.Customer_Name || `Ảnh hỗ trợ khách hàng ${siteContact.brandName}`"
                  loading="lazy"
                  decoding="async"
                />
                <span v-if="idx === 3 && post.Images.length > 4" class="more-overlay">
                  +{{ post.Images.length - 4 }} ảnh
                </span>
              </button>
            </div>

            <div class="feed-card-foot">
              <button type="button" class="foot-btn" @click="copyPostLink(post)">
                <i :class="copiedId === post.ID ? 'fas fa-check' : 'fas fa-share-alt'"></i>
                {{ copiedId === post.ID ? 'Đã copy link!' : 'Chia sẻ link' }}
              </button>
              <a
                :href="siteContact.trialLink"
                target="_blank"
                rel="noopener noreferrer"
                class="foot-btn trial"
              >
                <i class="fas fa-gift"></i> Dùng thử KiotViet
              </a>
              <a :href="`tel:${siteContact.phoneRaw}`" class="foot-btn call">
                <i class="fas fa-phone-alt"></i> Tư vấn ngay
              </a>
            </div>
          </article>

          <div v-if="remainingCount > 0" ref="loadMoreSentinel" class="load-more-wrap">
            <button type="button" class="btn-load-more" @click="loadMorePosts">
              <i class="fas fa-chevron-down"></i>
              Xem thêm bài đăng (còn {{ remainingCount }} bài)
            </button>
          </div>
        </div>

        <div v-else class="feed-empty">
          <i class="far fa-images"></i>
          <h2>Chưa có bài đăng nào trong mục này</h2>
          <p>
            Hình ảnh hỗ trợ khách hàng và feedback thực tế đang được {{ siteContact.fullName }} cập nhật thường xuyên.
          </p>
          <div class="empty-actions">
            <a :href="siteContact.trialLink" target="_blank" rel="noopener noreferrer" class="btn-green">
              <i class="fas fa-gift"></i> Dùng thử KiotViet miễn phí
            </a>
            <RouterLink to="/lien-he" class="btn-blue">Liên hệ {{ siteContact.brandName }}</RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Fullscreen Lightbox -->
    <Teleport to="body">
      <div v-if="lightboxOpen" class="lightbox-overlay" @click="closeLightbox">
        <button type="button" class="lb-close" aria-label="Đóng" @click.stop="closeLightbox">&times;</button>
        <button
          v-if="lightboxImages.length > 1"
          type="button"
          class="lb-nav lb-prev"
          aria-label="Ảnh trước"
          @click.stop="prevLightbox"
        >
          <i class="fas fa-chevron-left"></i>
        </button>
        <img
          :src="lightboxImages[lightboxIndex]"
          alt="Xem ảnh phóng to"
          class="lb-img"
          @click.stop
        />
        <button
          v-if="lightboxImages.length > 1"
          type="button"
          class="lb-nav lb-next"
          aria-label="Ảnh tiếp theo"
          @click.stop="nextLightbox"
        >
          <i class="fas fa-chevron-right"></i>
        </button>
        <div v-if="lightboxImages.length > 1" class="lb-counter">
          {{ lightboxIndex + 1 }} / {{ lightboxImages.length }}
        </div>
      </div>
    </Teleport>
  </main>

  <SiteFooter />
  <FloatingActions />
</template>

<style scoped>
.feed-page {
  flex: 1;
  background: #f1f5f9;
}

.page-hero {
  background: linear-gradient(135deg, #eef6ff 0%, #eafcf2 100%);
  padding: 2.5rem 0 2.25rem;
  border-bottom: 1px solid #e2e8f0;
  text-align: center;
}

.breadcrumb {
  display: inline-flex;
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

.hero-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #dcfce7;
  color: #166534;
  font-size: 0.82rem;
  font-weight: 700;
  padding: 5px 14px;
  border-radius: 999px;
  margin-bottom: 0.75rem;
}

.page-hero h1 {
  font-size: 2.05rem;
  font-weight: 800;
  color: var(--kv-blue);
  line-height: 1.25;
  margin: 0 auto 0.7rem;
  max-width: 820px;
}

.hero-desc {
  font-size: 0.98rem;
  color: #475569;
  max-width: 720px;
  margin: 0 auto 1.5rem;
  line-height: 1.65;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.filter-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
  font-weight: 700;
  font-size: 0.88rem;
  cursor: pointer;
  transition: all 0.18s ease;
}

.filter-btn.active {
  background: var(--kv-blue);
  border-color: var(--kv-blue);
  color: #fff;
}

.btn-back-all {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 18px;
  border-radius: 999px;
  background: var(--kv-blue);
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
}

.feed-stream-section {
  padding: 2.25rem 0 4rem;
}

.feed-container {
  max-width: 780px;
}

.feed-loading,
.feed-stream {
  display: flex;
  flex-direction: column;
  gap: 1.35rem;
}

.skeleton-post {
  height: 320px;
  border-radius: 18px;
  background: #e2e8f0;
}

.feed-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 18px;
  padding: 1.35rem 1.45rem;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
}

.feed-card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 0.9rem;
}

.author-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.author-logo {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: contain;
  border: 1px solid #e2e8f0;
  padding: 4px;
  background: #fff;
}

.author-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.96rem;
  color: #0f172a;
}

.verified-ic {
  color: #0ea5e9;
  font-size: 0.88rem;
}

.post-sub-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.8rem;
  color: #64748b;
}

.pinned-dot {
  color: #d97706;
  font-weight: 700;
}

.type-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  white-space: nowrap;
}

.customer-strip {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  padding: 6px 12px;
  border-radius: 10px;
  font-size: 0.86rem;
  color: #334155;
  margin-bottom: 0.8rem;
}

.customer-strip i {
  color: var(--kv-blue);
}

.industry-tag {
  background: #e0f2fe;
  color: var(--kv-blue);
  font-weight: 700;
  font-size: 0.76rem;
  padding: 2px 8px;
  border-radius: 999px;
}

.feed-title {
  font-size: 1.15rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.45rem;
  line-height: 1.4;
}

.feed-text {
  font-size: 0.96rem;
  color: #1e293b;
  line-height: 1.7;
  white-space: pre-line;
  margin-bottom: 1rem;
}

.photo-grid {
  display: grid;
  gap: 6px;
  margin-bottom: 1rem;
  border-radius: 14px;
  overflow: hidden;
}

.photo-grid.count-1 {
  grid-template-columns: 1fr;
}

.photo-grid.count-2 {
  grid-template-columns: repeat(2, 1fr);
}

.photo-grid.count-3 {
  grid-template-columns: repeat(2, 1fr);
}

.photo-grid.count-3 .photo-tile:first-child {
  grid-column: span 2;
  max-height: 360px;
}

.photo-grid.count-4 {
  grid-template-columns: repeat(2, 1fr);
}

.photo-tile {
  position: relative;
  border: none;
  padding: 0;
  background: #0f172a;
  cursor: pointer;
  overflow: hidden;
  aspect-ratio: 4 / 3;
}

.photo-grid.count-1 .photo-tile {
  aspect-ratio: auto;
  max-height: 520px;
}

.photo-tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.28s ease;
}

.photo-tile:hover img {
  transform: scale(1.03);
}

.more-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.58);
  color: #fff;
  font-size: 1.35rem;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}

.feed-card-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 0.85rem;
  border-top: 1px solid #f1f5f9;
}

.foot-btn {
  flex: 1;
  min-width: 120px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  font-weight: 700;
  font-size: 0.84rem;
  cursor: pointer;
  transition: all 0.18s ease;
}

.foot-btn:hover {
  background: #eff6ff;
  color: var(--kv-blue);
  border-color: #bfdbfe;
}

.foot-btn.trial {
  background: #ecfdf5;
  color: #047857;
  border-color: #a7f3d0;
}

.foot-btn.call {
  background: #eff6ff;
  color: var(--kv-blue);
  border-color: #bfdbfe;
}

.feed-empty {
  background: #fff;
  border: 1px dashed #cbd5e1;
  border-radius: 18px;
  padding: 3rem 1.5rem;
  text-align: center;
  color: #475569;
}

.feed-empty i {
  font-size: 2.5rem;
  color: #94a3b8;
  margin-bottom: 0.75rem;
}

.feed-empty h2 {
  font-size: 1.25rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.4rem;
}

.empty-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 1.25rem;
}

.btn-green {
  background: var(--kv-green);
  color: #fff;
  padding: 10px 20px;
  border-radius: 999px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.btn-blue {
  background: var(--kv-blue);
  color: #fff;
  padding: 10px 20px;
  border-radius: 999px;
  font-weight: 700;
}

.load-more-wrap {
  display: flex;
  justify-content: center;
  padding: 0.5rem 0 0.75rem;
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

/* Lightbox */
.lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(15, 23, 42, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.lb-img {
  max-width: 92vw;
  max-height: 86vh;
  object-fit: contain;
  border-radius: 12px;
}

.lb-close {
  position: fixed;
  top: 18px;
  right: 22px;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 1.7rem;
  cursor: pointer;
}

.lb-nav {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  width: 46px;
  height: 46px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 1.2rem;
  cursor: pointer;
}

.lb-prev { left: 18px; }
.lb-next { right: 18px; }

.lb-counter {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(15, 23, 42, 0.75);
  color: #fff;
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 0.88rem;
  font-weight: 700;
}

@media (max-width: 640px) {
  .page-hero h1 {
    font-size: 1.5rem;
  }
  .feed-card {
    padding: 1.1rem;
  }
}
</style>
