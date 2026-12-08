<script setup lang="ts">
import { ref, computed, onMounted, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import { fetchBlogPosts, getCachedBlogPosts, type BlogPostRecord } from '@/services/blogApi'
import {
  isPostPubliclyVisible,
  renderBlogArticleHtml,
  estimateReadingMinutes,
  buildAutoExcerpt,
  buildBlogJsonLd,
  toRobotsMetaContent,
} from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const route = useRoute()
const { siteContact } = useSiteContact()

const initialPosts = getCachedBlogPosts()
const loading = ref(initialPosts.length === 0)
const allPosts = ref<BlogPostRecord[]>(initialPosts)
const tocOpen = ref(true)
const openFaqIndex = ref<number | null>(0)

const slugParam = computed(() => String(route.params.slug || '').trim())

const post = computed(() => {
  const s = slugParam.value
  if (!s) return null
  return allPosts.value.find((p) => p.Slug === s && isPostPubliclyVisible(p)) || null
})

const rendered = computed(() => {
  if (!post.value) return { html: '', tocItems: [] as Array<{ id: string; level: number; text: string; number: string }> }
  return renderBlogArticleHtml(post.value.Content_HTML, { maxLevel: post.value.TOC_Max_Level })
})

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
  const el = document.getElementById(id)
  if (!el) return
  const y = el.getBoundingClientRect().top + window.pageYOffset - 92
  window.scrollTo({ top: y, behavior: 'smooth' })
}

function toggleFaq(idx: number) {
  openFaqIndex.value = openFaqIndex.value === idx ? null : idx
}

watch(
  () => post.value?.Slug,
  () => {
    tocOpen.value = post.value ? post.value.TOC_Default_Open !== false : true
    openFaqIndex.value = 0
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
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
  if (allPosts.value.length === 0) {
    loading.value = true
  }
  try {
    allPosts.value = await fetchBlogPosts(siteContact.value)
  } catch {
    if (allPosts.value.length === 0) {
      allPosts.value = []
    }
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <SiteHeader />

  <main class="blog-detail-page">
    <div class="container blog-detail-container">
      <div v-if="loading" class="detail-loading">
        <div class="sk-title"></div>
        <div class="sk-cover"></div>
        <div class="sk-line" v-for="n in 5" :key="n"></div>
      </div>

      <article v-else-if="post" class="article-shell">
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
            <span><i class="fas fa-list-ul"></i> {{ post.TOC_Title }}</span>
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

.article-shell {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 2.25rem 2.5rem;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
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
