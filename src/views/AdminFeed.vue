<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  fetchFeedPosts,
  saveFeedPost,
  deleteFeedPost,
  FEED_TYPE_META,
  type FeedPostRecord,
  type FeedPostType,
} from '@/services/feedApi'
import { uploadSeoImage } from '@/services/blogApi'

const loading = ref(true)
const saving = ref(false)
const uploading = ref(false)
const importing = ref(false)
const importProgress = ref('')
const fileInputRef = ref<HTMLInputElement | null>(null)
const jsonImportInputRef = ref<HTMLInputElement | null>(null)

const posts = ref<FeedPostRecord[]>([])
const filterType = ref<'all' | FeedPostType>('all')
const imageUrlDraft = ref('')
const toast = ref({ message: '', type: 'success' as 'success' | 'error' })

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { message, type }
  setTimeout(() => {
    toast.value = { message: '', type: 'success' }
  }, 3400)
}

function createEmptyForm() {
  return {
    _key: '',
    ID: '',
    Post_type: 'feedback' as FeedPostType,
    Title: '',
    Customer_Name: '',
    Customer_Tag: '',
    Content: '',
    Images: [] as string[],
    Pinned: false,
    Active: true,
    Sort_order: 0,
    Created_at: 0,
  }
}

const form = ref(createEmptyForm())

const filteredPosts = computed(() => {
  if (filterType.value === 'all') return posts.value
  return posts.value.filter((p) => p.Post_type === filterType.value)
})

async function loadPosts() {
  loading.value = true
  try {
    posts.value = await fetchFeedPosts()
  } catch (err: unknown) {
    showToast(`Không đọc được bảng tin: ${(err as Error)?.message || 'Kiểm tra Firebase Rules.'}`, 'error')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  form.value = createEmptyForm()
  imageUrlDraft.value = ''
}

function startEdit(post: FeedPostRecord) {
  form.value = {
    _key: post._key,
    ID: post.ID,
    Post_type: post.Post_type,
    Title: post.Title,
    Customer_Name: post.Customer_Name,
    Customer_Tag: post.Customer_Tag,
    Content: post.Content,
    Images: [...post.Images],
    Pinned: post.Pinned,
    Active: post.Active,
    Sort_order: post.Sort_order,
    Created_at: post.Created_at,
  }
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function addImageByUrl() {
  const url = imageUrlDraft.value.trim()
  if (!url) return
  if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) {
    showToast('URL ảnh cần bắt đầu bằng https:// hoặc /', 'error')
    return
  }
  form.value.Images.push(url)
  imageUrlDraft.value = ''
}

async function onFilesSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const files = Array.from(input.files || [])
  input.value = ''
  if (!files.length) return
  uploading.value = true
  try {
    for (const file of files) {
      const url = await uploadSeoImage(file, 'feed')
      form.value.Images.push(url)
    }
    showToast(`Đã tải lên ${files.length} ảnh WebP lên Cloudinary thành công!`)
  } catch (err: unknown) {
    showToast(`Tải ảnh thất bại: ${(err as Error)?.message || 'Kiểm tra cấu hình Cloudinary trên Worker.'}`, 'error')
  } finally {
    uploading.value = false
  }
}

function removeImage(idx: number) {
  form.value.Images.splice(idx, 1)
}

function moveImage(idx: number, dir: -1 | 1) {
  const target = idx + dir
  if (target < 0 || target >= form.value.Images.length) return
  const arr = [...form.value.Images]
  const tmp = arr[idx]!
  arr[idx] = arr[target]!
  arr[target] = tmp
  form.value.Images = arr
}

async function handleSave() {
  saving.value = true
  try {
    await saveFeedPost(form.value, form.value._key)
    await loadPosts()
    resetForm()
    showToast('Đã đăng bài lên Bảng tin thành công!')
  } catch (err: unknown) {
    showToast(`Lưu bài thất bại: ${(err as Error)?.message}`, 'error')
  } finally {
    saving.value = false
  }
}

async function handleTogglePin(post: FeedPostRecord) {
  try {
    await saveFeedPost({ ...post, Pinned: !post.Pinned }, post._key)
    await loadPosts()
    showToast(!post.Pinned ? 'Đã ghim bài lên đầu.' : 'Đã bỏ ghim.')
  } catch (err: unknown) {
    showToast(`Lỗi: ${(err as Error)?.message}`, 'error')
  }
}

async function handleToggleActive(post: FeedPostRecord) {
  try {
    await saveFeedPost({ ...post, Active: !post.Active }, post._key)
    await loadPosts()
    showToast(!post.Active ? 'Đã bật hiển thị bài đăng.' : 'Đã ẩn bài đăng.')
  } catch (err: unknown) {
    showToast(`Lỗi: ${(err as Error)?.message}`, 'error')
  }
}

async function handleDelete(post: FeedPostRecord) {
  if (!window.confirm('Xóa bài đăng này khỏi Bảng tin?')) return
  try {
    await deleteFeedPost(post._key)
    await loadPosts()
    showToast('Đã xóa bài khỏi Bảng tin.')
  } catch (err: unknown) {
    showToast(`Xóa thất bại: ${(err as Error)?.message}`, 'error')
  }
}

async function onJsonImportFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  importing.value = true
  importProgress.value = 'Đang đọc file...'
  try {
    const rawText = await file.text()
    const parsed = JSON.parse(rawText)
    const items: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.feed_posts)
        ? parsed.feed_posts
        : Array.isArray(parsed?.posts)
          ? parsed.posts
          : []
    if (!items.length) {
      throw new Error('File JSON không có danh sách bài Bảng tin hợp lệ.')
    }

    const existingById = new Map(posts.value.map((p) => [p.ID, p]))
    let createdCount = 0
    let updatedCount = 0

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i] || {}
      importProgress.value = `Đang nhập ${i + 1}/${items.length}...`
      const id = String(item.ID || '').trim()
      const existing = id ? existingById.get(id) : undefined
      const saved = await saveFeedPost(
        {
          ID: id || existing?.ID || '',
          Post_type: (item.Post_type as FeedPostType) || 'support',
          Title: String(item.Title || ''),
          Customer_Name: String(item.Customer_Name || ''),
          Customer_Tag: String(item.Customer_Tag || ''),
          Content: String(item.Content || ''),
          Images: Array.isArray(item.Images) ? item.Images.map((u) => String(u || '').trim()).filter(Boolean) : [],
          Pinned: Boolean(item.Pinned),
          Active: item.Active !== false,
          Sort_order: Number.isFinite(Number(item.Sort_order)) ? Number(item.Sort_order) : 0,
          Created_at: Number(item.Created_at || existing?.Created_at || 0) || Date.now(),
        },
        existing?._key || '',
      )
      existingById.set(saved.ID, saved)
      if (existing) updatedCount += 1
      else createdCount += 1
    }

    await loadPosts()
    showToast(`Đã nhập ${items.length} bài Bảng tin (${createdCount} mới, ${updatedCount} cập nhật)!`)
  } catch (err: unknown) {
    showToast(`Nhập JSON thất bại: ${(err as Error)?.message || 'Kiểm tra lại định dạng file hoặc quyền Firebase.'}`, 'error')
  } finally {
    importing.value = false
    importProgress.value = ''
  }
}

function formatDateVi(ts: number): string {
  if (!ts) return ''
  try {
    return new Date(ts).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

onMounted(() => {
  loadPosts()
})
</script>

<template>
  <div class="admin-feed">
    <div v-if="toast.message" class="toast-bar" :class="toast.type">
      {{ toast.message }}
    </div>

    <div class="feed-admin-grid">
      <!-- Left: Quick Composer -->
      <section class="panel-card composer-card">
        <div class="card-head">
          <h3>
            <i class="fas fa-plus-circle"></i>
            {{ form._key ? 'Chỉnh sửa bài Bảng tin' : 'Đăng bài Bảng tin / Feedback mới' }}
          </h3>
          <button v-if="form._key" type="button" class="btn-ghost" @click="resetForm">Hủy sửa</button>
        </div>

        <div class="field">
          <label>Loại bài đăng</label>
          <div class="type-selector">
            <button
              v-for="(meta, key) in FEED_TYPE_META"
              :key="key"
              type="button"
              class="type-opt"
              :class="{ active: form.Post_type === key }"
              @click="form.Post_type = key as FeedPostType"
            >
              <i :class="meta.icon"></i> {{ meta.label }}
            </button>
          </div>
        </div>

        <div class="field">
          <label>Tiêu đề ngắn (tùy chọn)</label>
          <input
            v-model="form.Title"
            type="text"
            placeholder="VD: Bàn giao máy POS & KiotViet cho chuỗi Cafe Quận 3"
          />
        </div>

        <div class="two-col">
          <div class="field">
            <label>Tên khách hàng / Cửa hàng (tùy chọn)</label>
            <input v-model="form.Customer_Name" type="text" placeholder="VD: Anh Minh – Siêu thị Mini Bình Thạnh" />
          </div>
          <div class="field">
            <label>Nhãn ngành hàng (tùy chọn)</label>
            <input v-model="form.Customer_Tag" type="text" placeholder="VD: Ngành Bán lẻ / F&B / Spa" />
          </div>
        </div>

        <div class="field">
          <label>Nội dung mô tả / Cảm nhận khách hàng</label>
          <textarea
            v-model="form.Content"
            rows="4"
            placeholder="Chia sẻ câu chuyện hỗ trợ khách hàng, ảnh màn hình feedback hoặc tin khuyến mãi mới nhất..."
          ></textarea>
        </div>

        <!-- Multi-image uploader -->
        <div class="field">
          <label>Hình ảnh đính kèm ({{ form.Images.length }} ảnh — hỗ trợ chọn nhiều ảnh cùng lúc)</label>
          <div class="upload-bar">
            <button
              type="button"
              class="btn-upload-multi"
              :disabled="uploading"
              @click="fileInputRef?.click()"
            >
              <i :class="uploading ? 'fas fa-spinner fa-spin' : 'fas fa-images'"></i>
              {{ uploading ? 'Đang nén & tải ảnh WebP...' : 'Chọn nhiều ảnh từ máy' }}
            </button>
            <input
              ref="fileInputRef"
              type="file"
              accept="image/*"
              multiple
              style="display: none"
              @change="onFilesSelected"
            />
          </div>
          <div class="url-add-row">
            <input
              v-model="imageUrlDraft"
              type="text"
              placeholder="Hoặc dán URL ảnh (https://...) rồi bấm Thêm"
              @keydown.enter.prevent="addImageByUrl"
            />
            <button type="button" class="btn-secondary" @click="addImageByUrl">Thêm</button>
          </div>

          <div v-if="form.Images.length > 0" class="thumb-grid">
            <div v-for="(img, idx) in form.Images" :key="img + idx" class="thumb-item">
              <img :src="img" alt="Preview" />
              <div class="thumb-actions">
                <button type="button" :disabled="idx === 0" title="Sang trái" @click="moveImage(idx, -1)">
                  <i class="fas fa-arrow-left"></i>
                </button>
                <button
                  type="button"
                  :disabled="idx === form.Images.length - 1"
                  title="Sang phải"
                  @click="moveImage(idx, 1)"
                >
                  <i class="fas fa-arrow-right"></i>
                </button>
                <button type="button" class="del" title="Xóa ảnh" @click="removeImage(idx)">
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="checks-row">
          <label class="inline-check">
            <input v-model="form.Pinned" type="checkbox" /> Ghim lên đầu Bảng tin
          </label>
          <label class="inline-check">
            <input v-model="form.Active" type="checkbox" /> Hiển thị công khai
          </label>
        </div>

        <button type="button" class="btn-submit" :disabled="saving || uploading" @click="handleSave">
          <i class="fas fa-paper-plane"></i>
          {{ saving ? 'Đang lưu...' : form._key ? 'Cập nhật bài đăng' : 'Đăng lên Bảng tin ngay' }}
        </button>
      </section>

      <!-- Right: Posted List -->
      <section class="panel-card list-card">
        <div class="card-head">
          <h3>Danh sách bài đã đăng ({{ posts.length }})</h3>
          <div class="head-actions">
            <input
              ref="jsonImportInputRef"
              type="file"
              accept=".json,application/json"
              hidden
              @change="onJsonImportFile"
            />
            <button
              type="button"
              class="btn-import"
              :disabled="importing"
              @click="jsonImportInputRef?.click()"
            >
              <i class="fas fa-file-import"></i>
              {{ importing ? importProgress || 'Đang nhập...' : 'Nhập JSON' }}
            </button>
            <select v-model="filterType" class="filter-select">
              <option value="all">Tất cả loại bài</option>
              <option v-for="(meta, key) in FEED_TYPE_META" :key="key" :value="key">
                {{ meta.label }}
              </option>
            </select>
          </div>
        </div>

        <div v-if="loading" class="empty-msg">Đang tải danh sách Bảng tin...</div>
        <div v-else-if="filteredPosts.length === 0" class="empty-msg">
          Chưa có bài đăng nào. Hãy đăng ảnh hỗ trợ hoặc feedback đầu tiên ở cột bên trái!
        </div>

        <div v-else class="post-list">
          <div
            v-for="p in filteredPosts"
            :key="p._key"
            class="post-row"
            :class="{ hiddenPost: !p.Active }"
          >
            <div class="post-row-top">
              <div class="badges">
                <span
                  class="type-badge"
                  :style="{
                    backgroundColor: FEED_TYPE_META[p.Post_type].bg,
                    color: FEED_TYPE_META[p.Post_type].color,
                  }"
                >
                  {{ FEED_TYPE_META[p.Post_type].label }}
                </span>
                <span v-if="p.Pinned" class="pin-badge"><i class="fas fa-thumbtack"></i> Ghim</span>
                <span v-if="!p.Active" class="hide-badge">Đang ẩn</span>
              </div>
              <span class="time-text">{{ formatDateVi(p.Created_at) }}</span>
            </div>

            <strong v-if="p.Title" class="row-title">{{ p.Title }}</strong>
            <div v-if="p.Customer_Name" class="row-cust">
              <i class="fas fa-store"></i> {{ p.Customer_Name }}
              <span v-if="p.Customer_Tag">· {{ p.Customer_Tag }}</span>
            </div>
            <p v-if="p.Content" class="row-content">{{ p.Content }}</p>

            <div v-if="p.Images.length > 0" class="row-thumbs">
              <img v-for="(im, i) in p.Images.slice(0, 4)" :key="im + i" :src="im" alt="Ảnh" />
              <span v-if="p.Images.length > 4" class="more-cnt">+{{ p.Images.length - 4 }}</span>
            </div>

            <div class="row-actions">
              <button type="button" class="btn-sm" @click="startEdit(p)">
                <i class="fas fa-edit"></i> Sửa
              </button>
              <a :href="`/bang-tin/${p.ID}`" target="_blank" class="btn-sm">
                <i class="fas fa-external-link-alt"></i> Xem
              </a>
              <button type="button" class="btn-sm" @click="handleTogglePin(p)">
                <i class="fas fa-thumbtack"></i> {{ p.Pinned ? 'Bỏ ghim' : 'Ghim' }}
              </button>
              <button type="button" class="btn-sm" @click="handleToggleActive(p)">
                <i :class="p.Active ? 'far fa-eye-slash' : 'far fa-eye'"></i>
                {{ p.Active ? 'Ẩn' : 'Hiện' }}
              </button>
              <button type="button" class="btn-sm danger" @click="handleDelete(p)">
                <i class="fas fa-trash"></i> Xóa
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.admin-feed {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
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

.feed-admin-grid {
  display: grid;
  grid-template-columns: 460px minmax(0, 1fr);
  gap: 1.25rem;
  align-items: start;
}

.panel-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 1.35rem;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 1rem;
}

.head-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-import {
  background: #eff6ff;
  color: var(--kv-blue);
  border: 1px solid #bfdbfe;
  padding: 7px 12px;
  border-radius: 9px;
  font-weight: 700;
  font-size: 0.82rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn-import:disabled {
  opacity: 0.6;
  cursor: wait;
}

.card-head h3 {
  font-size: 1.04rem;
  font-weight: 800;
  color: #0f172a;
  display: flex;
  align-items: center;
  gap: 8px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 0.9rem;
}

.field label {
  font-size: 0.82rem;
  font-weight: 700;
  color: #334155;
}

.field input,
.field textarea,
.filter-select {
  width: 100%;
  padding: 0.6rem 0.78rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.88rem;
  font-family: inherit;
  outline: none;
}

.filter-select {
  width: auto;
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.type-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.type-opt {
  flex: 1;
  min-width: 120px;
  padding: 7px 10px;
  border-radius: 9px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}

.type-opt.active {
  background: var(--kv-blue);
  border-color: var(--kv-blue);
  color: #fff;
}

.upload-bar {
  margin-bottom: 6px;
}

.btn-upload-multi {
  width: 100%;
  padding: 9px 14px;
  border-radius: 10px;
  border: 1.5px dashed var(--kv-blue);
  background: #eff6ff;
  color: var(--kv-blue);
  font-weight: 700;
  font-size: 0.86rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.url-add-row {
  display: flex;
  gap: 6px;
}

.btn-secondary {
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #0f172a;
  padding: 0 14px;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
}

.btn-ghost {
  background: #f1f5f9;
  border: none;
  padding: 6px 12px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
}

.thumb-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
}

.thumb-item {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  aspect-ratio: 4 / 3;
}

.thumb-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb-actions {
  position: absolute;
  bottom: 4px;
  left: 4px;
  right: 4px;
  display: flex;
  justify-content: space-between;
  gap: 3px;
}

.thumb-actions button {
  flex: 1;
  border: none;
  border-radius: 5px;
  background: rgba(15, 23, 42, 0.72);
  color: #fff;
  font-size: 0.7rem;
  padding: 3px;
  cursor: pointer;
}

.thumb-actions button.del {
  background: rgba(220, 38, 38, 0.88);
}

.checks-row {
  display: flex;
  gap: 1.25rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.inline-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-submit {
  width: 100%;
  padding: 11px 16px;
  border-radius: 12px;
  border: none;
  background: var(--kv-green);
  color: #fff;
  font-weight: 800;
  font-size: 0.94rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.empty-msg {
  padding: 2.5rem 1rem;
  text-align: center;
  color: #64748b;
  font-size: 0.9rem;
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.post-row {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1rem;
  background: #f8fafc;
}

.post-row.hiddenPost {
  opacity: 0.65;
}

.post-row-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 0.5rem;
}

.badges {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.type-badge,
.pin-badge,
.hide-badge {
  font-size: 0.74rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
}

.pin-badge { background: #fef3c7; color: #b45309; }
.hide-badge { background: #e2e8f0; color: #475569; }

.time-text {
  font-size: 0.76rem;
  color: #64748b;
}

.row-title {
  display: block;
  font-size: 0.96rem;
  color: #0f172a;
  margin-bottom: 3px;
}

.row-cust {
  font-size: 0.82rem;
  color: var(--kv-blue);
  font-weight: 600;
  margin-bottom: 4px;
}

.row-content {
  font-size: 0.88rem;
  color: #334155;
  line-height: 1.55;
  white-space: pre-line;
  margin-bottom: 0.65rem;
}

.row-thumbs {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 0.75rem;
}

.row-thumbs img {
  width: 64px;
  height: 48px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
}

.more-cnt {
  font-size: 0.78rem;
  font-weight: 700;
  color: #475569;
}

.row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.btn-sm {
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.btn-sm.danger {
  color: #dc2626;
  border-color: #fecaca;
}

@media (max-width: 1080px) {
  .feed-admin-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .two-col {
    grid-template-columns: 1fr;
  }
}
</style>
