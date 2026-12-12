<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import {
  fetchBlogPosts,
  fetchBlogCategories,
  getCachedBlogPosts,
  getCachedBlogCategories,
  type BlogPostRecord,
  type BlogCategoryRecord,
} from '@/services/blogApi'
import {
  isPostPubliclyVisible,
  renderBlogArticleHtml,
  formatTocCountBadge,
  resolveEffectiveBlogSidebar,
  resolveSidebarBlogCategories,
  resolveSidebarSolutions,
  estimateReadingMinutes,
  buildAutoExcerpt,
  buildBlogJsonLd,
  toRobotsMetaContent,
  type TocItem,
} from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const route = useRoute()
const { siteContact } = useSiteContact()

const initialPosts = getCachedBlogPosts()
const loading = ref(initialPosts.length === 0)
const allPosts = ref<BlogPostRecord[]>(initialPosts)
const allCategories = ref<BlogCategoryRecord[]>(getCachedBlogCategories())
const tocOpen = ref(true)
const openFaqIndex = ref<number | null>(0)
const activeTocId = ref('')
const readProgress = ref(0)
const articleElRef = ref<HTMLElement | null>(null)

const slugParam = computed(() => String(route.params.slug || '').trim())

const post = computed(() => {
  const s = slugParam.value
  if (!s) return null
  return allPosts.value.find((p) => p.Slug === s && isPostPubliclyVisible(p)) || null
})

const rendered = computed(() => {
  if (!post.value) return { html: '', tocItems: [] as TocItem[], allTocItems: [] as TocItem[] }
  return renderBlogArticleHtml(post.value.Content_HTML, {
    maxLevel: post.value.TOC_Max_Level,
    customLabels: post.value.TOC_Custom_Labels || {},
    hiddenIds: post.value.TOC_Hidden_Ids || [],
  })
})

const tocCountBadge = computed(() =>
  formatTocCountBadge(
    rendered.value.tocItems.length,
    post.value?.TOC_Count_Label,
    post.value?.TOC_Show_Count !== false,
  ),
)

const effectiveSidebar = computed(() =>
  resolveEffectiveBlogSidebar(post.value, allPosts.value, siteContact.value.blogSidebarConfig),
)

const sidebarFeatured = computed(() => effectiveSidebar.value.featured)

const sidebarSolutions = computed(() => resolveSidebarSolutions(effectiveSidebar.value.showcase))

const sidebarBlogCategories = computed(() =>
  resolveSidebarBlogCategories(effectiveSidebar.value.categories, allCategories.value, allPosts.value),
)

const showMiniTocWidget = computed(() =>
  Boolean(
    effectiveSidebar.value.enabled &&
      effectiveSidebar.value.miniToc.visible &&
      post.value?.TOC_Enabled &&
      rendered.value.tocItems.length > 0,
  ),
)

const showStickyCtaCard = computed(() =>
  Boolean(effectiveSidebar.value.enabled && effectiveSidebar.value.stickyCta.visible),
)

const stickyPrimaryUrl = computed(
  () => effectiveSidebar.value.stickyCta.btnUrl || siteContact.value.trialLink || '/lien-he',
)
const isStickyPrimaryInternal = computed(() => stickyPrimaryUrl.value.startsWith('/'))

const stickySecondaryUrl = computed(
  () => effectiveSidebar.value.stickyCta.secondaryUrl || `tel:${siteContact.value.phoneRaw}`,
)
const isStickySecondaryInternal = computed(() => stickySecondaryUrl.value.startsWith('/'))

const stickyFallbackBlock = computed<'default' | 'showcase' | 'featured' | 'categories'>(() => {
  if (showMiniTocWidget.value || showStickyCtaCard.value) return 'default'
  if (effectiveSidebar.value.showcase.visible) return 'showcase'
  if (sidebarFeatured.value.visible) return 'featured'
  if (effectiveSidebar.value.categories.visible && sidebarBlogCategories.value.length > 0) {
    return 'categories'
  }
  return 'default'
})

const hasSidebar = computed(() =>
  Boolean(
    post.value &&
      effectiveSidebar.value.enabled &&
      (sidebarFeatured.value.visible ||
        effectiveSidebar.value.showcase.visible ||
        (effectiveSidebar.value.categories.visible && sidebarBlogCategories.value.length > 0) ||
        showMiniTocWidget.value ||
        showStickyCtaCard.value),
  ),
)

const relatedPosts = computed(() => {
  const cur = post.value
  if (!cur) return []
  const others = allPosts.value.filter((p) => isPostPubliclyVisible(p) && p.Slug !== cur.Slug)
  const sameCat = others.filter((p) => cur.Category_Slug && p.Category_Slug === cur.Category_Slug)
  const rest = others.filter((p) => !cur.Category_Slug || p.Category_Slug !== cur.Category_Slug)
  return [...sameCat, ...rest].slice(0, 3)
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

function scrollToHeading(id: string) {
  activeTocId.value = id
  const el = document.getElementById(id)
  if (!el) return
  const y = el.getBoundingClientRect().top + window.pageYOffset - 92
  window.scrollTo({ top: y, behavior: 'smooth' })
}

function toggleFaq(idx: number) {
  openFaqIndex.value = openFaqIndex.value === idx ? null : idx
}

let scrollRafId = 0
function updateScrollSpy() {
  scrollRafId = 0
  const items = rendered.value.tocItems || []
  if (items.length) {
    let current = items[0]?.id || ''
    for (const item of items) {
      const el = document.getElementById(item.id)
      if (!el) continue
      if (el.getBoundingClientRect().top <= 136) {
        current = item.id
      } else {
        break
      }
    }
    activeTocId.value = current
  } else {
    activeTocId.value = ''
  }

  const artEl = articleElRef.value
  if (artEl) {
    const rect = artEl.getBoundingClientRect()
    const totalScrollable = Math.max(1, rect.height - window.innerHeight * 0.55)
    const scrolled = Math.max(0, -rect.top + 96)
    readProgress.value = Math.min(100, Math.max(0, Math.round((scrolled / totalScrollable) * 100)))
  } else {
    readProgress.value = 0
  }
}

function onWindowScroll() {
  if (scrollRafId) return
  scrollRafId = window.requestAnimationFrame(updateScrollSpy)
}

watch(
  () => post.value?.Slug,
  () => {
    tocOpen.value = post.value ? post.value.TOC_Default_Open !== false : true
    openFaqIndex.value = 0
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    nextTick(updateScrollSpy)
  },
)

watch(
  () => rendered.value.tocItems.length,
  () => {
    nextTick(updateScrollSpy)
  },
)

watchEffect(() => {
  const c = siteContact.value
  const origin = resolveSiteOrigin(
    c,
    typeof window !== 'undefined' ? window.location.origin : 'https://dakv88.site',
  )
  const p = post.value
  if (p) {
    applyPageSeo({
      title: p.SEO_Title || `${p.Title} | ${c.brandName}`,
      description: p.SEO_Description || p.Excerpt || buildAutoExcerpt(p.Content_HTML, 160),
      keywords: p.Tags || p.Focus_Keyword,
      canonical: p.Canonical_URL || `${origin}/blog/${encodeURIComponent(p.Slug)}`,
      robots: toRobotsMetaContent(p.Robots),
      ogType: 'article',
      ogImage: p.Featured_Image || c.shareImage,
      jsonLd: buildBlogJsonLd(p, c, origin),
    })
  } else if (!loading.value) {
    applyPageSeo({
      title: `Không tìm thấy bài viết | ${c.brandName}`,
      description: c.blogSectionDescription,
      robots: 'noindex, nofollow',
    })
  }
})

onMounted(async () => {
  window.addEventListener('scroll', onWindowScroll, { passive: true })
  if (allPosts.value.length === 0) {
    loading.value = true
  }
  try {
    const [postsList, catsList] = await Promise.all([
      fetchBlogPosts(siteContact.value),
      fetchBlogCategories().catch(() => [] as BlogCategoryRecord[]),
    ])
    allPosts.value = postsList
    allCategories.value = catsList
  } catch {
    if (allPosts.value.length === 0) {
      allPosts.value = []
    }
  } finally {
    loading.value = false
    nextTick(updateScrollSpy)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onWindowScroll)
  if (scrollRafId) {
    window.cancelAnimationFrame(scrollRafId)
    scrollRafId = 0
  }
})
</script>

<template>
  <SiteHeader />

  <main class="blog-detail-page">
    <div class="container blog-detail-container" :class="{ 'has-sidebar': !loading && hasSidebar }">
      <div v-if="loading" class="detail-loading">
        <div class="sk-title"></div>
        <div class="sk-cover"></div>
        <div class="sk-line" v-for="n in 5" :key="n"></div>
      </div>

      <div v-else-if="post" class="blog-detail-grid" :class="{ 'has-sidebar': hasSidebar }">
      <article ref="articleElRef" class="article-shell">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Trang chủ</RouterLink>
          <span>/</span>
          <RouterLink to="/blog">Blog</RouterLink>
          <template v-if="post.Category_Slug && post.Category_Name">
            <span>/</span>
            <RouterLink :to="`/blog/danh-muc/${post.Category_Slug}`">{{ post.Category_Name }}</RouterLink>
          </template>
        </nav>

        <header class="article-header">
          <RouterLink
            v-if="post.Category_Slug && post.Category_Name"
            :to="`/blog/danh-muc/${post.Category_Slug}`"
            class="article-cat-badge"
          >
            {{ post.Category_Name }}
          </RouterLink>
          <h1 class="article-h1">{{ post.Title }}</h1>
          <div class="article-meta">
            <span><i class="far fa-user"></i> {{ post.Author }}</span>
            <span v-if="post.Updated_at || post.Published_at">
              <i class="far fa-calendar-check"></i> Cập nhật:
              {{ formatDateVi(post.Updated_at || post.Published_at) }}
            </span>
            <span><i class="far fa-clock"></i> ~{{ estimateReadingMinutes(post.Content_HTML) }} phút đọc</span>
          </div>
        </header>

        <figure v-if="post.Featured_Image" class="featured-figure">
          <img
            :src="post.Featured_Image"
            :alt="post.Featured_Alt || post.Title"
            loading="eager"
            fetchpriority="high"
          />
        </figure>

        <!-- Auto Table of Contents -->
        <nav
          v-if="post.TOC_Enabled && rendered.tocItems.length > 0"
          class="toc-box"
          :aria-label="post.TOC_Title"
        >
          <button type="button" class="toc-header" @click="tocOpen = !tocOpen">
            <span class="toc-header-left">
              <i class="fas fa-list-ul"></i>
              <span>{{ post.TOC_Title }}</span>
              <span v-if="tocCountBadge" class="toc-count-pill">{{ tocCountBadge }}</span>
            </span>
            <i :class="tocOpen ? 'fas fa-chevron-up' : 'fas fa-chevron-down'"></i>
          </button>
          <ol v-show="tocOpen" class="toc-list">
            <li
              v-for="item in rendered.tocItems"
              :key="item.id"
              :class="`toc-lvl-${item.level}`"
            >
              <a :href="`#${item.id}`" @click.prevent="scrollToHeading(item.id)">
                <span class="toc-num">{{ item.number }}.</span> {{ item.text }}
              </a>
            </li>
          </ol>
        </nav>

        <!-- Article Body -->
        <div class="article-content" v-html="rendered.html"></div>

        <!-- Tags -->
        <div v-if="post.tagsList.length > 0" class="article-tags">
          <span class="tag-label"><i class="fas fa-tags"></i> Từ khóa:</span>
          <span v-for="t in post.tagsList" :key="t" class="tag-chip">#{{ t }}</span>
        </div>

        <!-- Conversion CTA Box -->
        <section class="article-cta-box">
          <div class="cta-text">
            <h3>Trải nghiệm phần mềm quản lý bán hàng KiotViet miễn phí ngay hôm nay</h3>
            <p>
              {{ siteContact.priceNote }}. Tư vấn cài đặt &amp; hỗ trợ trực tiếp 24/24 bởi
              <strong>{{ siteContact.fullName }} ({{ siteContact.brandName }})</strong>.
            </p>
          </div>
          <div class="cta-buttons">
            <a
              :href="siteContact.trialLink"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-cta-green"
            >
              <i class="fas fa-gift"></i> Đăng ký dùng thử miễn phí
            </a>
            <a :href="`tel:${siteContact.phoneRaw}`" class="btn-cta-blue">
              <i class="fas fa-phone-alt"></i> Gọi {{ siteContact.phoneDisplay }}
            </a>
          </div>
        </section>

        <!-- FAQ Accordion (Synced 100% with FAQPage JSON-LD) -->
        <section v-if="post.FAQ_Items.length > 0" class="faq-section">
          <h2>Câu hỏi thường gặp</h2>
          <div class="faq-list">
            <div
              v-for="(faq, idx) in post.FAQ_Items"
              :key="idx"
              class="faq-item"
              :class="{ open: openFaqIndex === idx }"
            >
              <button type="button" class="faq-q" @click="toggleFaq(idx)">
                <span>{{ faq.q }}</span>
                <i :class="openFaqIndex === idx ? 'fas fa-minus' : 'fas fa-plus'"></i>
              </button>
              <div v-show="openFaqIndex === idx" class="faq-a">
                <p>{{ faq.a }}</p>
              </div>
            </div>
          </div>
        </section>

        <!-- References / Outbound Citations -->
        <section v-if="post.referencesList.length > 0" class="refs-section">
          <h2>Nguồn tham khảo &amp; Tài liệu đối chiếu</h2>
          <ol class="refs-list">
            <li v-for="(refItem, i) in post.referencesList" :key="i">
              <a
                v-if="refItem.url"
                :href="refItem.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ refItem.label }} <i class="fas fa-external-link-alt"></i>
              </a>
              <span v-else>{{ refItem.label }}</span>
            </li>
          </ol>
        </section>

        <!-- Author E-E-A-T Card -->
        <section class="author-box">
          <div class="author-avatar">
            <img v-if="post.Author_Avatar" :src="post.Author_Avatar" :alt="post.Author" />
            <span v-else>{{ (post.Author || 'D').slice(0, 1).toUpperCase() }}</span>
          </div>
          <div class="author-info">
            <span class="author-kicker">Tác giả &amp; Chuyên gia biên tập (E-E-A-T)</span>
            <h3>{{ post.Author }}</h3>
            <p v-if="post.Author_Role" class="author-role">{{ post.Author_Role }}</p>
            <p v-if="post.Author_Bio" class="author-bio">{{ post.Author_Bio }}</p>
          </div>
        </section>

        <!-- Related Posts -->
        <section v-if="relatedPosts.length > 0" class="related-section">
          <h2>Bài viết liên quan</h2>
          <div class="related-grid">
            <RouterLink
              v-for="rp in relatedPosts"
              :key="rp.ID || rp.Slug"
              :to="`/blog/${rp.Slug}`"
              class="related-card"
            >
              <div class="related-thumb">
                <img
                  :src="rp.Featured_Image || '/sections/sec-1.jpg'"
                  :alt="rp.Featured_Alt || rp.Title"
                  loading="lazy"
                />
              </div>
              <div class="related-body">
                <h3>{{ rp.Title }}</h3>
                <span>{{ formatDateVi(rp.Published_at || rp.Updated_at) }}</span>
              </div>
            </RouterLink>
          </div>
        </section>
      </article>

      <!-- RIGHT SIDEBAR (FEATURED POSTS + KIOTVIET SOLUTIONS CTA + SILO CATEGORIES + STICKY MINI TOC + STICKY CTA) -->
      <aside v-if="hasSidebar" class="blog-right-sidebar" aria-label="Bài viết nổi bật và giải pháp KiotViet">
        <!-- 1. FEATURED POSTS (scrolling layer unless promoted to sticky fallback) -->
        <section v-if="sidebarFeatured.visible && stickyFallbackBlock !== 'featured'" class="brs-card">
          <h2 class="brs-heading">{{ sidebarFeatured.title }}</h2>
          <ul class="brs-featured-list">
            <li v-for="(fp, idx) in sidebarFeatured.items" :key="'brs-f-' + (fp.ID || fp.Slug)">
              <RouterLink :to="`/blog/${fp.Slug}`" class="brs-featured-link">
                <div class="brs-featured-thumb">
                  <img
                    v-if="fp.Featured_Image"
                    :src="fp.Featured_Image"
                    :alt="fp.Featured_Alt || fp.Title"
                    loading="lazy"
                  />
                  <span v-else>{{ String(idx + 1).padStart(2, '0') }}</span>
                </div>
                <div class="brs-featured-meta">
                  <span class="brs-featured-title">{{ fp.Title }}</span>
                  <span v-if="fp.Category_Name" class="brs-featured-cat">{{ fp.Category_Name }}</span>
                </div>
              </RouterLink>
            </li>
          </ul>
        </section>

        <!-- 2. KIOTVIET SOLUTIONS + TRIAL CTA (scrolling layer unless promoted to sticky fallback) -->
        <section v-if="effectiveSidebar.showcase.visible && stickyFallbackBlock !== 'showcase'" class="brs-card">
          <h2 class="brs-heading">{{ effectiveSidebar.showcase.title }}</h2>
          <ul v-if="sidebarSolutions.length" class="brs-solution-list">
            <li v-for="item in sidebarSolutions" :key="'brs-sh-' + item.key">
              <RouterLink :to="item.path" class="brs-solution-link">
                <div class="brs-solution-left">
                  <img
                    v-if="item.thumb"
                    :src="item.thumb"
                    :alt="item.label"
                    class="brs-solution-thumb"
                    loading="lazy"
                  />
                  <span>{{ item.label }}</span>
                </div>
                <i class="fas fa-chevron-right"></i>
              </RouterLink>
            </li>
          </ul>
          <a
            :href="siteContact.trialLink"
            target="_blank"
            rel="noopener noreferrer"
            class="brs-cta-btn"
          >
            <i class="fas fa-gift"></i>
            <span>{{ effectiveSidebar.showcase.ctaText }}</span>
            <i class="fas fa-arrow-right"></i>
          </a>
          <p v-if="effectiveSidebar.showcase.ctaSub" class="brs-cta-sub">
            {{ effectiveSidebar.showcase.ctaSub }}
          </p>
        </section>

        <!-- 3. BLOG CATEGORIES (SILO) (scrolling layer unless promoted to sticky fallback) -->
        <section
          v-if="effectiveSidebar.categories.visible && sidebarBlogCategories.length && stickyFallbackBlock !== 'categories'"
          class="brs-card"
        >
          <h2 class="brs-heading">{{ effectiveSidebar.categories.title }}</h2>
          <ul class="brs-cat-list">
            <li v-for="cat in sidebarBlogCategories" :key="'brs-c-' + cat.Slug">
              <RouterLink
                :to="`/blog/danh-muc/${encodeURIComponent(cat.Slug)}`"
                class="brs-cat-link"
                :class="{ active: post.Category_Slug === cat.Slug }"
              >
                <span>{{ cat.Name }}</span>
                <span class="brs-cat-count">{{ cat.count }}</span>
              </RouterLink>
            </li>
          </ul>
        </section>

        <!-- 4. STICKY UNIT: MINI TOC + CUSTOM STICKY CTA CARD (OR AUTO-FALLBACK SO SIDEBAR NEVER GOES EMPTY) -->
        <div class="brs-sticky-group">
          <template v-if="stickyFallbackBlock === 'default'">
            <nav
              v-if="showMiniTocWidget"
              class="brs-card brs-mini-toc"
              :aria-label="effectiveSidebar.miniToc.title"
            >
              <div class="brs-mtoc-head">
                <h2 class="brs-heading is-compact">{{ effectiveSidebar.miniToc.title }}</h2>
                <span class="brs-progress-pill">{{ readProgress }}%</span>
              </div>
              <div class="brs-progress-track" aria-hidden="true">
                <div class="brs-progress-fill" :style="{ width: `${readProgress}%` }"></div>
              </div>
              <ol class="brs-mtoc-list">
                <li
                  v-for="item in rendered.tocItems"
                  :key="'brs-t-' + item.id"
                  :class="[`lvl-${item.level}`, { active: activeTocId === item.id }]"
                >
                  <a :href="`#${item.id}`" @click.prevent="scrollToHeading(item.id)">
                    <span class="brs-mtoc-num">{{ item.number }}.</span>
                    <span>{{ item.text }}</span>
                  </a>
                </li>
              </ol>
            </nav>

            <!-- 5. CUSTOMIZABLE STICKY CONVERSION CTA CARD -->
            <section v-if="showStickyCtaCard" class="brs-card brs-sticky-cta-card">
              <div class="brs-scta-badge">
                <i class="fas fa-bolt"></i>
                <span>{{ siteContact.brandName }} · Hỗ trợ 24/24</span>
              </div>
              <h3 class="brs-scta-title">{{ effectiveSidebar.stickyCta.title }}</h3>
              <p v-if="effectiveSidebar.stickyCta.desc" class="brs-scta-desc">
                {{ effectiveSidebar.stickyCta.desc }}
              </p>
              <div class="brs-scta-actions">
                <RouterLink
                  v-if="isStickyPrimaryInternal"
                  :to="stickyPrimaryUrl"
                  class="brs-cta-btn"
                >
                  <i class="fas fa-gift"></i>
                  <span>{{ effectiveSidebar.stickyCta.btnText }}</span>
                  <i class="fas fa-arrow-right"></i>
                </RouterLink>
                <a
                  v-else
                  :href="stickyPrimaryUrl"
                  :target="/^https?:\/\//i.test(stickyPrimaryUrl) ? '_blank' : undefined"
                  :rel="/^https?:\/\//i.test(stickyPrimaryUrl) ? 'noopener noreferrer' : undefined"
                  class="brs-cta-btn"
                >
                  <i class="fas fa-gift"></i>
                  <span>{{ effectiveSidebar.stickyCta.btnText }}</span>
                  <i class="fas fa-arrow-right"></i>
                </a>

                <template v-if="effectiveSidebar.stickyCta.secondaryText">
                  <RouterLink
                    v-if="isStickySecondaryInternal"
                    :to="stickySecondaryUrl"
                    class="brs-scta-sec-btn"
                  >
                    <i class="fas fa-headset"></i>
                    <span>{{ effectiveSidebar.stickyCta.secondaryText }}</span>
                  </RouterLink>
                  <a
                    v-else
                    :href="stickySecondaryUrl"
                    :target="/^https?:\/\//i.test(stickySecondaryUrl) ? '_blank' : undefined"
                    :rel="/^https?:\/\//i.test(stickySecondaryUrl) ? 'noopener noreferrer' : undefined"
                    class="brs-scta-sec-btn"
                  >
                    <i class="fas fa-phone-alt"></i>
                    <span>{{ effectiveSidebar.stickyCta.secondaryText }}</span>
                  </a>
                </template>
              </div>
            </section>
          </template>

          <section v-else-if="stickyFallbackBlock === 'showcase'" class="brs-card">
            <h2 class="brs-heading">{{ effectiveSidebar.showcase.title }}</h2>
            <ul v-if="sidebarSolutions.length" class="brs-solution-list">
              <li v-for="item in sidebarSolutions" :key="'brs-shs-' + item.key">
                <RouterLink :to="item.path" class="brs-solution-link">
                  <div class="brs-solution-left">
                    <img
                      v-if="item.thumb"
                      :src="item.thumb"
                      :alt="item.label"
                      class="brs-solution-thumb"
                      loading="lazy"
                    />
                    <span>{{ item.label }}</span>
                  </div>
                  <i class="fas fa-chevron-right"></i>
                </RouterLink>
              </li>
            </ul>
            <a
              :href="siteContact.trialLink"
              target="_blank"
              rel="noopener noreferrer"
              class="brs-cta-btn"
            >
              <i class="fas fa-gift"></i>
              <span>{{ effectiveSidebar.showcase.ctaText }}</span>
              <i class="fas fa-arrow-right"></i>
            </a>
            <p v-if="effectiveSidebar.showcase.ctaSub" class="brs-cta-sub">
              {{ effectiveSidebar.showcase.ctaSub }}
            </p>
          </section>

          <section v-else-if="stickyFallbackBlock === 'featured'" class="brs-card">
            <h2 class="brs-heading">{{ sidebarFeatured.title }}</h2>
            <ul class="brs-featured-list">
              <li v-for="(fp, idx) in sidebarFeatured.items" :key="'brs-fs-' + (fp.ID || fp.Slug)">
                <RouterLink :to="`/blog/${fp.Slug}`" class="brs-featured-link">
                  <div class="brs-featured-thumb">
                    <img
                      v-if="fp.Featured_Image"
                      :src="fp.Featured_Image"
                      :alt="fp.Featured_Alt || fp.Title"
                      loading="lazy"
                    />
                    <span v-else>{{ String(idx + 1).padStart(2, '0') }}</span>
                  </div>
                  <div class="brs-featured-meta">
                    <span class="brs-featured-title">{{ fp.Title }}</span>
                    <span v-if="fp.Category_Name" class="brs-featured-cat">{{ fp.Category_Name }}</span>
                  </div>
                </RouterLink>
              </li>
            </ul>
          </section>

          <section v-else-if="stickyFallbackBlock === 'categories'" class="brs-card">
            <h2 class="brs-heading">{{ effectiveSidebar.categories.title }}</h2>
            <ul class="brs-cat-list">
              <li v-for="cat in sidebarBlogCategories" :key="'brs-cs-' + cat.Slug">
                <RouterLink
                  :to="`/blog/danh-muc/${encodeURIComponent(cat.Slug)}`"
                  class="brs-cat-link"
                  :class="{ active: post.Category_Slug === cat.Slug }"
                >
                  <span>{{ cat.Name }}</span>
                  <span class="brs-cat-count">{{ cat.count }}</span>
                </RouterLink>
              </li>
            </ul>
          </section>
        </div>
      </aside>
      </div>

      <div v-else class="not-found-box">
        <h1>Không tìm thấy bài viết</h1>
        <p>Bài viết có thể đã bị ẩn hoặc đường dẫn không còn tồn tại.</p>
        <RouterLink to="/blog" class="btn-cta-blue">Quay lại danh sách Blog</RouterLink>
      </div>
    </div>
  </main>

  <SiteFooter />
  <FloatingActions />
</template>

<style scoped>
.blog-detail-page {
  flex: 1;
  background: #f8fafc;
  padding: 2rem 0 4rem;
}

.blog-detail-container {
  max-width: 920px;
}

.blog-detail-container.has-sidebar {
  max-width: 1180px;
}

.blog-detail-grid {
  display: block;
}

.blog-detail-grid.has-sidebar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 28px;
  align-items: stretch;
}

.article-shell {
  min-width: 0;
  align-self: start;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 2.25rem 2.5rem;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
}

.toc-header-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.toc-count-pill {
  font-size: 0.76rem;
  font-weight: 800;
  padding: 2px 9px;
  border-radius: 999px;
  background: #e0f2fe;
  color: var(--kv-blue, #0050b3);
}

/* RIGHT SIDEBAR */
.blog-right-sidebar {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.brs-sticky-group {
  position: sticky;
  top: 84px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.brs-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 18px;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.035);
}

.brs-heading {
  margin: 0 0 14px;
  padding-bottom: 9px;
  font-size: 0.84rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #0f172a;
  position: relative;
}

.brs-heading::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: 0;
  width: 34px;
  height: 2.5px;
  border-radius: 999px;
  background: var(--kv-blue, #0050b3);
}

.brs-heading.is-compact {
  margin-bottom: 0;
  padding-bottom: 0;
}

.brs-heading.is-compact::after {
  display: none;
}

.brs-featured-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.brs-featured-link {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;
  text-decoration: none;
  color: inherit;
}

.brs-featured-list li:last-child .brs-featured-link {
  padding-bottom: 0;
  border-bottom: none;
}

.brs-featured-thumb {
  width: 66px;
  height: 46px;
  border-radius: 8px;
  overflow: hidden;
  background: #eff6ff;
  border: 1px solid #dbeafe;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--kv-blue, #0050b3);
}

.brs-featured-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.brs-featured-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.brs-featured-title {
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.4;
  color: #0f172a;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.15s;
}

.brs-featured-link:hover .brs-featured-title {
  color: var(--kv-blue, #0050b3);
}

.brs-featured-cat {
  font-size: 0.74rem;
  color: #64748b;
}

.brs-solution-list {
  list-style: none;
  margin: 0 0 14px;
  padding: 0;
}

.brs-solution-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 2px;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.85rem;
  font-weight: 600;
  color: #1e293b;
  text-decoration: none;
  transition: color 0.15s;
}

.brs-solution-list li:last-child .brs-solution-link {
  border-bottom: none;
}

.brs-solution-link:hover {
  color: var(--kv-blue, #0050b3);
}

.brs-solution-link i {
  font-size: 0.7rem;
  color: #94a3b8;
  flex-shrink: 0;
}

.brs-solution-left {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  flex: 1;
}

.brs-solution-left span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brs-solution-thumb {
  width: 34px;
  height: 26px;
  border-radius: 5px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid #e2e8f0;
}

.brs-cta-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 11px 14px;
  border-radius: 999px;
  background: #00a65a;
  color: #fff;
  font-size: 0.88rem;
  font-weight: 800;
  text-decoration: none;
  box-shadow: 0 6px 14px rgba(0, 166, 90, 0.24);
  transition: transform 0.15s ease, background 0.15s ease;
}

.brs-cta-btn:hover {
  background: #008d4c;
  transform: translateY(-1px);
}

.brs-cta-sub {
  margin: 8px 0 0;
  text-align: center;
  font-size: 0.76rem;
  color: #64748b;
}

.brs-cat-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.brs-cat-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #334155;
  text-decoration: none;
  background: #f8fafc;
  transition: background 0.15s, color 0.15s;
}

.brs-cat-link:hover,
.brs-cat-link.active {
  background: #eff6ff;
  color: var(--kv-blue, #0050b3);
}

.brs-cat-count {
  font-size: 0.74rem;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 999px;
  background: #fff;
  color: #64748b;
  border: 1px solid #e2e8f0;
}

.brs-cat-link.active .brs-cat-count {
  background: var(--kv-blue, #0050b3);
  color: #fff;
  border-color: var(--kv-blue, #0050b3);
}

.brs-mini-toc {
  border-left: 3px solid var(--kv-blue, #0050b3);
}

.brs-mtoc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.brs-progress-pill {
  font-size: 0.72rem;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 999px;
  background: #eff6ff;
  color: var(--kv-blue, #0050b3);
}

.brs-progress-track {
  height: 3.5px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
  margin-bottom: 10px;
}

.brs-progress-fill {
  height: 100%;
  background: var(--kv-blue, #0050b3);
  transition: width 0.15s ease;
}

.brs-mtoc-list {
  list-style: none;
  margin: 0;
  padding: 0 6px 0 0;
  max-height: min(260px, calc(100vh - 380px));
  min-height: 96px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
  color-scheme: light;
}

@supports not selector(::-webkit-scrollbar) {
  .brs-mtoc-list {
    scrollbar-width: thin;
    scrollbar-color: rgba(0, 80, 179, 0.28) transparent;
  }
}

.brs-mtoc-list::-webkit-scrollbar {
  width: 4px;
}

.brs-mtoc-list::-webkit-scrollbar-track {
  background: transparent;
}

.brs-mtoc-list::-webkit-scrollbar-thumb {
  background: rgba(0, 80, 179, 0.24);
  border-radius: 999px;
}

.brs-mtoc-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 80, 179, 0.48);
}

.brs-mtoc-list::-webkit-scrollbar-button {
  display: none;
}

.brs-mtoc-list li a {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 7px;
  font-size: 0.81rem;
  line-height: 1.4;
  color: #475569;
  text-decoration: none;
  border-left: 2px solid transparent;
  transition: background 0.15s, color 0.15s;
}

.brs-mtoc-list li.lvl-3 a {
  padding-left: 18px;
  font-size: 0.78rem;
}

.brs-mtoc-list li.lvl-4 a {
  padding-left: 28px;
  font-size: 0.76rem;
}

.brs-mtoc-list li a:hover {
  color: var(--kv-blue, #0050b3);
  background: #f8fafc;
}

.brs-mtoc-list li.active a {
  background: #eff6ff;
  color: var(--kv-blue, #0050b3);
  font-weight: 700;
  border-left-color: var(--kv-blue, #0050b3);
}

.brs-mtoc-num {
  font-weight: 800;
  color: var(--kv-blue, #0050b3);
  flex-shrink: 0;
}

.brs-sticky-cta-card {
  background: linear-gradient(160deg, #eff6ff 0%, #ffffff 62%, #ecfdf5 100%);
  border: 1px solid #bfdbfe;
  box-shadow: 0 8px 22px rgba(0, 80, 179, 0.08);
}

.brs-scta-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  font-weight: 800;
  color: var(--kv-blue, #0050b3);
  background: #dbeafe;
  padding: 3px 9px;
  border-radius: 999px;
  margin-bottom: 9px;
}

.brs-scta-title {
  margin: 0 0 6px;
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.35;
  color: #0f172a;
}

.brs-scta-desc {
  margin: 0 0 13px;
  font-size: 0.82rem;
  line-height: 1.48;
  color: #475569;
}

.brs-scta-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.brs-scta-sec-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  padding: 9px 12px;
  border-radius: 999px;
  border: 1.5px solid #93c5fd;
  background: #fff;
  color: var(--kv-blue, #0050b3);
  font-size: 0.83rem;
  font-weight: 700;
  text-decoration: none;
  transition: background 0.15s, border-color 0.15s;
}

.brs-scta-sec-btn:hover {
  background: #eff6ff;
  border-color: var(--kv-blue, #0050b3);
}

.breadcrumb {
  display: flex;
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

.article-cat-badge {
  display: inline-block;
  background: #e0f2fe;
  color: var(--kv-blue);
  font-size: 0.8rem;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 999px;
  margin-bottom: 0.75rem;
}

.article-header h1 {
  font-size: 2rem;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.3;
  margin-bottom: 0.9rem;
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  font-size: 0.88rem;
  color: #64748b;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid #e2e8f0;
  margin-bottom: 1.5rem;
}

.featured-figure {
  margin: 0 0 1.75rem;
  border-radius: 16px;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  background: #f1f5f9;
}

.featured-figure img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.toc-box {
  background: #f8fbff;
  border: 1px solid #bfdbfe;
  border-radius: 14px;
  margin-bottom: 2rem;
  overflow: hidden;
}

.toc-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.9rem 1.2rem;
  background: transparent;
  border: none;
  cursor: pointer;
  font-weight: 700;
  font-size: 0.98rem;
  color: var(--kv-blue);
}

.toc-list {
  list-style: none;
  padding: 0 1.2rem 1rem;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.toc-list a {
  color: #1e293b;
  font-size: 0.92rem;
  line-height: 1.5;
}

.toc-list a:hover {
  color: var(--kv-blue);
  text-decoration: underline;
}

.toc-num {
  color: var(--kv-blue);
  font-weight: 700;
  margin-right: 4px;
}

.toc-lvl-3 {
  padding-left: 1.2rem;
}

.toc-lvl-4 {
  padding-left: 2.2rem;
}

/* Rich HTML body typography */
.article-content {
  font-size: 1.03rem;
  line-height: 1.8;
  color: #1e293b;
}

.article-content :deep(h2) {
  font-size: 1.48rem;
  font-weight: 800;
  color: var(--kv-blue);
  margin: 2rem 0 0.85rem;
  line-height: 1.35;
  scroll-margin-top: 96px;
}

.article-content :deep(h3) {
  font-size: 1.2rem;
  font-weight: 700;
  color: #0f172a;
  margin: 1.5rem 0 0.65rem;
  scroll-margin-top: 96px;
}

.article-content :deep(p) {
  margin-bottom: 1rem;
}

.article-content :deep(ul),
.article-content :deep(ol) {
  margin: 0.75rem 0 1.2rem 1.4rem;
  list-style: revert;
}

.article-content :deep(li) {
  margin-bottom: 0.45rem;
}

.article-content :deep(blockquote) {
  margin: 1.4rem 0;
  padding: 1rem 1.25rem;
  background: #f0fdf4;
  border-left: 4px solid var(--kv-green);
  border-radius: 0 12px 12px 0;
  color: #14532d;
}

.article-content :deep(a) {
  color: var(--kv-blue);
  font-weight: 600;
  text-decoration: underline;
}

.article-content :deep(.blog-table-scroll) {
  width: 100%;
  overflow-x: auto;
  margin: 1.4rem 0;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.article-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  min-width: 520px;
  font-size: 0.93rem;
}

.article-content :deep(th) {
  background: #eff6ff;
  color: var(--kv-blue);
  font-weight: 700;
  text-align: left;
  padding: 10px 14px;
  border-bottom: 1px solid #cbd5e1;
}

.article-content :deep(td) {
  padding: 10px 14px;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
}

.article-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 12px;
  margin: 1rem 0;
}

.article-content :deep(.blog-figure) {
  margin: 1.5rem 0;
  text-align: center;
}

.article-content :deep(.blog-figcaption) {
  font-size: 0.85rem;
  color: #64748b;
  margin-top: 0.4rem;
}

.article-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 2rem;
  padding-top: 1.25rem;
  border-top: 1px solid #e2e8f0;
}

.tag-label {
  font-size: 0.88rem;
  font-weight: 700;
  color: #475569;
}

.tag-chip {
  background: #f1f5f9;
  color: #334155;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.82rem;
}

.article-cta-box {
  margin-top: 2rem;
  padding: 1.5rem 1.75rem;
  border-radius: 16px;
  background: linear-gradient(135deg, #eff6ff 0%, #ecfdf5 100%);
  border: 1px solid #bfdbfe;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.article-cta-box h3 {
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--kv-blue);
}

.article-cta-box p {
  color: #334155;
  font-size: 0.95rem;
}

.cta-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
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

.btn-cta-blue {
  background: var(--kv-blue);
  color: #fff;
  padding: 10px 20px;
  border-radius: 999px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.faq-section,
.refs-section,
.related-section {
  margin-top: 2.25rem;
}

.faq-section h2,
.refs-section h2,
.related-section h2 {
  font-size: 1.35rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 1rem;
}

.faq-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.faq-item {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
}

.faq-q {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 1rem 1.15rem;
  background: #f8fafc;
  border: none;
  text-align: left;
  font-weight: 700;
  font-size: 0.96rem;
  color: #0f172a;
  cursor: pointer;
}

.faq-a {
  padding: 0.95rem 1.15rem;
  font-size: 0.94rem;
  color: #334155;
  line-height: 1.65;
  border-top: 1px solid #e2e8f0;
}

.refs-list {
  margin-left: 1.25rem;
  list-style: decimal;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.9rem;
}

.refs-list a {
  color: var(--kv-blue);
  text-decoration: underline;
}

.author-box {
  margin-top: 2.25rem;
  padding: 1.35rem;
  border-radius: 16px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  display: flex;
  gap: 1rem;
  align-items: flex-start;
}

.author-avatar {
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: var(--kv-blue);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
  font-weight: 800;
  flex-shrink: 0;
  overflow: hidden;
}

.author-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.author-kicker {
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--kv-green);
  text-transform: uppercase;
}

.author-info h3 {
  font-size: 1.08rem;
  font-weight: 800;
  color: #0f172a;
}

.author-role {
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--kv-blue);
  margin-bottom: 0.35rem;
}

.author-bio {
  font-size: 0.9rem;
  color: #475569;
  line-height: 1.6;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.related-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  display: flex;
  flex-direction: column;
}

.related-thumb {
  aspect-ratio: 16 / 9;
  background: #e2e8f0;
}

.related-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.related-body {
  padding: 0.85rem;
}

.related-body h3 {
  font-size: 0.92rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.4;
  margin-bottom: 0.35rem;
}

.related-body span {
  font-size: 0.78rem;
  color: #64748b;
}

.not-found-box {
  background: #fff;
  border-radius: 16px;
  padding: 3rem 1.5rem;
  text-align: center;
  border: 1px solid #e2e8f0;
}

.not-found-box h1 {
  font-size: 1.6rem;
  color: #0f172a;
  margin-bottom: 0.5rem;
}

.not-found-box p {
  color: #64748b;
  margin-bottom: 1.25rem;
}

.detail-loading {
  background: #fff;
  border-radius: 20px;
  padding: 2rem;
}
.sk-title { height: 34px; width: 70%; background: #e2e8f0; border-radius: 8px; margin-bottom: 1rem; }
.sk-cover { height: 260px; background: #e2e8f0; border-radius: 12px; margin-bottom: 1.25rem; }
.sk-line { height: 16px; background: #f1f5f9; border-radius: 6px; margin-bottom: 10px; }

@media (max-width: 1060px) {
  .blog-detail-grid.has-sidebar {
    grid-template-columns: 1fr;
  }
  .brs-sticky-group {
    position: static;
  }
  .brs-mini-toc {
    display: none;
  }
}

@media (max-width: 768px) {
  .article-shell {
    padding: 1.35rem 1.15rem;
    border-radius: 14px;
  }
  .article-header h1 {
    font-size: 1.48rem;
  }
  .related-grid {
    grid-template-columns: 1fr;
  }
  .author-box {
    flex-direction: column;
  }
}
</style>
