<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import SocialGrid from '@/components/SocialGrid.vue'
import CommunitySection from '@/components/CommunitySection.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import { buildContactPageJsonLd } from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const { siteContact } = useSiteContact()
const openFaq = ref<number | null>(0)

const contactFaqs = computed(() => [
  {
    q: `Làm sao liên hệ nhanh nhất với ${siteContact.value.fullName} (${siteContact.value.brandName})?`,
    a: `Bạn có thể gọi trực tiếp hoặc nhắn Zalo qua số ${siteContact.value.phoneDisplay}, nhắn Telegram chính chủ, hoặc chọn 1 trong các kênh mạng xã hội hiển thị ngay trên trang này để được hỗ trợ ${siteContact.value.workHours}.`,
  },
  {
    q: 'Khách hàng ở tỉnh xa hoặc đang kinh doanh ở nước ngoài có được tư vấn cài đặt không?',
    a: `Có. ${siteContact.value.brandName} hỗ trợ ${siteContact.value.supportScope}, tư vấn chọn gói đúng ngành hàng, hướng dẫn dùng thử miễn phí và cài đặt trực tuyến 1-1 cho chủ shop ở khắp các tỉnh thành lẫn nước ngoài.`,
  },
  {
    q: 'Đăng ký dùng thử phần mềm KiotViet qua DAKV88 có mất phí không?',
    a: `Hoàn toàn miễn phí khi đăng ký dùng thử qua liên kết chính thức. Ngoài ra khách hàng đăng ký mới còn được tư vấn gói ưu đãi (${siteContact.value.priceNote}).`,
  },
])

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
    title: c.contactPageTitle,
    description: c.contactPageDescription,
    keywords: 'liên hệ dakv88, liên hệ kiotviet, nguyễn võ đình anh kiotviet, hotline tư vấn kiotviet',
    canonical: `${origin}/lien-he`,
    ogType: 'website',
    ogImage: c.shareImage,
    jsonLd: buildContactPageJsonLd(c, contactFaqs.value, origin),
  })
})
</script>

<template>
  <SiteHeader />

  <main class="contact-page">
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Trang chủ</RouterLink>
          <span>/</span>
          <span class="current">Liên hệ chính chủ</span>
        </nav>

        <span class="hero-kicker">
          <i class="fas fa-check-circle"></i> Hồ sơ xác minh chính chủ {{ siteContact.brandName }}
        </span>
        <h1>Liên Hệ {{ siteContact.fullName }} ({{ siteContact.brandName }}) — Tư Vấn KiotViet {{ siteContact.workHours }}</h1>
        <p class="hero-desc">{{ siteContact.contactPageDescription }}</p>
      </div>
    </section>

    <!-- Official NAP Card + Map -->
    <section class="section-block">
      <div class="container nap-grid">
        <div class="nap-card">
          <div class="nap-profile">
            <img :src="siteContact.logoPrimary" :alt="siteContact.brandName" class="nap-logo" />
            <div>
              <h2>{{ siteContact.fullName }} ({{ siteContact.brandName }})</h2>
              <p>{{ siteContact.roleTitle }} · {{ siteContact.companyName }}</p>
            </div>
          </div>

          <ul class="nap-list">
            <li>
              <i class="fas fa-phone-alt"></i>
              <div>
                <strong>Hotline / Zalo hỗ trợ {{ siteContact.workHours }}</strong>
                <a :href="`tel:${siteContact.phoneRaw}`">{{ siteContact.phoneDisplay }}</a>
              </div>
            </li>
            <li>
              <i class="fas fa-envelope"></i>
              <div>
                <strong>Email liên hệ</strong>
                <a :href="`mailto:${siteContact.email}`">{{ siteContact.email }}</a>
              </div>
            </li>
            <li>
              <i class="fas fa-map-marker-alt"></i>
              <div>
                <strong>Địa chỉ văn phòng</strong>
                <span>{{ siteContact.address }}</span>
              </div>
            </li>
            <li>
              <i class="fas fa-globe"></i>
              <div>
                <strong>Phạm vi hỗ trợ</strong>
                <span>{{ siteContact.supportScope }}</span>
              </div>
            </li>
            <li>
              <i class="fas fa-gift"></i>
              <div>
                <strong>Ưu đãi đăng ký mới</strong>
                <span>{{ siteContact.priceNote }}</span>
              </div>
            </li>
          </ul>

          <div class="nap-actions">
            <a
              :href="siteContact.trialLink"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-green"
            >
              <i class="fas fa-gift"></i> Đăng ký dùng thử miễn phí
            </a>
            <RouterLink to="/bao-hanh" class="btn-outline-blue">
              <i class="fas fa-shield-alt"></i> Xem chính sách bảo hành
            </RouterLink>
          </div>
        </div>

        <div class="map-card">
          <iframe
            :src="siteContact.mapEmbedUrl"
            width="100%"
            height="100%"
            style="border: 0"
            allowfullscreen
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            title="Bản đồ văn phòng KiotViet"
          ></iframe>
        </div>
      </div>
    </section>

    <!-- 14 Social Channels & QR Modal -->
    <section id="lien-he" class="section-block alt-bg">
      <div class="container">
        <SocialGrid />
      </div>
    </section>

    <!-- Official Communities -->
    <CommunitySection />

    <!-- Contact FAQ -->
    <section class="section-block">
      <div class="container faq-container">
        <h2 class="faq-heading">Câu hỏi thường gặp khi liên hệ tư vấn</h2>
        <div class="faq-list">
          <div v-for="(faq, idx) in contactFaqs" :key="faq.q" class="faq-item">
            <button type="button" class="faq-q" @click="toggleFaq(idx)">
              <span>{{ faq.q }}</span>
              <i :class="openFaq === idx ? 'fas fa-minus' : 'fas fa-plus'"></i>
            </button>
            <div v-show="openFaq === idx" class="faq-a">
              <p>{{ faq.a }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <SiteFooter />
  <FloatingActions />
</template>

<style scoped>
.contact-page {
  flex: 1;
  background: #ffffff;
}

.page-hero {
  background: linear-gradient(135deg, #eef6ff 0%, #eafcf2 100%);
  padding: 2.5rem 0 2.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.breadcrumb {
  display: flex;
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
  padding: 5px 12px;
  border-radius: 999px;
  margin-bottom: 0.75rem;
}

.page-hero h1 {
  font-size: 2.05rem;
  font-weight: 800;
  color: var(--kv-blue);
  line-height: 1.28;
  margin-bottom: 0.7rem;
  max-width: 880px;
}

.hero-desc {
  font-size: 1rem;
  color: #475569;
  line-height: 1.65;
  max-width: 780px;
}

.section-block {
  padding: 3.25rem 0;
}

.alt-bg {
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
}

.nap-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 1.75rem;
  align-items: stretch;
}

.nap-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 18px;
  padding: 1.75rem;
  box-shadow: 0 6px 24px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.nap-profile {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #f1f5f9;
}

.nap-logo {
  height: 52px;
  object-fit: contain;
}

.nap-profile h2 {
  font-size: 1.25rem;
  font-weight: 800;
  color: #0f172a;
}

.nap-profile p {
  font-size: 0.9rem;
  color: #475569;
}

.nap-list {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.nap-list li {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.nap-list i {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #eff6ff;
  color: var(--kv-blue);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}

.nap-list strong {
  display: block;
  font-size: 0.82rem;
  color: #64748b;
}

.nap-list a,
.nap-list span {
  font-size: 0.96rem;
  font-weight: 600;
  color: #0f172a;
}

.nap-list a {
  color: var(--kv-blue);
}

.nap-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 0.5rem;
}

.btn-green {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--kv-green);
  color: #fff;
  padding: 11px 20px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.92rem;
}

.btn-outline-blue {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1.5px solid var(--kv-blue);
  color: var(--kv-blue);
  padding: 10px 18px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.92rem;
}

.map-card {
  border-radius: 18px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  min-height: 380px;
  background: #f1f5f9;
}

.faq-container {
  max-width: 900px;
}

.faq-heading {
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

@media (max-width: 900px) {
  .nap-grid {
    grid-template-columns: 1fr;
  }
  .map-card {
    min-height: 300px;
  }
}

@media (max-width: 640px) {
  .page-hero h1 {
    font-size: 1.5rem;
  }
}
</style>
