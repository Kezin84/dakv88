<script setup lang="ts">
import { ref, computed, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import { KIOTVIET_PRICING_TABS, PRICING_FAQS } from '@/utils/kiotvietCatalog.js'
import { buildPricingJsonLd } from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const route = useRoute()
const router = useRouter()
const { siteContact } = useSiteContact()

const validKeys = KIOTVIET_PRICING_TABS.map((t) => t.key)
const activeTabKey = ref(
  typeof route.query.tab === 'string' && validKeys.includes(route.query.tab)
    ? route.query.tab
    : 'ban-le',
)
const openFaq = ref<number | null>(0)

watch(
  () => route.query.tab,
  (val) => {
    if (typeof val === 'string' && validKeys.includes(val)) {
      activeTabKey.value = val
    }
  },
)

const activeTab = computed(
  () => KIOTVIET_PRICING_TABS.find((t) => t.key === activeTabKey.value) || KIOTVIET_PRICING_TABS[0]!,
)

function selectTab(key: string) {
  activeTabKey.value = key
  router.replace({ query: { ...route.query, tab: key } })
}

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
    title: `Bảng Phí Dịch Vụ Phần Mềm KiotViet Mới Nhất | ${c.brandName}`,
    description:
      'Bảng phí dịch vụ KiotViet chính thức cho Bán lẻ, Ăn uống F&B, Làm đẹp và Lưu trú từ 220.000đ – 270.000đ/tháng. Tặng Hóa đơn điện tử miễn phí, Chữ ký số & Kế toán hộ kinh doanh.',
    keywords:
      'phí dịch vụ kiotviet, bảng giá kiotviet, giá phần mềm kiotviet, gói hỗ trợ kiotviet, gói chuyên nghiệp kiotviet, hóa đơn điện tử kiotviet miễn phí',
    canonical: `${origin}/phi-dich-vu`,
    ogType: 'website',
    ogImage: c.shareImage,
    jsonLd: buildPricingJsonLd(c, PRICING_FAQS, origin),
  })
})
</script>

<template>
  <SiteHeader />

  <main class="pricing-page">
    <!-- Hero -->
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Trang chủ</RouterLink>
          <span>/</span>
          <span class="current">Phí dịch vụ KiotViet</span>
        </nav>

        <span class="hero-kicker">
          <i class="fas fa-tag"></i> Chỉ từ 8.000đ/ngày · Không phí khởi tạo
        </span>
        <h1>Thảnh Thơi Bán Hàng — Bảng Phí Dịch Vụ KiotViet Chính Thức</h1>
        <p class="hero-desc">
          Chọn đúng nhóm ngành hàng để xem bảng giá minh bạch từng gói phần mềm. Toàn bộ các gói đều
          <strong>tặng kèm miễn phí Hóa đơn điện tử (5.000 – 50.000 HĐ/năm), Chữ ký số và Phần mềm kế toán hộ kinh doanh</strong>.
        </p>

        <!-- 4 Industry Tabs -->
        <div class="tab-bar" role="tablist" aria-label="Chọn nhóm ngành hàng">
          <button
            v-for="tab in KIOTVIET_PRICING_TABS"
            :key="tab.key"
            type="button"
            role="tab"
            :aria-selected="activeTabKey === tab.key"
            class="tab-btn"
            :class="{ active: activeTabKey === tab.key }"
            @click="selectTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- 3 Plan Cards -->
    <section class="plans-section">
      <div class="container">
        <div class="section-head-center">
          <h2>{{ activeTab.heading }}</h2>
          <p>{{ activeTab.note }}</p>
        </div>

        <div class="plans-grid">
          <article
            v-for="plan in activeTab.plans"
            :key="plan.name"
            class="plan-card"
            :class="{ popular: plan.popular }"
          >
            <div v-if="plan.popular" class="popular-ribbon">Phổ biến nhất</div>
            <div class="plan-top">
              <h3>{{ plan.name }}</h3>
              <p class="plan-desc">{{ plan.desc }}</p>
              <div class="plan-price-row">
                <strong class="plan-price">{{ plan.price }}</strong>
                <span class="plan-per">/ tháng</span>
              </div>
              <span class="plan-unit">{{ plan.unit }}</span>
            </div>

            <div class="plan-cta">
              <a
                :href="siteContact.trialLink"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-plan"
                :class="plan.popular ? 'btn-plan-green' : 'btn-plan-blue'"
              >
                <i class="fas fa-gift"></i> Dùng thử miễn phí
              </a>
            </div>

            <ul class="plan-features">
              <li v-for="feat in plan.features" :key="feat">
                <i class="fas fa-check-circle"></i>
                <span>{{ feat }}</span>
              </li>
            </ul>
          </article>
        </div>

        <!-- Promo Highlight Strip -->
        <div class="gift-strip">
          <div class="gift-icon"><i class="fas fa-gift"></i></div>
          <div class="gift-text">
            <strong>Đặc quyền tặng kèm miễn phí cho cả 3 gói:</strong>
            Hóa đơn điện tử KiotViet (5.000 – 50.000 hóa đơn/năm) · Chữ ký số miễn phí · Phần mềm kế toán hộ kinh doanh miễn phí · Tư vấn &amp; cài đặt 1-1 bởi {{ siteContact.fullName }} ({{ siteContact.brandName }}).
          </div>
        </div>
      </div>
    </section>

    <!-- Detailed Comparison Table -->
    <section class="compare-section">
      <div class="container">
        <div class="section-head">
          <h2>So sánh chi tiết tính năng — {{ activeTab.label }}</h2>
          <p>Đối chiếu rõ quyền lợi từng gói để chọn phương án tiết kiệm và phù hợp nhất cho cửa hàng của bạn.</p>
        </div>

        <div class="table-scroll">
          <table class="compare-table">
            <thead>
              <tr>
                <th>Tính năng / Hạng mục</th>
                <th v-for="p in activeTab.plans" :key="p.name" :class="{ popularCol: p.popular }">
                  <div class="th-plan">{{ p.name }}</div>
                  <div class="th-price">{{ p.price }}/tháng</div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in activeTab.comparisonRows" :key="row.label">
                <td class="row-label">{{ row.label }}</td>
                <td
                  v-for="(val, idx) in row.values"
                  :key="idx"
                  :class="{ popularCol: activeTab.plans[idx]?.popular, isCheck: val === '✓' }"
                >
                  {{ val }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p class="pricing-footnote">
          * Lưu ý: Bảng phí tham khảo theo niêm yết mới nhất từ KiotViet (chưa bao gồm ưu đãi tặng tháng hoặc chiết khấu khi đăng ký hợp đồng 1–2 năm). Liên hệ trực tiếp <strong>{{ siteContact.phoneDisplay }}</strong> để nhận báo giá &amp; khuyến mãi tốt nhất theo thời điểm.
        </p>
      </div>
    </section>

    <!-- FAQ & CTA -->
    <section class="faq-section">
      <div class="container faq-container">
        <h2 class="faq-title">Câu hỏi thường gặp về phí dịch vụ KiotViet</h2>
        <div class="faq-list">
          <div v-for="(faq, idx) in PRICING_FAQS" :key="faq.q" class="faq-item">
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
            <h3>Chưa biết chọn gói nào tối ưu chi phí nhất cho mô hình của bạn?</h3>
            <p>
              Nhắn hoặc gọi trực tiếp <strong>{{ siteContact.fullName }} ({{ siteContact.brandName }})</strong> để được tư vấn đúng gói, không phát sinh chi phí thừa.
            </p>
          </div>
          <div class="cta-actions">
            <a :href="siteContact.trialLink" target="_blank" rel="noopener noreferrer" class="btn-cta-green">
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
.pricing-page {
  flex: 1;
  background: #ffffff;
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
  background: #dcfce7;
  color: #166534;
  font-size: 0.82rem;
  font-weight: 700;
  padding: 5px 14px;
  border-radius: 999px;
  margin-bottom: 0.8rem;
}

.page-hero h1 {
  font-size: 2.2rem;
  font-weight: 800;
  color: var(--kv-blue);
  line-height: 1.25;
  margin: 0 auto 0.8rem;
  max-width: 820px;
}

.hero-desc {
  font-size: 1rem;
  color: #475569;
  line-height: 1.65;
  max-width: 760px;
  margin: 0 auto 1.75rem;
}

.tab-bar {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  background: #ffffff;
  padding: 6px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  box-shadow: 0 4px 16px rgba(0, 80, 179, 0.06);
}

.tab-btn {
  padding: 10px 20px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: #334155;
  font-weight: 700;
  font-size: 0.92rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tab-btn:hover {
  color: var(--kv-blue);
  background: #f1f5f9;
}

.tab-btn.active {
  background: var(--kv-blue);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(0, 80, 179, 0.25);
}

.plans-section {
  padding: 3.25rem 0;
}

.section-head-center {
  text-align: center;
  margin-bottom: 2.25rem;
}

.section-head-center h2 {
  font-size: 1.7rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.4rem;
}

.section-head-center p {
  color: #64748b;
  font-size: 0.96rem;
}

.plans-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
  align-items: stretch;
}

.plan-card {
  position: relative;
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 20px;
  padding: 1.85rem 1.5rem;
  display: flex;
  flex-direction: column;
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}

.plan-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.08);
}

.plan-card.popular {
  border-color: var(--kv-green);
  box-shadow: 0 16px 36px rgba(0, 166, 90, 0.14);
  background: linear-gradient(180deg, #f3fdf7 0%, #ffffff 28%);
}

.popular-ribbon {
  position: absolute;
  top: -13px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--kv-green);
  color: #fff;
  font-size: 0.78rem;
  font-weight: 800;
  padding: 4px 14px;
  border-radius: 999px;
  white-space: nowrap;
}

.plan-top h3 {
  font-size: 1.25rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.35rem;
}

.plan-desc {
  font-size: 0.88rem;
  color: #64748b;
  min-height: 42px;
  line-height: 1.5;
  margin-bottom: 1rem;
}

.plan-price-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.plan-price {
  font-size: 2rem;
  font-weight: 900;
  color: var(--kv-blue);
  line-height: 1.1;
}

.plan-card.popular .plan-price {
  color: #047857;
}

.plan-per {
  font-size: 0.9rem;
  color: #64748b;
  font-weight: 600;
}

.plan-unit {
  display: inline-block;
  margin-top: 6px;
  font-size: 0.82rem;
  font-weight: 600;
  color: #475569;
  background: #f1f5f9;
  padding: 4px 10px;
  border-radius: 8px;
}

.plan-cta {
  margin: 1.35rem 0 1.45rem;
}

.btn-plan {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 18px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.94rem;
  transition: all 0.2s ease;
}

.btn-plan-green {
  background: var(--kv-green);
  color: #fff;
  box-shadow: 0 4px 14px rgba(0, 166, 90, 0.28);
}

.btn-plan-green:hover {
  background: var(--kv-green-hover);
}

.btn-plan-blue {
  background: #eff6ff;
  color: var(--kv-blue);
  border: 1.5px solid #bfdbfe;
}

.btn-plan-blue:hover {
  background: var(--kv-blue);
  color: #fff;
  border-color: var(--kv-blue);
}

.plan-features {
  display: flex;
  flex-direction: column;
  gap: 9px;
  border-top: 1px solid #e2e8f0;
  padding-top: 1.15rem;
}

.plan-features li {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 0.9rem;
  color: #334155;
  line-height: 1.5;
}

.plan-features i {
  color: var(--kv-green);
  margin-top: 3px;
  flex-shrink: 0;
}

.gift-strip {
  margin-top: 2rem;
  padding: 1.15rem 1.4rem;
  border-radius: 14px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  display: flex;
  align-items: center;
  gap: 14px;
  color: #78350f;
  font-size: 0.93rem;
  line-height: 1.55;
}

.gift-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #fef3c7;
  color: #d97706;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.compare-section {
  padding: 3.25rem 0;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
}

.section-head {
  margin-bottom: 1.5rem;
}

.section-head h2 {
  font-size: 1.55rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.35rem;
}

.section-head p {
  color: #64748b;
  font-size: 0.94rem;
}

.table-scroll {
  width: 100%;
  overflow-x: auto;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  background: #fff;
}

.compare-table {
  width: 100%;
  min-width: 680px;
  border-collapse: collapse;
}

.compare-table th {
  padding: 1rem 1.1rem;
  background: #f1f5f9;
  text-align: center;
  border-bottom: 1px solid #cbd5e1;
  color: #0f172a;
}

.compare-table th:first-child {
  text-align: left;
}

.th-plan {
  font-weight: 800;
  font-size: 0.98rem;
}

.th-price {
  font-size: 0.84rem;
  color: var(--kv-blue);
  font-weight: 700;
  margin-top: 2px;
}

.compare-table td {
  padding: 0.9rem 1.1rem;
  border-bottom: 1px solid #f1f5f9;
  text-align: center;
  font-size: 0.9rem;
  color: #334155;
}

.compare-table td.row-label {
  text-align: left;
  font-weight: 700;
  color: #0f172a;
}

.compare-table .popularCol {
  background: #f0fdf4;
}

.compare-table td.isCheck {
  color: var(--kv-green);
  font-weight: 900;
  font-size: 1.1rem;
}

.pricing-footnote {
  margin-top: 1rem;
  font-size: 0.85rem;
  color: #64748b;
  line-height: 1.6;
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
  .plans-grid {
    grid-template-columns: 1fr;
  }
  .tab-bar {
    border-radius: 18px;
  }
}

@media (max-width: 640px) {
  .page-hero h1 {
    font-size: 1.55rem;
  }
  .tab-btn {
    padding: 8px 14px;
    font-size: 0.84rem;
  }
  .bottom-cta {
    padding: 1.35rem;
  }
}
</style>
