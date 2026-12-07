<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { fetchBlogPosts, type BlogPostRecord } from '@/services/blogApi'
import { isPostPubliclyVisible, buildAutoExcerpt, estimateReadingMinutes } from '@/utils/blogSeo.js'
import { useSiteContact } from '@/services/siteConfig'

const { siteContact } = useSiteContact()
const latestPosts = ref<BlogPostRecord[]>([])
const loading = ref(true)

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

onMounted(async () => {
  try {
    const all = await fetchBlogPosts(siteContact.value)
    latestPosts.value = all.filter(isPostPubliclyVisible).slice(0, 3)
  } catch {
    latestPosts.value = []
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="latest-blog-section">
    <div class="container">
      <div class="latest-blog-head">
        <div>
          <span class="blog-kicker">Kiến thức &amp; Cẩm nang KiotViet</span>
          <h2 class="latest-blog-title">{{ siteContact.blogSectionTitle }}</h2>
          <p class="latest-blog-sub">{{ siteContact.blogSectionDescription }}</p>
        </div>
        <RouterLink to="/blog" class="btn-view-all-blog">
          Xem tất cả bài viết <i class="fas fa-arrow-right"></i>
        </RouterLink>
      </div>

      <div v-if="!loading && latestPosts.length > 0" class="latest-blog-grid">
        <RouterLink
          v-for="post in latestPosts"
          :key="post.ID || post.Slug"
          :to="`/blog/${post.Slug}`"
          class="blog-preview-card"
        >
          <div class="blog-preview-thumb">
            <img
              :src="post.Featured_Image || '/sections/sec-1.jpg'"
              :alt="post.Featured_Alt || post.Title"
              loading="lazy"
            />
            <span v-if="post.Category_Name" class="blog-cat-pill">{{ post.Category_Name }}</span>
          </div>
          <div class="blog-preview-body">
            <h3>{{ post.Title }}</h3>
            <p>{{ post.Excerpt || buildAutoExcerpt(post.Content_HTML, 130) }}</p>
            <div class="blog-preview-meta">
              <span><i class="far fa-calendar-alt"></i> {{ formatDateVi(post.Published_at || post.Updated_at) }}</span>
              <span><i class="far fa-clock"></i> {{ estimateReadingMinutes(post.Content_HTML) }} phút đọc</span>
            </div>
          </div>
        </RouterLink>
      </div>

      <div v-else-if="!loading" class="latest-blog-empty">
        <p>Khám phá các bài viết hướng dẫn sử dụng KiotViet, tối ưu vận hành bán hàng và xuất hóa đơn điện tử mới nhất.</p>
        <RouterLink to="/blog" class="btn-view-all-blog">
          Vào trang Blog ngay <i class="fas fa-arrow-right"></i>
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.latest-blog-section {
  width: 100%;
  padding: 4rem 0;
  background: linear-gradient(180deg, #f8fbff 0%, #ffffff 100%);
  border-bottom: 1px solid rgba(0, 80, 179, 0.06);
}

.latest-blog-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1.5rem;
  margin-bottom: 2.25rem;
  flex-wrap: wrap;
}

.blog-kicker {
  display: inline-block;
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--kv-green);
  background: #e8f8ef;
  padding: 4px 12px;
  border-radius: 999px;
  margin-bottom: 0.65rem;
}

.latest-blog-title {
  font-size: 2rem;
  font-weight: 800;
  color: var(--kv-blue);
  line-height: 1.25;
  margin-bottom: 0.5rem;
}

.latest-blog-sub {
  color: #475569;
  max-width: 680px;
  line-height: 1.6;
}

.btn-view-all-blog {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--kv-blue);
  color: #fff;
  padding: 10px 20px;
  border-radius: 999px;
  font-weight: 600;
  font-size: 0.92rem;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-view-all-blog:hover {
  background: var(--kv-blue-hover);
  transform: translateY(-2px);
}

.latest-blog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
}

.blog-preview-card {
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}

.blog-preview-card:hover {
  transform: translateY(-4px);
  border-color: rgba(0, 80, 179, 0.28);
  box-shadow: 0 12px 28px rgba(0, 80, 179, 0.1);
}

.blog-preview-thumb {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #f1f5f9;
  overflow: hidden;
}

.blog-preview-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.35s ease;
}

.blog-preview-card:hover .blog-preview-thumb img {
  transform: scale(1.04);
}

.blog-cat-pill {
  position: absolute;
  top: 12px;
  left: 12px;
  background: rgba(0, 80, 179, 0.92);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
}

.blog-preview-body {
  padding: 1.15rem 1.25rem 1.3rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.blog-preview-body h3 {
  font-size: 1.06rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.4;
  margin-bottom: 0.55rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.blog-preview-body p {
  font-size: 0.9rem;
  color: #475569;
  line-height: 1.55;
  flex: 1;
  margin-bottom: 0.9rem;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.blog-preview-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  color: #64748b;
  border-top: 1px solid #f1f5f9;
  padding-top: 0.7rem;
}

.latest-blog-empty {
  background: #fff;
  border: 1px dashed #cbd5e1;
  border-radius: 16px;
  padding: 2rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  color: #475569;
}

@media (max-width: 960px) {
  .latest-blog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .latest-blog-title {
    font-size: 1.5rem;
  }
  .latest-blog-grid {
    grid-template-columns: 1fr;
  }
}
</style>
