<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import { KIOTVIET_INDUSTRIES, INDUSTRIES_FAQS } from '@/utils/kiotvietCatalog.js'
import { buildIndustriesJsonLd } from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const { siteContact } = useSiteContact()
const activeGroupKey = ref<string>('all')
const openFaq = ref<number | null>(0)

const visibleGroups = computed(() => {
  if (activeGroupKey.value === 'all') return KIOTVIET_INDUSTRIES
  return KIOTVIET_INDUSTRIES.filter((g) => g.key === activeGroupKey.value)
})

const totalSubIndustries = computed(() =>
  KIOTVIET_INDUSTRIES.reduce((acc, g) => acc + g.subIndustries.length, 0),
)

function toggleFaq(idx: number) {
  openFaq.value = openFaq.value === idx ? null : idx
}

watchEffect(() => {
  const c = siteContact.value
  const origin = resolveSiteOrigin(
    c,
    typeof window !== 'undefined' ? window.location.origin : 'https://dakv88.workers.dev',
  )
  applyPageSeo({
    title: `Giải Pháp Phần Mềm KiotViet Theo Ngành Hàng | ${c.brandName}`,
    description:
      'Khám phá giải pháp phần mềm quản lý bán hàng KiotViet chuyên biệt cho 4 nhóm ngành (32 lĩnh vực): Bán buôn – Bán lẻ, Ăn uống F&B, Sức khỏe – Làm đẹp và Khách sạn – Lưu trú.',
    keywords:
      'ngành hàng kiotviet, phần mềm kiotviet bán lẻ, kiotviet fnb nhà hàng cafe, kiotviet spa salon, kiotviet khách sạn homestay',
    canonical: `${origin}/nganh-hang`,
    ogType: 'website',
    ogImage: c.shareImage,
    jsonLd: buildIndustriesJsonLd(c, INDUSTRIES_FAQS, origin),
  })
})
</script>

<template>
  <SiteHeader />

  <main class="industries-page">
    <!-- Hero -->
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Trang chủ</RouterLink>
          <span>/</span>
          <span class="current">Ngành hàng KiotViet</span>
        </nav>

        <span class="hero-kicker">
          <i class="fas fa-th-large"></i> 4 Nhóm giải pháp · {{ totalSubIndustries }} lĩnh vực chuyên sâu
        </span>
        <h1>Phần Mềm Quản Lý Bán Hàng KiotViet Theo Từng Ngành Hàng</h1>
        <p class="hero-desc">
          Mỗi lĩnh vực kinh doanh có quy trình bán hàng, quản lý kho và chăm sóc khách hàng riêng. KiotViet thiết kế giao diện &amp; tính năng may đo riêng cho từng ngành, được <strong>{{ siteContact.fullName }} ({{ siteContact.brandName }})</strong> hỗ trợ tư vấn và cài đặt 1-1.
        </p>

        <div class="filter-bar">
          <button
            type="button"
            class="filter-btn"
            :class="{ active: activeGroupKey === 'all' }"
            @click="activeGroupKey = 'all'"
          >
            Tất cả 4 nhóm ngành ({{ totalSubIndustries }})
          </button>
          <button
            v-for="g in KIOTVIET_INDUSTRIES"
            :key="g.key"
            type="button"
            class="filter-btn"
            :class="{ active: activeGroupKey === g.key }"
            @click="activeGroupKey = g.key"
          >
            <i :class="g.icon"></i> {{ g.shortLabel }}
          </button>
        </div>
      </div>
    </section>

    <!-- Industry Group Sections -->
    <section class="groups-section">
      <div class="container groups-stack">
        <article
          v-for="group in visibleGroups"
          :key="group.key"
          :id="group.key"
          class="group-card"
        >
          <div class="group-header">
            <div class="group-title-wrap">
              <div class="group-icon" :style="{ backgroundColor: `${group.accent}15`, color: group.accent }">
                <i :class="group.icon"></i>
              </div>
              <div>
                <h2>{{ group.title }}</h2>
                <p class="group-tagline">{{ group.tagline }}</p>
              </div>
            </div>
            <div class="group-header-actions">
              <RouterLink :to="`/phi-dich-vu?tab=${group.key}`" class="btn-fee-link">
                Xem phí dịch vụ <i class="fas fa-arrow-right"></i>
              </RouterLink>
              <a
                :href="siteContact.trialLink"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-try-sm"
              >
                <i class="fas fa-gift"></i> Dùng thử
              </a>
            </div>
          </div>

          <p class="group-summary">{{ group.summary }}</p>

          <!-- Sub-industries chip grid -->
          <div class="sub-block">
            <h3>Các lĩnh vực hỗ trợ ({{ group.subIndustries.length }} ngành):</h3>
            <div class="sub-grid">
              <a
                v-for="sub in group.subIndustries"
                :key="sub.name"
                :href="siteContact.trialLink"
                target="_blank"
                rel="noopener noreferrer"
                class="sub-chip"
                :title="`Dùng thử KiotViet ngành ${sub.name}`"
              >
                <i :class="sub.icon" :style="{ color: group.accent }"></i>
                <span>{{ sub.name }}</span>
              </a>
            </div>
          </div>

          <!-- Key capabilities -->
          <div class="highlights-block">
            <h3>Tính năng chuyên biệt nổi bật:</h3>
            <ul>
              <li v-for="hl in group.highlights" :key="hl">
                <i class="fas fa-check-circle"></i>
                <span>{{ hl }}</span>
              </li>
            </ul>
          </div>
        </article>
      </div>
    </section>

    <!-- Shared Ecosystem Banner -->
    <section class="eco-section">
      <div class="container">
        <div class="eco-head">
          <h2>Hệ sinh thái mở rộng dùng chung cho mọi ngành hàng</h2>
          <p>Đồng bộ toàn bộ vận hành bán hàng, tài chính, thuế và nhân sự trên một nền tảng duy nhất.</p>
        </div>
        <div class="eco-grid">
          <div class="eco-item">
            <i class="fas fa-file-invoice"></i>
            <h3>Kế toán &amp; Hóa đơn điện tử</h3>
            <p>Miễn phí phần mềm kế toán hộ kinh doanh, Chữ ký số và 5.000 – 50.000 Hóa đơn điện tử/năm.</p>
          </div>
          <div class="eco-item">
            <i class="fas fa-shopping-cart"></i>
            <h3>Bán hàng Online Đa kênh</h3>
            <p>Đồng bộ Shopee, Lazada, TikTok Shop, Facebook, Zalo, ShopeeFood, GrabFood và 100+ kênh OTA.</p>
          </div>
          <div class="eco-item">
            <i class="fas fa-qrcode"></i>
            <h3>Thanh toán QR &amp; Vay vốn</h3>
            <p>Tích hợp Napas VietQR báo nhận tiền tức thì, Visa/MasterCard và giải pháp tài chính kinh doanh.</p>
          </div>
          <div class="eco-item">
            <i class="fas fa-user-clock"></i>
            <h3>Chấm công, Lương &amp; Hoa hồng</h3>
            <p>Quản lý ca làm việc, bảng chấm công, tự động tính lương và hoa hồng cho nhân viên từng chi nhánh.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ + CTA -->
    <section class="faq-section">
      <div class="container faq-container">
        <h2 class="faq-title">Câu hỏi thường gặp về ngành hàng KiotViet</h2>
        <div class="faq-list">
          <div v-for="(faq, idx) in INDUSTRIES_FAQS" :key="faq.q" class="faq-item">
            <button type="button" class="faq-q" @click="toggleFaq(idx)">
              <span>{{ faq.q }}</span>
              <i :class="openFaq === idx ? 'fas fa-minus' : 'fas fa-plus'"></i>
            </button>
            <div v-show="openFaq === idx" class="faq-a">
              <p>{{ faq.a }}</p>
            </div>
          </div>
        </div>

        <div class="bottom-cta">
          <div>
            <h3>Muốn xem demo trực tiếp giao diện đúng ngành hàng của bạn?</h3>
            <p>
              Đăng ký dùng thử miễn phí hoặc gọi <strong>{{ siteContact.phoneDisplay }}</strong> để {{ siteContact.fullName }} cài mẫu sẵn theo đúng mặt hàng cửa hàng bạn đang kinh doanh.
            </p>
          </div>
          <div class="cta-actions">
            <a :href="siteContact.trialLink" target="_blank" rel="noopener noreferrer" class="btn-cta-green">
              <i class="fas fa-gift"></i> Dùng thử miễn phí
            </a>
            <RouterLink to="/phi-dich-vu" class="btn-cta-outline">
              Xem bảng phí dịch vụ
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  </main>

  <SiteFooter />
  <FloatingActions />
</template>

<style scoped>
.industries-page {
  flex: 1;
  background: #f8fafc;
}

.page-hero {
  background: linear-gradient(135deg, #eef6ff 0%, #eafcf2 100%);
  padding: 2.5rem 0 2.5rem;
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
  background: #e0f2fe;
  color: var(--kv-blue);
  font-size: 0.82rem;
  font-weight: 700;
  padding: 5px 14px;
  border-radius: 999px;
  margin-bottom: 0.8rem;
}

.page-hero h1 {
  font-size: 2.15rem;
  font-weight: 800;
  color: var(--kv-blue);
  line-height: 1.25;
  margin: 0 auto 0.8rem;
  max-width: 840px;
}

.hero-desc {
  font-size: 1rem;
  color: #475569;
  line-height: 1.65;
  max-width: 780px;
  margin: 0 auto 1.6rem;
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
  gap: 7px;
  padding: 9px 16px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
  font-weight: 700;
  font-size: 0.88rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-btn:hover {
  border-color: var(--kv-blue);
  color: var(--kv-blue);
}

.filter-btn.active {
  background: var(--kv-blue);
  border-color: var(--kv-blue);
  color: #fff;
}

.groups-section {
  padding: 3rem 0;
}

.groups-stack {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.group-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 1.85rem 2rem;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
}

.group-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.group-title-wrap {
  display: flex;
  align-items: center;
  gap: 14px;
}

.group-icon {
  width: 54px;
  height: 54px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  flex-shrink: 0;
}

.group-title-wrap h2 {
  font-size: 1.45rem;
  font-weight: 800;
  color: #0f172a;
}

.group-tagline {
  font-size: 0.92rem;
  color: #64748b;
  font-weight: 600;
}

.group-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-fee-link {
  padding: 8px 15px;
  border-radius: 999px;
  border: 1.5px solid #bfdbfe;
  background: #eff6ff;
  color: var(--kv-blue);
  font-weight: 700;
  font-size: 0.86rem;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn-try-sm {
  padding: 9px 16px;
  border-radius: 999px;
  background: var(--kv-green);
  color: #fff;
  font-weight: 700;
  font-size: 0.86rem;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.group-summary {
  color: #334155;
  font-size: 0.96rem;
  line-height: 1.65;
  margin-bottom: 1.35rem;
}

.sub-block {
  margin-bottom: 1.4rem;
}

.sub-block h3,
.highlights-block h3 {
  font-size: 0.92rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.75rem;
}

.sub-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
  gap: 10px;
}

.sub-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 13px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 0.88rem;
  font-weight: 700;
  color: #1e293b;
  transition: all 0.18s ease;
}

.sub-chip:hover {
  border-color: var(--kv-blue);
  background: #eff6ff;
  transform: translateY(-2px);
}

.highlights-block {
  padding-top: 1.15rem;
  border-top: 1px solid #f1f5f9;
}

.highlights-block ul {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 1.5rem;
}

.highlights-block li {
  display: flex;
  gap: 9px;
  align-items: flex-start;
  font-size: 0.91rem;
  color: #334155;
  line-height: 1.55;
}

.highlights-block li i {
  color: var(--kv-green);
  margin-top: 4px;
  flex-shrink: 0;
}

.eco-section {
  padding: 3.25rem 0;
  background: #ffffff;
  border-top: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
}

.eco-head {
  text-align: center;
  margin-bottom: 2rem;
}

.eco-head h2 {
  font-size: 1.6rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.4rem;
}

.eco-head p {
  color: #64748b;
}

.eco-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.25rem;
}

.eco-item {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 1.35rem;
}

.eco-item i {
  font-size: 1.5rem;
  color: var(--kv-blue);
  margin-bottom: 0.75rem;
}

.eco-item h3 {
  font-size: 1.02rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.4rem;
}

.eco-item p {
  font-size: 0.88rem;
  color: #475569;
  line-height: 1.55;
}

.faq-section {
  padding: 3.5rem 0;
}

.faq-container {
  max-width: 920px;
}

.faq-title {
  font-size: 1.55rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 1.25rem;
}

.faq-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.faq-item {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
}

.faq-q {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 1rem 1.2rem;
  background: #f8fafc;
  border: none;
  text-align: left;
  font-weight: 700;
  font-size: 0.96rem;
  color: #0f172a;
  cursor: pointer;
}

.faq-a {
  padding: 0.95rem 1.2rem;
  font-size: 0.94rem;
  color: #334155;
  line-height: 1.65;
  border-top: 1px solid #e2e8f0;
}

.bottom-cta {
  margin-top: 2.5rem;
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

.bottom-cta h3 {
  font-size: 1.2rem;
  font-weight: 800;
  margin-bottom: 0.3rem;
}

.bottom-cta p {
  color: rgba(255, 255, 255, 0.92);
  font-size: 0.94rem;
}

.cta-actions {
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

.btn-cta-outline {
  border: 1.5px solid rgba(255, 255, 255, 0.85);
  color: #fff;
  padding: 10px 18px;
  border-radius: 999px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 960px) {
  .highlights-block ul,
  .eco-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .page-hero h1 {
    font-size: 1.55rem;
  }
  .group-card {
    padding: 1.35rem 1.15rem;
  }
  .bottom-cta {
    padding: 1.35rem;
  }
}
</style>
