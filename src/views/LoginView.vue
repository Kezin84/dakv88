<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  loginWithGoogleFirebase,
  loginWithEmailPasswordFirebase,
  ALLOWED_ADMIN_EMAILS,
} from '@/config/adminAuth'
import { useSiteContact } from '@/services/siteConfig'
import { applyPageSeo } from '@/utils/headSeo'

const route = useRoute()
const router = useRouter()
const { siteContact } = useSiteContact()

const loadingGoogle = ref(false)
const loadingEmail = ref(false)
const showEmailForm = ref(false)
const email = ref('')
const password = ref('')
const errorMsg = ref('')

function getRedirectTarget(): string {
  const q = route.query.redirect
  return typeof q === 'string' && q.startsWith('/admin') ? q : '/admin/bai-viet'
}

async function handleGoogleLogin() {
  errorMsg.value = ''
  loadingGoogle.value = true
  try {
    const res = await loginWithGoogleFirebase()
    if (res.success) {
      await router.replace(getRedirectTarget())
    } else if (!res.cancelled) {
      errorMsg.value = res.message || 'Đăng nhập Google không thành công.'
    }
  } finally {
    loadingGoogle.value = false
  }
}

async function handleEmailLogin() {
  errorMsg.value = ''
  loadingEmail.value = true
  try {
    const res = await loginWithEmailPasswordFirebase(email.value, password.value)
    if (res.success) {
      await router.replace(getRedirectTarget())
    } else {
      errorMsg.value = res.message || 'Đăng nhập không thành công.'
    }
  } finally {
    loadingEmail.value = false
  }
}

onMounted(() => {
  applyPageSeo({
    title: `Đăng nhập Quản trị | ${siteContact.value.brandName}`,
    description: 'Cổng đăng nhập quản trị nội dung Blog và thông tin liên hệ.',
    robots: 'noindex, nofollow',
  })
})
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-brand">
        <img :src="siteContact.logoPrimary" :alt="siteContact.brandName" />
        <h1>Quản trị {{ siteContact.brandName }}</h1>
        <p>Đăng nhập để quản lý bài viết Blog chuẩn SEO &amp; thông tin liên hệ</p>
      </div>

      <div v-if="errorMsg" class="error-banner">
        <i class="fas fa-exclamation-circle"></i>
        <span>{{ errorMsg }}</span>
      </div>

      <button
        type="button"
        class="btn-google"
        :disabled="loadingGoogle || loadingEmail"
        @click="handleGoogleLogin"
      >
        <i class="fab fa-google"></i>
        <span>{{ loadingGoogle ? 'Đang xác thực Google...' : 'Đăng nhập bằng tài khoản Google' }}</span>
      </button>

      <div class="divider">
        <span>hoặc</span>
      </div>

      <button
        v-if="!showEmailForm"
        type="button"
        class="btn-toggle-email"
        @click="showEmailForm = true"
      >
        <i class="fas fa-envelope"></i> Đăng nhập bằng Email &amp; Mật khẩu
      </button>

      <form v-else class="email-form" @submit.prevent="handleEmailLogin">
        <div class="field">
          <label for="admin-email">Email quản trị</label>
          <input
            id="admin-email"
            v-model="email"
            type="email"
            required
            autocomplete="username"
            placeholder="anh.nvd@gmail.com"
          />
        </div>
        <div class="field">
          <label for="admin-pass">Mật khẩu</label>
          <input
            id="admin-pass"
            v-model="password"
            type="password"
            required
            autocomplete="current-password"
            placeholder="••••••••"
          />
        </div>
        <button type="submit" class="btn-submit" :disabled="loadingEmail || loadingGoogle">
          {{ loadingEmail ? 'Đang đăng nhập...' : 'Đăng nhập' }}
        </button>
      </form>

      <div class="login-footer">
        <p class="allowed-hint">
          Email được cấp quyền: <code>{{ ALLOWED_ADMIN_EMAILS.join(', ') }}</code>
        </p>
        <RouterLink to="/" class="back-link">
          <i class="fas fa-arrow-left"></i> Quay lại trang chủ
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background: linear-gradient(135deg, #e0f2fe 0%, #dcfce7 100%);
}

.login-card {
  width: 100%;
  max-width: 430px;
  background: #fff;
  border-radius: 20px;
  padding: 2.25rem 2rem;
  box-shadow: 0 20px 50px rgba(0, 80, 179, 0.12);
  border: 1px solid #e2e8f0;
}

.login-brand {
  text-align: center;
  margin-bottom: 1.75rem;
}

.login-brand img {
  height: 54px;
  object-fit: contain;
  margin-bottom: 0.75rem;
}

.login-brand h1 {
  font-size: 1.45rem;
  font-weight: 800;
  color: var(--kv-blue);
  margin-bottom: 0.35rem;
}

.login-brand p {
  font-size: 0.9rem;
  color: #64748b;
}

.error-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  padding: 0.8rem 0.95rem;
  border-radius: 12px;
  font-size: 0.88rem;
  margin-bottom: 1.15rem;
}

.btn-google {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 0.85rem 1.2rem;
  border-radius: 12px;
  border: 1.5px solid #cbd5e1;
  background: #fff;
  color: #0f172a;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-google:hover:not(:disabled) {
  border-color: var(--kv-blue);
  background: #f8fbff;
}

.btn-google i {
  color: #ea4335;
  font-size: 1.1rem;
}

.divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 1.2rem 0;
  color: #94a3b8;
  font-size: 0.82rem;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #e2e8f0;
}

.btn-toggle-email {
  width: 100%;
  padding: 0.75rem 1rem;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  font-weight: 600;
  cursor: pointer;
}

.email-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.field label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #334155;
}

.field input {
  padding: 0.7rem 0.9rem;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  font-size: 0.94rem;
  outline: none;
}

.field input:focus {
  border-color: var(--kv-blue);
}

.btn-submit {
  padding: 0.8rem;
  border: none;
  border-radius: 12px;
  background: var(--kv-blue);
  color: #fff;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
}

.login-footer {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid #f1f5f9;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.allowed-hint {
  font-size: 0.78rem;
  color: #64748b;
  word-break: break-word;
}

.back-link {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--kv-blue);
}
</style>
