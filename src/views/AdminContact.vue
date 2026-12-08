<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  useSiteContact,
  type SiteContactConfig,
} from '@/services/siteConfig'
import { DEFAULT_SITE_CONTACT, normalizeSiteContact } from '@/utils/siteDefaults.js'
import { uploadSeoImage } from '@/services/blogApi'

const { fetchSiteContactOnce, saveSiteContact } = useSiteContact()

const form = ref<SiteContactConfig>(normalizeSiteContact(DEFAULT_SITE_CONTACT) as SiteContactConfig)
const loading = ref(true)
const saving = ref(false)
const uploadingField = ref('')
const toast = ref({ message: '', type: 'success' as 'success' | 'error' })

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { message, type }
  setTimeout(() => {
    toast.value = { message: '', type: 'success' }
  }, 3600)
}

async function loadData() {
  loading.value = true
  try {
    const data = await fetchSiteContactOnce()
    form.value = JSON.parse(JSON.stringify(data)) as SiteContactConfig
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  saving.value = true
  try {
    const saved = await saveSiteContact(form.value)
    form.value = JSON.parse(JSON.stringify(saved)) as SiteContactConfig
    showToast('Đã lưu toàn bộ Thông tin liên hệ, MXH & Cấu hình SEO lên Firebase!')
  } catch (err: unknown) {
    showToast(`Lưu thất bại: ${(err as Error)?.message || 'Kiểm tra Firebase Rules.'}`, 'error')
  } finally {
    saving.value = false
  }
}

function resetDefaults() {
  if (!window.confirm('Khôi phục toàn bộ thông tin liên hệ & MXH về cấu hình gốc ban đầu? (Bấm Lưu để áp dụng)')) return
  form.value = JSON.parse(JSON.stringify(normalizeSiteContact(DEFAULT_SITE_CONTACT))) as SiteContactConfig
  showToast('Đã nạp lại giá trị mặc định. Bấm "Lưu thay đổi" để ghi lên Firebase.')
}

function addSocial() {
  const id = `social-${Date.now().toString(36)}`
  form.value.socialLinks.push({
    id,
    name: 'Kênh mới',
    info: '',
    link: '',
    color: '#0050B3',
    iconUrl: '',
    qrUrl: '',
    extraRound: false,
    enabled: true,
  })
}

function removeSocial(idx: number) {
  form.value.socialLinks.splice(idx, 1)
}

function addCommunity() {
  const id = `comm-${Date.now().toString(36)}`
  form.value.communities.push({
    id,
    title: 'Nhóm / Cộng đồng mới',
    desc: 'Mô tả ngắn về cộng đồng',
    url: '',
    imageUrl: '',
    enabled: true,
    includeInSameAs: true,
  })
}

function moveCommunity(idx: number, delta: number) {
  const next = idx + delta
  if (next < 0 || next >= form.value.communities.length) return
  const list = form.value.communities
  const item = list[idx]
  if (!item) return
  list.splice(idx, 1)
  list.splice(next, 0, item)
}

function removeCommunity(idx: number) {
  form.value.communities.splice(idx, 1)
}

async function handleImageUpload(e: Event, fieldKey: string, onUrl: (url: string) => void) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  uploadingField.value = fieldKey
  try {
    const url = await uploadSeoImage(file, 'contact')
    onUrl(url)
    showToast('Đã tải ảnh WebP lên Cloudinary!')
  } catch (err: unknown) {
    showToast(`Upload ảnh lỗi: ${(err as Error)?.message || 'Kiểm tra cấu hình Cloudinary trên Worker.'}`, 'error')
  } finally {
    uploadingField.value = ''
  }
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="admin-contact">
    <div v-if="toast.message" class="toast-bar" :class="toast.type">
      {{ toast.message }}
    </div>

    <div class="ac-topbar">
      <div>
        <h2>Thông tin liên hệ, Entity NAP &amp; SEO Trang chủ</h2>
        <p>Mọi chỉnh sửa sẽ cập nhật realtime lên Header, Landing Page, Footer, Blog CTA, Schema JSON-LD và /llms.txt.</p>
      </div>
      <div class="ac-actions">
        <button type="button" class="btn-ghost" @click="resetDefaults">
          <i class="fas fa-undo"></i> Khôi phục gốc
        </button>
        <button type="button" class="btn-save" :disabled="saving || loading" @click="handleSave">
          <i class="fas fa-save"></i> {{ saving ? 'Đang lưu...' : 'Lưu thay đổi' }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="panel-card">Đang tải cấu hình từ Firebase...</div>

    <template v-else>
      <!-- 1. NAP & Contact Core -->
      <section class="panel-card">
        <h3><i class="fas fa-id-card"></i> 1. Thông tin định danh &amp; Liên hệ chính (Entity NAP)</h3>
        <div class="grid-3">
          <div class="field">
            <label>Tên thương hiệu ngắn (Brand)</label>
            <input v-model="form.brandName" type="text" placeholder="DAKV88" />
          </div>
          <div class="field">
            <label>Họ tên chuyên viên (Full Name)</label>
            <input v-model="form.fullName" type="text" placeholder="Nguyễn Võ Đình Anh" />
          </div>
          <div class="field">
            <label>Đơn vị / Công ty</label>
            <input v-model="form.companyName" type="text" placeholder="CTCP KIOTVIET" />
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Chức danh hiển thị</label>
            <input v-model="form.roleTitle" type="text" />
          </div>
          <div class="field">
            <label>Link đăng ký dùng thử KiotViet (CTA chính)</label>
            <input v-model="form.trialLink" type="url" placeholder="https://www.kiotviet.vn/?refcode=13563" />
          </div>
        </div>

        <div class="grid-3">
          <div class="field">
            <label>Số điện thoại hiển thị</label>
            <input v-model="form.phoneDisplay" type="text" placeholder="0933.511.334" />
          </div>
          <div class="field">
            <label>SĐT gọi trực tiếp (chỉ số, không dấu chấm)</label>
            <input v-model="form.phoneRaw" type="text" placeholder="0933511334" />
          </div>
          <div class="field">
            <label>Email liên hệ</label>
            <input v-model="form.email" type="email" />
          </div>
        </div>

        <div class="field">
          <label>Địa chỉ văn phòng (NAP Address)</label>
          <input v-model="form.address" type="text" />
        </div>

        <div class="grid-3">
          <div class="field">
            <label>Thời gian làm việc</label>
            <input v-model="form.workHours" type="text" placeholder="24/24" />
          </div>
          <div class="field">
            <label>Phạm vi hỗ trợ</label>
            <input v-model="form.supportScope" type="text" />
          </div>
          <div class="field">
            <label>Dòng ưu đãi / Giá hiển thị CTA Blog</label>
            <input v-model="form.priceNote" type="text" />
          </div>
        </div>

        <div class="field">
          <label>URL Google Maps Embed (iframe src)</label>
          <input v-model="form.mapEmbedUrl" type="url" />
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Bản quyền chân trang (Copyright)</label>
            <input v-model="form.copyrightText" type="text" />
          </div>
          <div class="field">
            <label>Khẩu hiệu chân trang</label>
            <input v-model="form.disclaimerText" type="text" />
          </div>
        </div>
      </section>

      <!-- 2. Domain, Homepage SEO & Default Blog Author -->
      <section class="panel-card">
        <h3><i class="fas fa-search"></i> 2. Tên miền, SEO Trang chủ &amp; Tác giả Blog mặc định (E-E-A-T / GEO)</h3>
        <div class="grid-2">
          <div class="field">
            <label>Tên miền chính thức (dùng cho Canonical, Sitemap &amp; /llms.txt)</label>
            <input v-model="form.siteUrl" type="url" placeholder="https://dakv88.com (để trống sẽ tự lấy domain Cloudflare)" />
          </div>
          <div class="field">
            <label>Ảnh chia sẻ OG mặc định (1200×630)</label>
            <div class="upload-row">
              <input v-model="form.shareImage" type="text" />
              <label class="btn-upload">
                <i :class="uploadingField === 'shareImage' ? 'fas fa-spinner fa-spin' : 'fas fa-upload'"></i>
                <input
                  type="file"
                  accept="image/*"
                  style="display: none"
                  @change="handleImageUpload($event, 'shareImage', (u) => (form.shareImage = u))"
                />
              </label>
            </div>
          </div>
        </div>

        <div class="field">
          <label>Tiêu đề SEO Trang chủ ({{ form.seoHomeTitle.length }}/60 ký tự)</label>
          <input v-model="form.seoHomeTitle" type="text" />
        </div>
        <div class="field">
          <label>Meta Description Trang chủ ({{ form.seoHomeDescription.length }}/160 ký tự)</label>
          <textarea v-model="form.seoHomeDescription" rows="2"></textarea>
        </div>
        <div class="field">
          <label>Từ khóa chính Trang chủ</label>
          <input v-model="form.seoHomeKeywords" type="text" />
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Tiêu đề khu vực Blog</label>
            <input v-model="form.blogSectionTitle" type="text" />
          </div>
          <div class="field">
            <label>Tên tác giả mặc định cho bài Blog</label>
            <input v-model="form.defaultAuthor" type="text" />
          </div>
        </div>
        <div class="field">
          <label>Mô tả khu vực Blog</label>
          <textarea v-model="form.blogSectionDescription" rows="2"></textarea>
        </div>
        <div class="grid-2">
          <div class="field">
            <label>Chức danh tác giả mặc định (Author Role)</label>
            <input v-model="form.defaultAuthorRole" type="text" />
          </div>
          <div class="field">
            <label>Tiểu sử tác giả mặc định (Author Bio)</label>
            <textarea v-model="form.defaultAuthorBio" rows="2"></textarea>
          </div>
        </div>

        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 1.1rem 0;" />

        <div class="grid-2">
          <div class="field">
            <label>Tiêu đề SEO Trang Bảo hành (/bao-hanh)</label>
            <input v-model="form.warrantyTitle" type="text" />
          </div>
          <div class="field">
            <label>Tiêu đề SEO Trang Liên hệ (/lien-he)</label>
            <input v-model="form.contactPageTitle" type="text" />
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label>Meta Description Trang Bảo hành</label>
            <textarea v-model="form.warrantyDescription" rows="2"></textarea>
          </div>
          <div class="field">
            <label>Meta Description Trang Liên hệ</label>
            <textarea v-model="form.contactPageDescription" rows="2"></textarea>
          </div>
        </div>
        <div class="field">
          <label>Cam kết chính sách bảo hành nổi bật (hiển thị đầu trang /bao-hanh)</label>
          <textarea v-model="form.warrantyPolicyNote" rows="2"></textarea>
        </div>
      </section>

      <!-- 3. Social Links & QR -->
      <section class="panel-card">
        <div class="section-head">
          <div>
            <h3><i class="fas fa-share-alt"></i> 3. Kênh Mạng xã hội &amp; Mã QR ({{ form.socialLinks.length }} kênh — tự đồng bộ Schema sameAs)</h3>
            <p class="sub-hint">Hiển thị tại mục "Kết nối với Đình Anh", Footer và khai báo Thực thể (Entity) với Google.</p>
          </div>
          <button type="button" class="btn-add" @click="addSocial">
            <i class="fas fa-plus"></i> Thêm kênh MXH
          </button>
        </div>

        <div class="repeat-list">
          <div v-for="(s, idx) in form.socialLinks" :key="s.id + idx" class="repeat-card">
            <div class="repeat-top">
              <label class="switch-label">
                <input v-model="s.enabled" type="checkbox" />
                <strong>{{ s.name || 'Kênh MXH' }}</strong>
              </label>
              <button type="button" class="btn-del" @click="removeSocial(idx)">
                <i class="fas fa-trash"></i>
              </button>
            </div>

            <div class="grid-4">
              <div class="field">
                <label>Tên nền tảng</label>
                <input v-model="s.name" type="text" />
              </div>
              <div class="field">
                <label>Thông tin hiển thị / SĐT / ID</label>
                <input v-model="s.info" type="text" />
              </div>
              <div class="field">
                <label>Đường dẫn (URL)</label>
                <input v-model="s.link" type="text" placeholder="https://..." />
              </div>
              <div class="field">
                <label>Màu đại diện</label>
                <input v-model="s.color" type="text" placeholder="#0068FF" />
              </div>
            </div>

            <div class="grid-2">
              <div class="field">
                <label>Ảnh Icon</label>
                <div class="upload-row">
                  <input v-model="s.iconUrl" type="text" />
                  <label class="btn-upload">
                    <i :class="uploadingField === `icon-${idx}` ? 'fas fa-spinner fa-spin' : 'fas fa-upload'"></i>
                    <input
                      type="file"
                      accept="image/*"
                      style="display: none"
                      @change="handleImageUpload($event, `icon-${idx}`, (u) => (s.iconUrl = u))"
                    />
                  </label>
                </div>
              </div>
              <div class="field">
                <label>Ảnh mã QR (hiện khi bấm vào kênh)</label>
                <div class="upload-row">
                  <input v-model="s.qrUrl" type="text" />
                  <label class="btn-upload">
                    <i :class="uploadingField === `qr-${idx}` ? 'fas fa-spinner fa-spin' : 'fas fa-upload'"></i>
                    <input
                      type="file"
                      accept="image/*"
                      style="display: none"
                      @change="handleImageUpload($event, `qr-${idx}`, (u) => (s.qrUrl = u))"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. Community Cards -->
      <section class="panel-card">
        <div class="section-head">
          <div>
            <h3>
              <i class="fas fa-users"></i> 4. Quản lý Nhóm Cộng đồng ({{ form.communities.length }} nhóm — tùy chỉnh hiển thị &amp; Schema sameAs)
            </h3>
            <p class="sub-hint">
              Hiển thị ở mục "Cộng đồng của {{ form.brandName }}" trên Landing Page &amp; /llms-full.txt. Chỉ những nhóm bật
              <strong>Đưa vào Schema sameAs</strong> mới được khai báo là thực thể chính chủ với Google &amp; AI.
            </p>
          </div>
          <button type="button" class="btn-add" @click="addCommunity">
            <i class="fas fa-plus"></i> Thêm nhóm cộng đồng
          </button>
        </div>

        <div class="repeat-list">
          <div v-for="(c, idx) in form.communities" :key="c.id + idx" class="repeat-card">
            <div class="repeat-top">
              <div class="repeat-toggles">
                <label class="switch-label">
                  <input v-model="c.enabled" type="checkbox" />
                  <strong>{{ c.title || 'Nhóm cộng đồng' }}</strong>
                </label>
                <label class="switch-label is-seo-pill" title="Bật nếu đây là nhóm cộng đồng chính chủ của bạn để đưa vào Schema JSON-LD sameAs">
                  <input v-model="c.includeInSameAs" type="checkbox" />
                  <span>Đưa vào Schema sameAs (chính chủ)</span>
                </label>
              </div>
              <div class="repeat-card-actions">
                <button
                  type="button"
                  class="btn-move"
                  :disabled="idx === 0"
                  title="Đưa lên trên"
                  @click="moveCommunity(idx, -1)"
                >
                  <i class="fas fa-arrow-up"></i>
                </button>
                <button
                  type="button"
                  class="btn-move"
                  :disabled="idx === form.communities.length - 1"
                  title="Đưa xuống dưới"
                  @click="moveCommunity(idx, 1)"
                >
                  <i class="fas fa-arrow-down"></i>
                </button>
                <button type="button" class="btn-del" title="Xóa nhóm" @click="removeCommunity(idx)">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label>Tên nhóm / Tiêu đề thẻ</label>
                <input v-model="c.title" type="text" placeholder="VD: Review & Chuyển nhượng KiotViet" />
              </div>
              <div class="field">
                <label>Mô tả ngắn</label>
                <input v-model="c.desc" type="text" placeholder="VD: Cộng đồng giao lưu, hỗ trợ chủ shop" />
              </div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label>Link nhóm Facebook / Fanpage / Telegram</label>
                <input
                  v-model="c.url"
                  type="url"
                  placeholder="https://www.facebook.com/groups/..."
                />
              </div>
              <div class="field">
                <label>Ảnh cover nhóm</label>
                <div class="upload-row">
                  <img
                    v-if="c.imageUrl"
                    :src="c.imageUrl"
                    :alt="c.title || 'Cover'"
                    class="comm-thumb-preview"
                  />
                  <input v-model="c.imageUrl" type="text" placeholder="/community/... hoặc URL Cloudinary" />
                  <label class="btn-upload">
                    <i :class="uploadingField === `comm-${idx}` ? 'fas fa-spinner fa-spin' : 'fas fa-upload'"></i>
                    <input
                      type="file"
                      accept="image/*"
                      style="display: none"
                      @change="handleImageUpload($event, `comm-${idx}`, (u) => (c.imageUrl = u))"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="bottom-save-bar">
        <button type="button" class="btn-save" :disabled="saving" @click="handleSave">
          <i class="fas fa-save"></i> {{ saving ? 'Đang lưu...' : 'Lưu toàn bộ thông tin liên hệ & SEO' }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.admin-contact {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  max-width: 1120px;
}

.toast-bar {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 999;
  padding: 0.85rem 1.25rem;
  border-radius: 12px;
  color: #fff;
  font-weight: 600;
  font-size: 0.9rem;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.2);
}
.toast-bar.success { background: #059669; }
.toast-bar.error { background: #dc2626; }

.ac-topbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 1rem;
}

.ac-topbar h2 {
  font-size: 1.35rem;
  font-weight: 800;
  color: #0f172a;
}

.ac-topbar p {
  font-size: 0.88rem;
  color: #64748b;
}

.ac-actions {
  display: flex;
  gap: 8px;
}

.btn-save {
  background: var(--kv-green);
  color: #fff;
  border: none;
  padding: 10px 18px;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.btn-ghost {
  background: #fff;
  border: 1px solid #cbd5e1;
  color: #334155;
  padding: 10px 14px;
  border-radius: 10px;
  font-weight: 600;
  cursor: pointer;
}

.btn-add {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: var(--kv-blue);
  padding: 8px 14px;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.panel-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 1.35rem;
}

.panel-card h3 {
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--kv-blue);
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 1rem;
}

.section-head h3 {
  margin-bottom: 2px;
}

.sub-hint {
  font-size: 0.82rem;
  color: #64748b;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
}

.grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.9rem;
}

.grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 0.85rem;
}

.field label {
  font-size: 0.8rem;
  font-weight: 700;
  color: #334155;
}

.field input,
.field textarea {
  width: 100%;
  padding: 0.6rem 0.78rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.88rem;
  font-family: inherit;
  outline: none;
}

.field input:focus,
.field textarea:focus {
  border-color: var(--kv-blue);
}

.upload-row {
  display: flex;
  gap: 6px;
}

.btn-upload {
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: var(--kv-blue);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.repeat-list {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.repeat-card {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 12px;
  padding: 1rem;
}

.repeat-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 0.75rem;
}

.repeat-toggles {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.repeat-card-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.switch-label.is-seo-pill {
  font-size: 0.78rem;
  font-weight: 600;
  color: #0369a1;
  background: #e0f2fe;
  padding: 4px 10px;
  border-radius: 999px;
}

.btn-move {
  background: #fff;
  border: 1px solid #cbd5e1;
  color: #334155;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  cursor: pointer;
}

.btn-move:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.comm-thumb-preview {
  width: 40px;
  height: 36px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  flex-shrink: 0;
}

.btn-del {
  background: #fff;
  border: 1px solid #fecaca;
  color: #dc2626;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  cursor: pointer;
}

.bottom-save-bar {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 900px) {
  .grid-4,
  .grid-3,
  .grid-2 {
    grid-template-columns: 1fr;
  }
}
</style>
