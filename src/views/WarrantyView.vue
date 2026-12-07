<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import FloatingActions from '@/components/FloatingActions.vue'
import { useSiteContact } from '@/services/siteConfig'
import { buildWarrantyJsonLd } from '@/utils/blogSeo.js'
import { resolveSiteOrigin } from '@/utils/siteDefaults.js'
import { applyPageSeo } from '@/utils/headSeo'

const { siteContact } = useSiteContact()
const openFaq = ref<number | null>(0)

const warrantyFaqs = computed(() => [
  {
    q: 'Phần mềm KiotViet có được bảo hành và cập nhật tính năng mới miễn phí không?',
    a: `Có. Trong suốt thời gian sử dụng gói phần mềm KiotViet, khách hàng được tự động cập nhật tính năng mới, lưu trữ dữ liệu đám mây an toàn và hỗ trợ kỹ thuật 24/24 miễn phí qua ${siteContact.value.fullName} (${siteContact.value.brandName}) – hotline ${siteContact.value.phoneDisplay}.`,
  },
  {
    q: 'Thiết bị phần cứng POS (máy in bill, máy quét mã vạch, két tiền) bảo hành như thế nào?',
    a: 'Thiết bị phần cứng chính hãng cung cấp kèm giải pháp KiotViet được bảo hành theo tiêu chuẩn nhà sản xuất (thường 12 tháng đối với lỗi kỹ thuật phần cứng), hỗ trợ cài driver và kiểm tra lỗi từ xa ngay trong ngày.',
  },
  {
    q: 'Khách hàng ở tỉnh hoặc nước ngoài gặp sự cố phần mềm thì được hỗ trợ ra sao?',
    a: `Đội ngũ ${siteContact.value.brandName} hỗ trợ từ xa 24/24 qua UltraViewer, AnyDesk, TeamViewer, Zalo và Telegram. Mọi lỗi cấu hình máy in, đồng bộ sàn TMĐT hay xuất hóa đơn điện tử đều được xử lý trực tiếp nhanh chóng.`,
  },
  {
    q: 'Lỗi Chữ ký số hoặc Hóa đơn điện tử (HDDT) trên KiotViet có được hỗ trợ không?',
    a: 'Có. Khách hàng đăng ký gói kèm Chữ ký số và Hóa đơn điện tử được hướng dẫn khởi tạo mẫu hóa đơn, kết nối cơ quan thuế và hỗ trợ xử lý phát sinh kỹ thuật trong suốt quá trình xuất hóa đơn.',
  },
])

const warrantyPillars = [
  {
    icon: 'fas fa-cloud-upload-alt',
    title: 'Bảo trì Phần mềm & Dữ liệu Cloud',
    badge: 'Miễn phí suốt thời gian dùng',
    items: [
      'Tự động cập nhật phiên bản & tính năng mới liên tục mà không mất thêm phí nâng cấp.',
      'Dữ liệu bán hàng, tồn kho và công nợ được sao lưu tự động trên hệ thống điện toán đám mây.',
      'Đồng bộ ổn định thời gian thực giữa Máy POS, Điện thoại iOS/Android và Máy tính/Laptop.',
    ],
  },
  {
    icon: 'fas fa-print',
    title: 'Bảo hành Thiết bị Phần cứng POS',
    badge: 'Chính hãng theo tiêu chuẩn NSX',
    items: [
      'Áp dụng cho Máy POS bán hàng, Máy in hóa đơn nhiệt, Máy in tem mã vạch, Máy quét mã vạch, Két đựng tiền.',
      'Hỗ trợ kiểm tra lỗi kỹ thuật, cài đặt lại driver, căn chỉnh khổ giấy in tem/bill miễn phí từ xa.',
      'Hướng dẫn tiếp nhận đổi/sửa nhanh theo chính sách bảo hành chính hãng, giảm tối đa gián đoạn bán hàng.',
    ],
  },
  {
    icon: 'fas fa-file-invoice-dollar',
    title: 'Hỗ trợ Hóa đơn điện tử & Chữ ký số',
    badge: 'Đồng hành trọn quy trình',
    items: [
      'Hỗ trợ cài đặt, kết nối Hóa đơn điện tử khởi tạo từ máy tính tiền và Chữ ký số ngay trên KiotViet.',
      'Hướng dẫn xử lý lỗi ký số, điều chỉnh/thay thế hóa đơn và kiểm tra báo cáo doanh thu, thuế.',
      'Nhắc lịch và hỗ trợ gia hạn Chữ ký số, gói hóa đơn điện tử kịp thời tránh gián đoạn xuất bill.',
    ],
  },
  {
    icon: 'fas fa-headset',
    title: 'Hỗ trợ Đa kênh & Kỹ thuật từ xa 24/24',
    badge: 'Toàn quốc & Nước ngoài',
    items: [
      'Hỗ trợ cấu hình lại đồng bộ tồn kho, đơn hàng Shopee, Lazada, TikTok Shop, Tiki, Facebook & Zalo.',
      'Kết nối xử lý trực tiếp trên máy khách hàng qua UltraViewer / AnyDesk / TeamViewer.',
      'Đào tạo lại thao tác cơ bản cho nhân viên mới khi cửa hàng có thay đổi nhân sự.',
    ],
  },
]

const processSteps = [
  {
    step: '01',
    title: 'Gửi yêu cầu hỗ trợ',
    desc: 'Gọi Hotline/Zalo hoặc nhắn Telegram, gửi mã gian hàng KiotViet và ảnh/video mô tả tình trạng đang gặp.',
  },
  {
    step: '02',
    title: 'Kiểm tra từ xa trong 5–15 phút',
    desc: 'Chuyên viên kết nối trực tiếp qua UltraViewer/AnyDesk hoặc kiểm tra tài khoản gian hàng để xác định nguyên nhân.',
  },
  {
    step: '03',
    title: 'Xử lý triệt để / Bảo hành phần cứng',
    desc: 'Khắc phục ngay lỗi phần mềm/driver tại chỗ; với thiết bị phần cứng lỗi NSX sẽ hướng dẫn gửi bảo hành chính hãng nhanh.',
  },
  {
    step: '04',
    title: 'Bàn giao & Kiểm tra vận hành',
    desc: 'In thử hóa đơn, kiểm tra đồng bộ đơn hàng và xác nhận cửa hàng hoạt động trơn tru trở lại.',
  },
]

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
    title: c.warrantyTitle,
    description: c.warrantyDescription,
    keywords: 'bảo hành kiotviet, hỗ trợ kỹ thuật kiotviet, bảo hành máy pos kiotviet, dakv88 bảo hành',
    canonical: `${origin}/bao-hanh`,
    ogType: 'website',
    ogImage: c.shareImage,
    jsonLd: buildWarrantyJsonLd(c, warrantyFaqs.value, origin),
  })
})
</script>

<template>
  <SiteHeader />

  <main class="warranty-page">
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Trang chủ</RouterLink>
          <span>/</span>
          <span class="current">Bảo hành &amp; Hỗ trợ kỹ thuật</span>
        </nav>

        <span class="hero-kicker">
          <i class="fas fa-shield-alt"></i> Cam kết đồng hành {{ siteContact.workHours }}
        </span>
        <h1>Chính Sách Bảo Hành &amp; Hỗ Trợ Kỹ Thuật KiotViet Tại {{ siteContact.brandName }}</h1>
        <p class="hero-desc">{{ siteContact.warrantyPolicyNote }}</p>

        <div class="hero-actions">
          <a :href="`tel:${siteContact.phoneRaw}`" class="btn-green">
            <i class="fas fa-phone-alt"></i> Hotline kỹ thuật: {{ siteContact.phoneDisplay }}
          </a>
          <RouterLink to="/lien-he" class="btn-blue">
            <i class="fas fa-comments"></i> Gửi yêu cầu hỗ trợ ngay
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- 4 Warranty Pillars -->
    <section class="section-block">
      <div class="container">
        <div class="section-head">
          <h2>Phạm vi bảo hành &amp; hỗ trợ chính thức</h2>
          <p>Minh bạch cho cả phần mềm quản lý bán hàng, thiết bị phần cứng POS và hệ sinh thái hóa đơn điện tử.</p>
        </div>

        <div class="pillars-grid">
          <article v-for="p in warrantyPillars" :key="p.title" class="pillar-card">
            <div class="pillar-top">
              <div class="pillar-icon"><i :class="p.icon"></i></div>
              <span class="pillar-badge">{{ p.badge }}</span>
            </div>
            <h3>{{ p.title }}</h3>
            <ul>
              <li v-for="item in p.items" :key="item">
                <i class="fas fa-check-circle"></i>
                <span>{{ item }}</span>
              </li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <!-- 4-Step Process -->
    <section class="section-block alt-bg">
      <div class="container">
        <div class="section-head">
          <h2>Quy trình tiếp nhận bảo hành 4 bước nhanh gọn</h2>
          <p>Ưu tiên xử lý nhanh để không làm gián đoạn quá trình bán hàng tại cửa hàng của bạn.</p>
        </div>

        <div class="steps-grid">
          <div v-for="s in processSteps" :key="s.step" class="step-card">
            <span class="step-num">{{ s.step }}</span>
            <h3>{{ s.title }}</h3>
            <p>{{ s.desc }}</p>
          </div>
        </div>

        <div class="conditions-grid">
          <div class="cond-box ok">
            <h3><i class="fas fa-check-circle"></i> Điều kiện được bảo hành thiết bị phần cứng</h3>
            <ul>
              <li>Thiết bị còn trong thời hạn bảo hành và còn nguyên tem/mã serial chính hãng.</li>
              <li>Lỗi kỹ thuật phát sinh do nhà sản xuất (nguồn, đầu in lỗi kỹ thuật, bo mạch, cổng kết nối).</li>
              <li>Khách hàng cung cấp thông tin gian hàng hoặc số điện thoại đăng ký tại {{ siteContact.brandName }}.</li>
            </ul>
          </div>
          <div class="cond-box note">
            <h3><i class="fas fa-info-circle"></i> Trường hợp hỗ trợ sửa chữa có báo giá trước</h3>
            <ul>
              <li>Thiết bị rơi vỡ, vào nước, cháy nổ do nguồn điện không ổn định hoặc tự ý tháo mở làm rách tem.</li>
              <li>Linh kiện hao mòn tự nhiên theo thời gian sử dụng (giấy in nhiệt, cáp nối đứt gãy cơ học).</li>
              <li>Mọi trường hợp ngoài phạm vi bảo hành đều được kiểm tra và báo giá rõ ràng trước khi xử lý.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section class="section-block">
      <div class="container faq-container">
        <div class="section-head">
          <h2>Câu hỏi thường gặp về bảo hành &amp; hỗ trợ</h2>
        </div>

        <div class="faq-list">
          <div
            v-for="(faq, idx) in warrantyFaqs"
            :key="faq.q"
            class="faq-item"
          >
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
            <h3>Cần kiểm tra lỗi máy in, cài đặt KiotViet hoặc hỗ trợ gian hàng ngay?</h3>
            <p>Liên hệ trực tiếp {{ siteContact.fullName }} ({{ siteContact.brandName }}) — {{ siteContact.supportScope }}.</p>
          </div>
          <div class="hero-actions">
            <a :href="`tel:${siteContact.phoneRaw}`" class="btn-green">
              <i class="fas fa-phone-alt"></i> Gọi {{ siteContact.phoneDisplay }}
            </a>
            <RouterLink to="/lien-he" class="btn-outline-white">
              Xem tất cả kênh liên hệ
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
.warranty-page {
  flex: 1;
  background: #ffffff;
}

.page-hero {
  background: linear-gradient(135deg, #eef6ff 0%, #eafcf2 100%);
  padding: 2.75rem 0 3rem;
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
  background: #dcfce7;
  color: #166534;
  font-size: 0.82rem;
  font-weight: 700;
  padding: 5px 12px;
  border-radius: 999px;
  margin-bottom: 0.8rem;
}

.page-hero h1 {
  font-size: 2.15rem;
  font-weight: 800;
  color: var(--kv-blue);
  line-height: 1.25;
  margin-bottom: 0.8rem;
  max-width: 860px;
}

.hero-desc {
  font-size: 1.02rem;
  color: #475569;
  line-height: 1.65;
  max-width: 780px;
  margin-bottom: 1.5rem;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.btn-green {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--kv-green);
  color: #fff;
  padding: 11px 22px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.94rem;
}

.btn-blue {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--kv-blue);
  color: #fff;
  padding: 11px 22px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.94rem;
}

.btn-outline-white {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1.5px solid rgba(255, 255, 255, 0.85);
  color: #fff;
  padding: 10px 20px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.94rem;
}

.section-block {
  padding: 3.5rem 0;
}

.alt-bg {
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
}

.section-head {
  margin-bottom: 2rem;
}

.section-head h2 {
  font-size: 1.65rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.4rem;
}

.section-head p {
  color: #64748b;
  font-size: 0.98rem;
}

.pillars-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.5rem;
}

.pillar-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 1.5rem;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
}

.pillar-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 1rem;
}

.pillar-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: #eff6ff;
  color: var(--kv-blue);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
}

.pillar-badge {
  background: #ecfdf5;
  color: #047857;
  font-size: 0.76rem;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}

.pillar-card h3 {
  font-size: 1.15rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.85rem;
}

.pillar-card ul {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pillar-card li {
  display: flex;
  gap: 9px;
  align-items: flex-start;
  font-size: 0.93rem;
  color: #334155;
  line-height: 1.55;
}

.pillar-card li i {
  color: var(--kv-green);
  margin-top: 4px;
  flex-shrink: 0;
}

.steps-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.15rem;
  margin-bottom: 2rem;
}

.step-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 1.25rem;
}

.step-num {
  display: inline-block;
  font-size: 1.35rem;
  font-weight: 900;
  color: var(--kv-blue);
  background: #e0f2fe;
  padding: 4px 12px;
  border-radius: 10px;
  margin-bottom: 0.75rem;
}

.step-card h3 {
  font-size: 1.02rem;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 0.4rem;
}

.step-card p {
  font-size: 0.88rem;
  color: #475569;
  line-height: 1.55;
}

.conditions-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}

.cond-box {
  border-radius: 14px;
  padding: 1.35rem;
  border: 1px solid #e2e8f0;
  background: #fff;
}

.cond-box.ok {
  border-left: 4px solid var(--kv-green);
}

.cond-box.note {
  border-left: 4px solid #f59e0b;
}

.cond-box h3 {
  font-size: 1.02rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.75rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.cond-box.ok h3 i { color: var(--kv-green); }
.cond-box.note h3 i { color: #d97706; }

.cond-box ul {
  margin-left: 1.15rem;
  list-style: disc;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.9rem;
  color: #334155;
}

.faq-container {
  max-width: 920px;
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
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.94rem;
}

@media (max-width: 960px) {
  .pillars-grid,
  .steps-grid,
  .conditions-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .page-hero h1 {
    font-size: 1.55rem;
  }
  .bottom-cta {
    padding: 1.35rem;
  }
}
</style>
