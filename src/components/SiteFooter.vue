<script setup lang="ts">
import { useSiteContact } from '@/services/siteConfig'

const { siteContact, activeSocialLinks } = useSiteContact()
</script>

<template>
  <footer class="site-footer">
    <!-- Footer chính: 2 cột -->
    <div class="footer-main">
      <div class="container footer-grid">
        <!-- Cột trái: Thông tin -->
        <div class="footer-info">
          <!-- Profile Card -->
          <div class="footer-profile-card">
            <div class="footer-logo">
              <img :src="siteContact.logoPrimary" :alt="siteContact.brandName" class="footer-logo-dakv" />
              <img :src="siteContact.logoSecondary" alt="KiotViet" class="footer-logo-kv" />
            </div>
            <h4 class="footer-name">{{ siteContact.fullName }} ({{ siteContact.brandName }})</h4>
            <p class="footer-title">Chuyên viên kinh doanh {{ siteContact.companyName }}</p>
          </div>

          <div class="footer-contact">
            <div class="contact-item">
              <i class="fas fa-map-marker-alt"></i>
              <span><strong>Địa chỉ:</strong> {{ siteContact.address }}</span>
            </div>
            
            <div class="contact-item">
              <i class="fas fa-envelope"></i>
              <span><strong>Email:</strong> <a :href="`mailto:${siteContact.email}`">{{ siteContact.email }}</a></span>
            </div>
            
            <div class="contact-item">
              <i class="fas fa-phone-alt"></i>
              <span><strong>SĐT:</strong> <a :href="`tel:${siteContact.phoneRaw}`">{{ siteContact.phoneDisplay }}</a></span>
            </div>
            
            <div class="contact-item">
              <i class="far fa-clock"></i>
              <span><strong>Thời gian làm việc:</strong> {{ siteContact.workHours }}</span>
            </div>
            
            <div class="contact-item">
              <i class="fas fa-globe"></i>
              <span><strong>Hỗ trợ:</strong> {{ siteContact.supportScope }}</span>
            </div>

            <div class="contact-item">
              <i class="fas fa-newspaper"></i>
              <span>
                <strong>Liên kết nhanh:</strong>
                <RouterLink to="/nganh-hang" style="text-decoration: underline; margin-left: 6px;">
                  Ngành hàng
                </RouterLink>
                ·
                <RouterLink to="/phi-dich-vu" style="text-decoration: underline;">
                  Phí dịch vụ
                </RouterLink>
                ·
                <RouterLink to="/bang-tin" style="text-decoration: underline;">
                  Bảng tin
                </RouterLink>
                ·
                <RouterLink to="/blog" style="text-decoration: underline;">
                  Blog
                </RouterLink>
                ·
                <RouterLink to="/bao-hanh" style="text-decoration: underline;">
                  Bảo hành
                </RouterLink>
                ·
                <RouterLink to="/lien-he" style="text-decoration: underline;">
                  Liên hệ
                </RouterLink>
              </span>
            </div>
          </div>
        </div>

        <!-- Cột phải: Bản đồ và Kết nối -->
        <div class="footer-right-col">
          <div class="footer-map">
            <iframe 
              :src="siteContact.mapEmbedUrl"
              width="100%" 
              height="100%" 
              style="border:0; border-radius: 12px;" 
              allowfullscreen
              loading="lazy" 
              referrerpolicy="no-referrer-when-downgrade"
              title="Bản đồ địa chỉ văn phòng KiotViet"
            ></iframe>
          </div>

          <div class="footer-social-mini">
            <p>Kết nối với chúng tôi:</p>
            <div class="mini-social-row">
              <a 
                v-for="social in activeSocialLinks" 
                :key="social.id" 
                :href="social.link || '#lien-he'" 
                :target="social.link ? '_blank' : undefined"
                :rel="social.link ? 'noopener noreferrer' : undefined"
                :title="social.name"
                class="mini-social-icon"
              >
                <img :src="social.iconUrl || `/social/${social.id}-icon.png`" :alt="social.name" :class="{'extra-round': social.extraRound}" loading="lazy" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer bottom -->
    <div class="footer-bottom">
      <div class="container footer-bottom-content">
        <p class="copyright">{{ siteContact.copyrightText }}</p>
        <p class="disclaimer">{{ siteContact.disclaimerText }}</p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  background-color: var(--kv-blue);
  color: var(--white);
}

/* Footer chính 2 cột */
.footer-main {
  padding: 3rem 0;
}

.footer-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3rem;
  align-items: start;
}

/* Cột trái */
.footer-info {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.footer-profile-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 20px;
  backdrop-filter: blur(5px);
  margin-bottom: 0.5rem;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.footer-logo {
  display: flex;
  align-items: center;
  gap: 15px;
}

.footer-logo-dakv {
  height: 50px;
  object-fit: contain;
}

.footer-logo-kv {
  height: 40px;
  object-fit: contain;
  background-color: white;
  padding: 6px 12px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.footer-contact {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.contact-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: 0.95rem;
  line-height: 1.5;
  padding: 4px 0;
}

.contact-item strong {
  color: #ffd700;
  font-weight: 600;
}

.contact-item i {
  color: #ffd700;
  font-size: 1.1rem;
  margin-top: 3px;
  width: 20px;
  text-align: center;
}

.contact-item a {
  color: var(--white);
  transition: color 0.2s;
  text-decoration: none;
}

.contact-item a:hover {
  color: #f6d365;
}

.footer-name {
  font-size: 1.5rem;
  font-weight: 900;
  color: var(--white);
  margin-top: 1.5rem;
  margin-bottom: 0.4rem;
  line-height: 1.3;
  letter-spacing: 1px;
  text-transform: uppercase;
  text-shadow: 0 2px 4px rgba(0,0,0,0.3);
}

.footer-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #00ff88;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin: 0;
}

.footer-right-col {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}



.footer-social-mini {
  margin-top: 0;
  padding-top: 0;
  border-top: none;
}

.footer-social-mini p {
  font-weight: 600;
  margin-bottom: 12px;
  font-size: 1.1rem;
  color: #f6d365;
}

.mini-social-row {
  display: grid;
  grid-template-columns: repeat(7, 36px);
  gap: 12px;
  justify-content: start;
}

.mini-social-icon {
  display: block;
  width: 36px;
  height: 36px;
  transition: transform 0.2s;
}

.mini-social-icon:hover {
  transform: translateY(-3px);
}

.mini-social-icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
  background-color: #fff; /* In case of transparent logos */
}

.mini-social-icon img.extra-round {
  border-radius: 50%;
}

/* Cột phải: Bản đồ */
.footer-map {
  height: 300px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0,0,0,0.2);
}

/* Footer bottom */
.footer-bottom {
  border-top: 1px solid rgba(255,255,255,0.1);
  padding: 1.5rem 0;
}

.footer-bottom-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.copyright {
  font-weight: 600;
  font-size: 0.9rem;
}

.disclaimer {
  font-size: 0.85rem;
  opacity: 0.7;
}

/* Mobile */
@media (max-width: 768px) {
  .footer-grid {
    grid-template-columns: 1fr;
  }

  .footer-map {
    height: 250px;
  }

  .footer-cta-banner h2 {
    font-size: 1.5rem;
  }

  .footer-bottom-content {
    flex-direction: column;
    text-align: center;
    gap: 0.5rem;
  }
}
</style>
