<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import BlogTipTapEditor from '@/components/BlogTipTapEditor.vue'
import AdminBlogTocBox from '@/components/AdminBlogTocBox.vue'
import AdminBlogSidebarBox from '@/components/AdminBlogSidebarBox.vue'
import { useSiteContact } from '@/services/siteConfig'
import {
  fetchBlogCategories,
  fetchBlogPosts,
  saveBlogCategory,
  deleteBlogCategory,
  seedDefaultBlogCategories,
  saveBlogPost,
  deleteBlogPost,
  uploadSeoImage,
  type BlogCategoryRecord,
  type BlogPostRecord,
  type BlogFaqItem,
} from '@/services/blogApi'
import {
  DEFAULT_TOC_TITLE,
  DEFAULT_TOC_COUNT_LABEL,
  normalizePostSidebarOverride,
  slugifyVi,
  analyzePostSeo,
  buildAutoExcerpt,
} from '@/utils/blogSeo.js'
import { resolveSiteOrigin, type PostSidebarOverride } from '@/utils/siteDefaults.js'

const { siteContact } = useSiteContact()

const activeTab = ref<'list' | 'categories' | 'sidebar' | 'editor'>('list')
const loading = ref(true)
const saving = ref(false)
const uploadingCover = ref(false)
const importingJson = ref(false)
const importProgress = ref('')
const coverInputRef = ref<HTMLInputElement | null>(null)
const jsonImportInputRef = ref<HTMLInputElement | null>(null)

const posts = ref<BlogPostRecord[]>([])
const categories = ref<BlogCategoryRecord[]>([])

const statusFilter = ref<'all' | 'published' | 'draft' | 'hidden'>('all')
const categoryFilter = ref('')
const searchQuery = ref('')

const toast = ref({ message: '', type: 'success' as 'success' | 'error' })
let toastTimer: ReturnType<typeof setTimeout> | null = null
function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { message, type }
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = { message: '', type: 'success' }
  }, 3600)
}

// Category form
const catForm = ref({
  _key: '',
  ID: '',
  Name: '',
  Slug: '',
  Description: '',
  Order: 0,
})
const catAutoSlug = ref(true)

// Post editor form
interface PostFormState {
  _key: string
  ID: string
  Title: string
  Slug: string
  Category_ID: string
  Category_Name: string
  Category_Slug: string
  Tags: string
  Excerpt: string
  Content_HTML: string
  Featured_Image: string
  Featured_Alt: string
  Status: 'published' | 'draft' | 'hidden'
  Author: string
  Author_Role: string
  Author_Bio: string
  Author_Avatar: string
  FAQ_Items: BlogFaqItem[]
  References: string
  Focus_Keyword: string
  SEO_Title: string
  SEO_Description: string
  Canonical_URL: string
  Robots: string
  TOC_Enabled: boolean
  TOC_Max_Level: number
  TOC_Default_Open: boolean
  TOC_Title: string
  TOC_Count_Label: string
  TOC_Show_Count: boolean
  TOC_Custom_Labels: Record<string, string>
  TOC_Hidden_Ids: string[]
  Sidebar_Featured_Mode: 'global' | 'auto' | 'manual' | 'hidden'
  Sidebar_Featured_Title: string
  Sidebar_Featured_Ids: string[]
  Sidebar_Override: PostSidebarOverride
  Pinned: boolean
  Sort_order: number
  Created_at: number
  Published_at: number
}

function createEmptyPostForm(): PostFormState {
  const c = siteContact.value
  return {
    _key: '',
    ID: '',
    Title: '',
    Slug: '',
    Category_ID: categories.value[0]?.ID || '',
    Category_Name: categories.value[0]?.Name || '',
    Category_Slug: categories.value[0]?.Slug || '',
    Tags: '',
    Excerpt: '',
    Content_HTML: '',
    Featured_Image: '',
    Featured_Alt: '',
    Status: 'draft',
    Author: c.defaultAuthor,
    Author_Role: c.defaultAuthorRole,
    Author_Bio: c.defaultAuthorBio,
    Author_Avatar: '',
    FAQ_Items: [],
    References: '',
    Focus_Keyword: '',
    SEO_Title: '',
    SEO_Description: '',
    Canonical_URL: '',
    Robots: 'index, follow',
    TOC_Enabled: true,
    TOC_Max_Level: 3,
    TOC_Default_Open: true,
    TOC_Title: DEFAULT_TOC_TITLE,
    TOC_Count_Label: DEFAULT_TOC_COUNT_LABEL,
    TOC_Show_Count: true,
    TOC_Custom_Labels: {},
    TOC_Hidden_Ids: [],
    Sidebar_Featured_Mode: 'global',
    Sidebar_Featured_Title: '',
    Sidebar_Featured_Ids: [],
    Sidebar_Override: normalizePostSidebarOverride({}),
    Pinned: false,
    Sort_order: posts.value.length + 1,
    Created_at: 0,
    Published_at: 0,
  }
}

const form = ref<PostFormState>(createEmptyPostForm())
const autoSlug = ref(true)
const serpMode = ref<'desktop' | 'mobile'>('desktop')
const showAdvanced = ref(false)

const siteOrigin = computed(() =>
  resolveSiteOrigin(
    siteContact.value,
    typeof window !== 'undefined' ? window.location.origin : 'https://dakv88.site',
  ),
)

const seoReport = computed(() => analyzePostSeo(form.value, siteOrigin.value))

const serpTitle = computed(() => form.value.SEO_Title || form.value.Title || 'Tiêu đề bài viết chuẩn SEO')
const serpDesc = computed(
  () =>
    form.value.SEO_Description ||
    form.value.Excerpt ||
    buildAutoExcerpt(form.value.Content_HTML, 155) ||
    'Mô tả Meta Description sẽ hiển thị tại đây trên kết quả tìm kiếm Google...',
)
const serpUrl = computed(() => {
  const host = siteOrigin.value.replace(/^https?:\/\//, '')
  return `${host} › blog › ${form.value.Slug || 'duong-dan-bai-viet'}`
})

watch(
  () => form.value.Title,
  (val) => {
    if (autoSlug.value && !form.value._key) {
      form.value.Slug = slugifyVi(val)
    }
  },
)

watch(
  () => catForm.value.Name,
  (val) => {
    if (catAutoSlug.value && !catForm.value._key) {
      catForm.value.Slug = slugifyVi(val)
    }
  },
)

const filteredPosts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return posts.value.filter((p) => {
    if (statusFilter.value !== 'all' && p.Status !== statusFilter.value) return false
    if (categoryFilter.value && p.Category_ID !== categoryFilter.value) return false
    if (!q) return true
    return `${p.Title} ${p.Slug} ${p.Focus_Keyword} ${p.Category_Name}`.toLowerCase().includes(q)
  })
})

const stats = computed(() => {
  const total = posts.value.length
  const published = posts.value.filter((p) => p.Status === 'published').length
  const draft = posts.value.filter((p) => p.Status === 'draft').length
  const avgScore =
    total > 0
      ? Math.round(posts.value.reduce((acc, p) => acc + (Number(p.SEO_Score) || 0), 0) / total)
      : 0
  return { total, published, draft, avgScore }
})

async function loadAll() {
  loading.value = true
  try {
    const [cats, list] = await Promise.all([
      fetchBlogCategories(),
      fetchBlogPosts(siteContact.value),
    ])
    categories.value = cats
    posts.value = list
  } catch (err: unknown) {
    showToast(
      `Không đọc được Firebase: ${(err as Error)?.message || 'Kiểm tra Database Rules.'}`,
      'error',
    )
  } finally {
    loading.value = false
  }
}

function openCreatePost() {
  form.value = createEmptyPostForm()
  autoSlug.value = true
  showAdvanced.value = false
  activeTab.value = 'editor'
}

function openEditPost(post: BlogPostRecord) {
  form.value = {
    _key: post._key,
    ID: post.ID,
    Title: post.Title,
    Slug: post.Slug,
    Category_ID: post.Category_ID,
    Category_Name: post.Category_Name,
    Category_Slug: post.Category_Slug,
    Tags: post.Tags,
    Excerpt: post.Excerpt,
    Content_HTML: post.Content_HTML,
    Featured_Image: post.Featured_Image,
    Featured_Alt: post.Featured_Alt,
    Status: post.Status,
    Author: post.Author,
    Author_Role: post.Author_Role,
    Author_Bio: post.Author_Bio,
    Author_Avatar: post.Author_Avatar,
    FAQ_Items: (post.FAQ_Items || []).map((f) => ({ q: f.q, a: f.a })),
    References: post.References,
    Focus_Keyword: post.Focus_Keyword,
    SEO_Title: post.SEO_Title,
    SEO_Description: post.SEO_Description,
    Canonical_URL: post.Canonical_URL,
    Robots: post.Robots,
    TOC_Enabled: post.TOC_Enabled,
    TOC_Max_Level: post.TOC_Max_Level,
    TOC_Default_Open: post.TOC_Default_Open,
    TOC_Title: post.TOC_Title,
    TOC_Count_Label: post.TOC_Count_Label || DEFAULT_TOC_COUNT_LABEL,
    TOC_Show_Count: post.TOC_Show_Count !== false,
    TOC_Custom_Labels: { ...post.TOC_Custom_Labels },
    TOC_Hidden_Ids: [...(post.TOC_Hidden_Ids || [])],
    Sidebar_Featured_Mode: post.Sidebar_Featured_Mode || 'global',
    Sidebar_Featured_Title: post.Sidebar_Featured_Title || '',
    Sidebar_Featured_Ids: [...(post.Sidebar_Featured_Ids || [])],
    Sidebar_Override: normalizePostSidebarOverride(post),
    Pinned: post.Pinned,
    Sort_order: post.Sort_order,
    Created_at: post.Created_at,
    Published_at: post.Published_at,
  }
  autoSlug.value = false
  activeTab.value = 'editor'
}

function onSelectCategory(catId: string) {
  const cat = categories.value.find((c) => c.ID === catId)
  form.value.Category_ID = cat?.ID || ''
  form.value.Category_Name = cat?.Name || ''
  form.value.Category_Slug = cat?.Slug || ''
}

function addFaq() {
  form.value.FAQ_Items.push({ q: '', a: '' })
}

function removeFaq(idx: number) {
  form.value.FAQ_Items.splice(idx, 1)
}

async function onCoverFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  uploadingCover.value = true
  try {
    const url = await uploadSeoImage(file, 'blog')
    form.value.Featured_Image = url
    if (!form.value.Featured_Alt && form.value.Title) {
      form.value.Featured_Alt = form.value.Title
    }
    showToast('Đã tải ảnh đại diện chuẩn WebP lên Cloudinary!')
  } catch (err: unknown) {
    showToast(`Upload ảnh lỗi: ${(err as Error)?.message || 'Kiểm tra cấu hình Cloudinary trên Worker.'}`, 'error')
  } finally {
    uploadingCover.value = false
  }
}

async function handleSavePost(overrideStatus?: 'published' | 'draft' | 'hidden') {
  if (overrideStatus) {
    form.value.Status = overrideStatus
  }
  saving.value = true
  try {
    const saved = await saveBlogPost(form.value, form.value._key, siteOrigin.value)
    form.value._key = saved._key
    form.value.ID = saved.ID
    form.value.Slug = saved.Slug
    form.value.Created_at = saved.Created_at
    form.value.Published_at = saved.Published_at
    await loadAll()
    showToast(
      saved.Status === 'published'
        ? `Đã xuất bản bài viết "${saved.Title}" (Điểm SEO: ${saved.SEO_Score}/100)!`
        : `Đã lưu nháp "${saved.Title}" (Điểm SEO: ${saved.SEO_Score}/100).`,
    )
  } catch (err: unknown) {
    showToast(`Lưu bài thất bại: ${(err as Error)?.message || 'Lỗi Firebase.'}`, 'error')
  } finally {
    saving.value = false
  }
}

async function handleDeletePost(post: BlogPostRecord) {
  if (!window.confirm(`Xóa vĩnh viễn bài viết "${post.Title}"?`)) return
  try {
    await deleteBlogPost(post._key)
    await loadAll()
    showToast('Đã xóa bài viết.')
  } catch (err: unknown) {
    showToast(`Xóa thất bại: ${(err as Error)?.message}`, 'error')
  }
}

async function handleTogglePin(post: BlogPostRecord) {
  try {
    await saveBlogPost({ ...post, Pinned: !post.Pinned }, post._key, siteOrigin.value)
    await loadAll()
    showToast(!post.Pinned ? 'Đã ghim bài viết lên đầu.' : 'Đã bỏ ghim bài viết.')
  } catch (err: unknown) {
    showToast(`Lỗi cập nhật ghim: ${(err as Error)?.message}`, 'error')
  }
}

// Category CRUD
function resetCatForm() {
  catForm.value = { _key: '', ID: '', Name: '', Slug: '', Description: '', Order: categories.value.length + 1 }
  catAutoSlug.value = true
}

function editCategory(cat: BlogCategoryRecord) {
  catForm.value = {
    _key: cat._key,
    ID: cat.ID,
    Name: cat.Name,
    Slug: cat.Slug,
    Description: cat.Description,
    Order: cat.Order,
  }
  catAutoSlug.value = false
}

async function handleSaveCategory() {
  saving.value = true
  try {
    await saveBlogCategory(catForm.value, catForm.value._key)
    await loadAll()
    resetCatForm()
    showToast('Đã lưu chuyên mục Blog!')
  } catch (err: unknown) {
    showToast(`Lỗi lưu chuyên mục: ${(err as Error)?.message}`, 'error')
  } finally {
    saving.value = false
  }
}

async function handleDeleteCategory(cat: BlogCategoryRecord) {
  if (!window.confirm(`Xóa chuyên mục "${cat.Name}"?`)) return
  try {
    await deleteBlogCategory(cat._key)
    await loadAll()
    showToast('Đã xóa chuyên mục.')
  } catch (err: unknown) {
    showToast(`Lỗi xóa chuyên mục: ${(err as Error)?.message}`, 'error')
  }
}

async function handleSeedCategories() {
  saving.value = true
  try {
    await seedDefaultBlogCategories()
    await loadAll()
    showToast('Đã khởi tạo 4 chuyên mục chuẩn SEO KiotViet!')
  } catch (err: unknown) {
    showToast(`Khởi tạo thất bại: ${(err as Error)?.message}`, 'error')
  } finally {
    saving.value = false
  }
}

async function onJsonImportFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  importingJson.value = true
  importProgress.value = 'Đang đọc file...'
  try {
    const rawText = await file.text()
    const parsed = JSON.parse(rawText)
    const rawCats: Record<string, unknown>[] = Array.isArray(parsed?.categories)
      ? parsed.categories
      : Array.isArray(parsed?.blog_categories)
        ? parsed.blog_categories
        : []
    const rawPosts: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.posts)
        ? parsed.posts
        : Array.isArray(parsed?.blog_posts)
          ? parsed.blog_posts
          : []

    if (!rawCats.length && !rawPosts.length) {
      throw new Error('File JSON không chứa danh mục (categories) hay bài viết (posts) hợp lệ.')
    }

    const catBySlug = new Map(categories.value.map((c) => [c.Slug, c]))
    const catById = new Map(categories.value.map((c) => [c.ID, c]))
    let catSavedCount = 0

    for (let i = 0; i < rawCats.length; i += 1) {
      const item = rawCats[i] || {}
      importProgress.value = `Chuyên mục ${i + 1}/${rawCats.length}...`
      const name = String(item.Name || '').trim()
      if (!name) continue
      const slug = slugifyVi(String(item.Slug || name))
      const id = String(item.ID || '').trim()
      const existing: BlogCategoryRecord | undefined =
        (id ? catById.get(id) : undefined) || (slug ? catBySlug.get(slug) : undefined)
      const savedCat = await saveBlogCategory(
        {
          ID: id || existing?.ID || '',
          Name: name,
          Slug: slug,
          Description: String(item.Description || ''),
          Order: Number.isFinite(Number(item.Order)) ? Number(item.Order) : i + 1,
        },
        existing?._key || '',
      )
      catBySlug.set(savedCat.Slug, savedCat)
      catById.set(savedCat.ID, savedCat)
      catSavedCount += 1
    }

    const postBySlug = new Map(posts.value.map((p) => [p.Slug, p]))
    const postById = new Map(posts.value.map((p) => [p.ID, p]))
    let postCreated = 0
    let postUpdated = 0

    for (let i = 0; i < rawPosts.length; i += 1) {
      const item = rawPosts[i] || {}
      importProgress.value = `Bài viết ${i + 1}/${rawPosts.length}...`
      const title = String(item.Title || '').trim()
      if (!title) continue
      const slug = slugifyVi(String(item.Slug || title))
      const id = String(item.ID || '').trim()
      const existing: BlogPostRecord | undefined =
        (slug ? postBySlug.get(slug) : undefined) || (id ? postById.get(id) : undefined)

      const matchedCat =
        catById.get(String(item.Category_ID || '').trim()) ||
        catBySlug.get(slugifyVi(String(item.Category_Slug || item.Category_Name || '')))

      const rawFaq = Array.isArray(item.FAQ_Items)
        ? item.FAQ_Items.map((f: unknown) => {
            const obj = f as Record<string, unknown>
            return { q: String(obj?.q || obj?.question || '').trim(), a: String(obj?.a || obj?.answer || '').trim() }
          }).filter((f) => f.q && f.a)
        : []

      const savedPost = await saveBlogPost(
        {
          ID: id || existing?.ID || '',
          Title: title,
          Slug: slug,
          Category_ID: matchedCat?.ID || String(item.Category_ID || ''),
          Category_Name: matchedCat?.Name || String(item.Category_Name || ''),
          Category_Slug: matchedCat?.Slug || String(item.Category_Slug || ''),
          Tags: Array.isArray(item.Tags) ? item.Tags.join(', ') : String(item.Tags || ''),
          Excerpt: String(item.Excerpt || ''),
          Content_HTML: String(item.Content_HTML || ''),
          Featured_Image: String(item.Featured_Image || ''),
          Featured_Alt: String(item.Featured_Alt || title),
          Status: (item.Status as 'published' | 'draft' | 'hidden') || 'published',
          Author: String(item.Author || siteContact.value.defaultAuthor || ''),
          Author_Role: String(item.Author_Role || siteContact.value.defaultAuthorRole || ''),
          Author_Bio: String(item.Author_Bio || siteContact.value.defaultAuthorBio || ''),
          Author_Avatar: String(item.Author_Avatar || siteContact.value.logoPrimary || ''),
          FAQ_Items: rawFaq,
          References: String(item.References || ''),
          Focus_Keyword: String(item.Focus_Keyword || ''),
          SEO_Title: String(item.SEO_Title || ''),
          SEO_Description: String(item.SEO_Description || ''),
          Canonical_URL: String(item.Canonical_URL || ''),
          Robots: String(item.Robots || 'index, follow'),
          TOC_Enabled: item.TOC_Enabled !== false,
          TOC_Max_Level: Number(item.TOC_Max_Level || 3) || 3,
          TOC_Default_Open: item.TOC_Default_Open !== false,
          TOC_Title: String(item.TOC_Title || DEFAULT_TOC_TITLE),
          TOC_Count_Label: String(item.TOC_Count_Label || DEFAULT_TOC_COUNT_LABEL),
          TOC_Show_Count: item.TOC_Show_Count !== false,
          TOC_Custom_Labels:
            item.TOC_Custom_Labels && typeof item.TOC_Custom_Labels === 'object'
              ? (item.TOC_Custom_Labels as Record<string, string>)
              : {},
          TOC_Hidden_Ids: Array.isArray(item.TOC_Hidden_Ids) ? (item.TOC_Hidden_Ids as string[]) : [],
          Sidebar_Override: normalizePostSidebarOverride(item),
          Pinned: Boolean(item.Pinned),
          Sort_order: Number.isFinite(Number(item.Sort_order)) ? Number(item.Sort_order) : 0,
          Created_at: Number(item.Created_at || existing?.Created_at || 0) || Date.now(),
          Published_at: Number(item.Published_at || existing?.Published_at || 0) || Date.now(),
        },
        existing?._key || '',
        siteOrigin.value,
      )
      postBySlug.set(savedPost.Slug, savedPost)
      postById.set(savedPost.ID, savedPost)
      if (existing) postUpdated += 1
      else postCreated += 1
    }

    await loadAll()
    showToast(
      `Đã nhập xong: ${catSavedCount} chuyên mục, ${rawPosts.length} bài Blog (${postCreated} mới, ${postUpdated} cập nhật)!`,
    )
  } catch (err: unknown) {
    showToast(
      `Nhập JSON thất bại: ${(err as Error)?.message || 'Kiểm tra file JSON hoặc quyền Firebase.'}`,
      'error',
    )
  } finally {
    importingJson.value = false
    importProgress.value = ''
  }
}

onMounted(() => {
  loadAll()
})
</script>

<template>
  <div class="admin-blog">
    <div v-if="toast.message" class="toast-bar" :class="toast.type">
      {{ toast.message }}
    </div>

    <!-- Header Tabs -->
    <div class="ab-header">
      <div class="tab-pills">
        <button type="button" :class="{ active: activeTab === 'list' }" @click="activeTab = 'list'">
          <i class="fas fa-list"></i> Danh sách bài ({{ posts.length }})
        </button>
        <button type="button" :class="{ active: activeTab === 'categories' }" @click="activeTab = 'categories'">
          <i class="fas fa-folder-open"></i> Chuyên mục Silo ({{ categories.length }})
        </button>
        <button type="button" :class="{ active: activeTab === 'sidebar' }" @click="activeTab = 'sidebar'">
          <i class="fas fa-columns"></i> Cấu hình Sidebar ({{ siteContact.blogSidebarConfig?.enabled !== false ? 'Bật' : 'Tắt' }})
        </button>
        <button v-if="activeTab === 'editor'" type="button" class="active">
          <i class="fas fa-pen"></i> {{ form._key ? 'Đang sửa bài' : 'Soạn bài mới' }}
        </button>
      </div>

      <div class="ab-header-actions">
        <input
          ref="jsonImportInputRef"
          type="file"
          accept=".json,application/json"
          hidden
          @change="onJsonImportFile"
        />
        <button
          type="button"
          class="btn-secondary"
          :disabled="importingJson"
          @click="jsonImportInputRef?.click()"
        >
          <i class="fas fa-file-import"></i>
          {{ importingJson ? importProgress || 'Đang nhập...' : 'Nhập JSON hàng loạt' }}
        </button>
        <button type="button" class="btn-primary" @click="openCreatePost">
          <i class="fas fa-plus"></i> Viết bài chuẩn SEO mới
        </button>
      </div>
    </div>

    <!-- TAB 1: LIST -->
    <div v-if="activeTab === 'list'" class="ab-section">
      <div class="stats-row">
        <div class="stat-card"><span>Tổng bài viết</span><strong>{{ stats.total }}</strong></div>
        <div class="stat-card green"><span>Đã xuất bản</span><strong>{{ stats.published }}</strong></div>
        <div class="stat-card amber"><span>Bản nháp</span><strong>{{ stats.draft }}</strong></div>
        <div class="stat-card blue"><span>Điểm SEO trung bình</span><strong>{{ stats.avgScore }}/100</strong></div>
      </div>

      <div class="filter-bar">
        <div class="filter-tabs">
          <button type="button" :class="{ active: statusFilter === 'all' }" @click="statusFilter = 'all'">Tất cả</button>
          <button type="button" :class="{ active: statusFilter === 'published' }" @click="statusFilter = 'published'">Đã đăng</button>
          <button type="button" :class="{ active: statusFilter === 'draft' }" @click="statusFilter = 'draft'">Nháp</button>
          <button type="button" :class="{ active: statusFilter === 'hidden' }" @click="statusFilter = 'hidden'">Ẩn</button>
        </div>

        <select v-model="categoryFilter" class="filter-select">
          <option value="">Tất cả chuyên mục</option>
          <option v-for="c in categories" :key="c.ID" :value="c.ID">{{ c.Name }}</option>
        </select>

        <input v-model="searchQuery" type="search" class="filter-search" placeholder="Tìm tiêu đề, từ khóa chính..." />
      </div>

      <div v-if="categories.length === 0 && !loading" class="seed-banner">
        <span>Chưa có chuyên mục Blog nào trên Firebase. Bạn có muốn tạo nhanh 4 chuyên mục KiotViet chuẩn Silo không?</span>
        <button type="button" class="btn-secondary" :disabled="saving" @click="handleSeedCategories">
          <i class="fas fa-magic"></i> Tạo 4 chuyên mục mẫu
        </button>
      </div>

      <div class="table-card">
        <div v-if="loading" class="empty-state">Đang tải dữ liệu từ Firebase...</div>
        <div v-else-if="filteredPosts.length === 0" class="empty-state">
          Chưa có bài viết nào. Bấm <strong>"Viết bài chuẩn SEO mới"</strong> để bắt đầu!
        </div>
        <table v-else class="posts-table">
          <thead>
            <tr>
              <th>Bài viết &amp; Slug</th>
              <th>Chuyên mục</th>
              <th>Từ khóa chính</th>
              <th>Điểm SEO</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filteredPosts" :key="p._key">
              <td>
                <div class="post-cell">
                  <img :src="p.Featured_Image || '/sections/sec-1.jpg'" :alt="p.Title" class="mini-thumb" />
                  <div>
                    <div class="post-title-line">
                      <span v-if="p.Pinned" class="pin-tag" title="Bài ghim"><i class="fas fa-thumbtack"></i></span>
                      <strong>{{ p.Title }}</strong>
                    </div>
                    <code class="slug-code">/blog/{{ p.Slug }}</code>
                  </div>
                </div>
              </td>
              <td>{{ p.Category_Name || '—' }}</td>
              <td><span class="kw-chip">{{ p.Focus_Keyword || 'Chưa đặt' }}</span></td>
              <td>
                <span
                  class="score-pill"
                  :class="p.SEO_Score >= 85 ? 'good' : p.SEO_Score >= 60 ? 'warn' : 'bad'"
                >
                  {{ p.SEO_Score || 0 }}/100
                </span>
              </td>
              <td>
                <span class="status-pill" :class="p.Status">
                  {{ p.Status === 'published' ? 'Đã đăng' : p.Status === 'draft' ? 'Nháp' : 'Ẩn' }}
                </span>
              </td>
              <td>
                <div class="row-actions">
                  <button type="button" class="btn-icon" title="Chỉnh sửa" @click="openEditPost(p)">
                    <i class="fas fa-edit"></i>
                  </button>
                  <a
                    v-if="p.Status === 'published'"
                    :href="`/blog/${p.Slug}`"
                    target="_blank"
                    class="btn-icon"
                    title="Xem bài trực tiếp"
                  >
                    <i class="fas fa-external-link-alt"></i>
                  </a>
                  <button
                    type="button"
                    class="btn-icon"
                    :title="p.Pinned ? 'Bỏ ghim' : 'Ghim lên đầu'"
                    @click="handleTogglePin(p)"
                  >
                    <i class="fas fa-thumbtack" :style="{ color: p.Pinned ? '#f59e0b' : '#94a3b8' }"></i>
                  </button>
                  <button type="button" class="btn-icon danger" title="Xóa bài" @click="handleDeletePost(p)">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB 2: CATEGORIES -->
    <div v-else-if="activeTab === 'categories'" class="cat-layout">
      <div class="panel-card">
        <h3>{{ catForm._key ? 'Sửa chuyên mục' : 'Thêm chuyên mục Silo mới' }}</h3>
        <div class="form-group">
          <label>Tên chuyên mục *</label>
          <input v-model="catForm.Name" type="text" placeholder="VD: Hướng dẫn KiotViet" />
        </div>
        <div class="form-group">
          <label>Slug URL (/blog/danh-muc/...)</label>
          <input v-model="catForm.Slug" type="text" placeholder="huong-dan-kiotviet" @input="catAutoSlug = false" />
        </div>
        <div class="form-group">
          <label>Mô tả chuyên mục chuẩn SEO (120–160 ký tự)</label>
          <textarea v-model="catForm.Description" rows="3" placeholder="Mô tả chủ đề của chuyên mục..."></textarea>
        </div>
        <div class="form-group">
          <label>Thứ tự hiển thị</label>
          <input v-model.number="catForm.Order" type="number" min="0" />
        </div>
        <div class="btn-row">
          <button type="button" class="btn-primary" :disabled="saving" @click="handleSaveCategory">
            <i class="fas fa-save"></i> {{ catForm._key ? 'Cập nhật' : 'Thêm chuyên mục' }}
          </button>
          <button v-if="catForm._key" type="button" class="btn-ghost" @click="resetCatForm">Hủy</button>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head-row">
          <h3>Danh sách chuyên mục ({{ categories.length }})</h3>
          <button
            v-if="categories.length === 0"
            type="button"
            class="btn-secondary"
            :disabled="saving"
            @click="handleSeedCategories"
          >
            <i class="fas fa-magic"></i> Tạo 4 chuyên mục mẫu
          </button>
        </div>
        <div v-if="categories.length === 0" class="empty-state">Chưa có chuyên mục nào.</div>
        <div v-else class="cat-list">
          <div v-for="c in categories" :key="c._key" class="cat-row">
            <div>
              <strong>{{ c.Name }}</strong> <code>/blog/danh-muc/{{ c.Slug }}</code>
              <p>{{ c.Description || 'Chưa có mô tả SEO' }}</p>
            </div>
            <div class="row-actions">
              <button type="button" class="btn-icon" @click="editCategory(c)"><i class="fas fa-edit"></i></button>
              <button type="button" class="btn-icon danger" @click="handleDeleteCategory(c)"><i class="fas fa-trash"></i></button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 3: GLOBAL SIDEBAR CONFIG -->
    <div v-else-if="activeTab === 'sidebar'" class="ab-section">
      <AdminBlogSidebarBox
        mode="global"
        :posts="posts"
        :categories="categories"
        @notify="showToast"
      />
    </div>

    <!-- TAB 4: EDITOR -->
    <div v-else class="editor-grid">
      <div class="editor-main">
        <div class="panel-card">
          <div class="form-group">
            <label>Tiêu đề bài viết (Thẻ H1) *</label>
            <input v-model="form.Title" type="text" class="input-lg" placeholder="Nhập tiêu đề bài viết đầy đủ, chứa từ khóa chính..." />
          </div>

          <div class="two-col">
            <div class="form-group">
              <label>
                Đường dẫn URL (Evergreen — không gắn năm) *
                <label class="inline-check">
                  <input v-model="autoSlug" type="checkbox" /> Tự động
                </label>
              </label>
              <div class="slug-input-wrap">
                <span>/blog/</span>
                <input v-model="form.Slug" type="text" placeholder="tu-khoa-chinh-bai-viet" @input="autoSlug = false" />
              </div>
            </div>

            <div class="form-group">
              <label>Chuyên mục (Silo)</label>
              <select :value="form.Category_ID" @change="onSelectCategory(($event.target as HTMLSelectElement).value)">
                <option value="">-- Chọn chuyên mục --</option>
                <option v-for="c in categories" :key="c.ID" :value="c.ID">{{ c.Name }}</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Tóm tắt hiển thị trên thẻ bài viết (Excerpt — 150–230 ký tự)</label>
            <textarea v-model="form.Excerpt" rows="2" placeholder="Đoạn mở đầu súc tích hiển thị trên danh sách Blog & /llms-full.txt..."></textarea>
          </div>

          <div class="form-group">
            <label>Nội dung bài viết (HTML chuẩn SEO — không dùng H1 trong thân bài)</label>
            <BlogTipTapEditor v-model="form.Content_HTML" />
          </div>
        </div>

        <!-- Auto-TOC Customization Box -->
        <AdminBlogTocBox :post="form" />

        <!-- Per-Post 4-Block Right Sidebar + Live Preview -->
        <AdminBlogSidebarBox
          mode="post"
          :post="form"
          :posts="posts"
          :categories="categories"
        />

        <!-- FAQ Builder -->
        <div class="panel-card">
          <div class="panel-head-row">
            <h3><i class="fas fa-question-circle"></i> Câu hỏi thường gặp (FAQ Schema JSON-LD)</h3>
            <button type="button" class="btn-secondary" @click="addFaq">
              <i class="fas fa-plus"></i> Thêm câu hỏi
            </button>
          </div>
          <p class="hint-text">Khuyến nghị 4–6 câu hỏi thật để kích hoạt Rich Snippet FAQ &amp; tăng trích dẫn Google AI Overview.</p>
          <div v-for="(faq, idx) in form.FAQ_Items" :key="idx" class="faq-edit-card">
            <div class="faq-edit-head">
              <strong>Câu hỏi #{{ idx + 1 }}</strong>
              <button type="button" class="btn-icon danger" @click="removeFaq(idx)"><i class="fas fa-times"></i></button>
            </div>
            <input v-model="faq.q" type="text" placeholder="Nhập câu hỏi người dùng hay tìm..." />
            <textarea v-model="faq.a" rows="2" placeholder="Trả lời trực diện, rõ ràng 2–3 câu..."></textarea>
          </div>
        </div>

        <!-- E-E-A-T: Author & References -->
        <div class="panel-card">
          <h3><i class="fas fa-shield-alt"></i> Tín hiệu E-E-A-T (Tác giả &amp; Nguồn tham khảo)</h3>
          <div class="two-col">
            <div class="form-group">
              <label>Tên tác giả (Author)</label>
              <input v-model="form.Author" type="text" />
            </div>
            <div class="form-group">
              <label>Chức danh chuyên môn (Author Role)</label>
              <input v-model="form.Author_Role" type="text" />
            </div>
          </div>
          <div class="form-group">
            <label>Tiểu sử kinh nghiệm thực chiến (Author Bio)</label>
            <textarea v-model="form.Author_Bio" rows="2"></textarea>
          </div>
          <div class="form-group">
            <label>Nguồn tham khảo uy tín (mỗi dòng 1 nguồn theo mẫu: <code>Tên nguồn | https://...</code>)</label>
            <textarea
              v-model="form.References"
              rows="3"
              placeholder="Trang chủ KiotViet | https://www.kiotviet.vn&#10;Tổng cục Thuế Việt Nam | https://gdt.gov.vn"
            ></textarea>
          </div>
        </div>
      </div>

      <!-- Sticky Right Sidebar: Publish + Featured Image + 100/100 Live SEO Score + SERP -->
      <aside class="editor-side">
        <div class="panel-card">
          <h3>Xuất bản</h3>
          <div class="two-col">
            <div class="form-group">
              <label>Trạng thái</label>
              <select v-model="form.Status">
                <option value="published">Đã xuất bản (Public)</option>
                <option value="draft">Bản nháp (Draft)</option>
                <option value="hidden">Ẩn (Hidden)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Thứ tự sắp xếp</label>
              <input v-model.number="form.Sort_order" type="number" min="0" />
            </div>
          </div>
          <div class="checks-row">
            <label class="inline-check"><input v-model="form.Pinned" type="checkbox" /> Ghim bài nổi bật</label>
            <label class="inline-check"><input v-model="form.TOC_Enabled" type="checkbox" /> Tự động tạo Mục lục (TOC)</label>
          </div>
          <div class="publish-actions">
            <button type="button" class="btn-secondary" :disabled="saving" @click="handleSavePost('draft')">
              <i class="far fa-save"></i> Lưu nháp
            </button>
            <button type="button" class="btn-success" :disabled="saving" @click="handleSavePost('published')">
              <i class="fas fa-paper-plane"></i> {{ saving ? 'Đang lưu...' : 'Xuất bản ngay' }}
            </button>
          </div>
        </div>

        <!-- Featured Image -->
        <div class="panel-card">
          <h3>Ảnh đại diện (1200×630 WebP)</h3>
          <div v-if="form.Featured_Image" class="cover-preview">
            <img :src="form.Featured_Image" :alt="form.Featured_Alt || form.Title" />
          </div>
          <div class="form-group">
            <label>URL ảnh đại diện</label>
            <div class="url-upload-row">
              <input v-model="form.Featured_Image" type="text" placeholder="https://... hoặc /sections/sec-1.jpg" />
              <button type="button" class="btn-secondary" :disabled="uploadingCover" @click="coverInputRef?.click()">
                <i :class="uploadingCover ? 'fas fa-spinner fa-spin' : 'fas fa-upload'"></i>
              </button>
              <input ref="coverInputRef" type="file" accept="image/*" style="display: none" @change="onCoverFileChange" />
            </div>
          </div>
          <div class="form-group">
            <label>Thẻ ALT ảnh đại diện (Bắt buộc cho SEO)</label>
            <input v-model="form.Featured_Alt" type="text" placeholder="Mô tả ảnh tự nhiên chứa từ khóa chính..." />
          </div>
        </div>

        <!-- Live 100/100 SEO Score + SERP Preview -->
        <div class="panel-card seo-card">
          <div class="seo-score-head">
            <div>
              <h3>Chấm điểm chuẩn SEO</h3>
              <p class="seo-sub-stats">
                {{ seoReport.wordCount }} từ · ~{{ seoReport.readingMinutes }} phút · Mật độ {{ seoReport.keywordDensity }}%
              </p>
            </div>
            <div class="score-ring" :class="seoReport.grade">
              <strong>{{ seoReport.score }}</strong>
              <span>/100</span>
            </div>
          </div>

          <div class="form-group">
            <label>Từ khóa chính (Focus Keyword) *</label>
            <input v-model="form.Focus_Keyword" type="text" placeholder="VD: phần mềm quản lý bán hàng kiotviet" />
          </div>

          <div class="form-group">
            <label>
              Tiêu đề SEO ({{ (form.SEO_Title || form.Title).length }}/60 ký tự)
            </label>
            <input v-model="form.SEO_Title" type="text" maxlength="75" placeholder="Tiêu đề 30–60 ký tự chứa từ khóa chính..." />
          </div>

          <div class="form-group">
            <label>
              Meta Description ({{ form.SEO_Description.length }}/160 ký tự)
            </label>
            <textarea v-model="form.SEO_Description" rows="3" maxlength="180" placeholder="Mô tả 110–160 ký tự chứa từ khóa chính..."></textarea>
          </div>

          <div class="form-group">
            <label>Từ khóa phụ / Tags (cách nhau dấu phẩy)</label>
            <input v-model="form.Tags" type="text" placeholder="kiotviet, dùng thử kiotviet, bảng giá kiotviet" />
          </div>

          <!-- Google SERP Preview -->
          <div class="serp-box">
            <div class="serp-head">
              <span>Xem trước Google SERP</span>
              <div class="serp-toggle">
                <button type="button" :class="{ active: serpMode === 'desktop' }" @click="serpMode = 'desktop'">Desktop</button>
                <button type="button" :class="{ active: serpMode === 'mobile' }" @click="serpMode = 'mobile'">Mobile</button>
              </div>
            </div>
            <div class="serp-preview" :class="serpMode">
              <div class="serp-url">{{ serpUrl }}</div>
              <div class="serp-title">{{ serpTitle }}</div>
              <div class="serp-desc">{{ serpDesc }}</div>
            </div>
          </div>

          <!-- 12 SEO Checks -->
          <ul class="seo-checklist">
            <li v-for="chk in seoReport.checks" :key="chk.id" :class="chk.status">
              <i
                :class="
                  chk.status === 'good'
                    ? 'fas fa-check-circle'
                    : chk.status === 'warn'
                      ? 'fas fa-exclamation-triangle'
                      : 'fas fa-times-circle'
                "
              ></i>
              <div>
                <strong>{{ chk.label }}</strong>
                <span>{{ chk.detail }}</span>
              </div>
            </li>
          </ul>

          <button type="button" class="btn-link-toggle" @click="showAdvanced = !showAdvanced">
            {{ showAdvanced ? 'Ẩn cài đặt nâng cao' : 'Cài đặt Canonical & Robots nâng cao' }}
          </button>

          <div v-if="showAdvanced" class="advanced-box">
            <div class="form-group">
              <label>Canonical URL (để trống tự lấy URL hiện tại)</label>
              <input v-model="form.Canonical_URL" type="text" placeholder="https://..." />
            </div>
            <div class="form-group">
              <label>Meta Robots</label>
              <select v-model="form.Robots">
                <option value="index, follow">index, follow (Cho phép Google index)</option>
                <option value="noindex, nofollow">noindex, nofollow (Chặn index)</option>
              </select>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.admin-blog {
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

.ab-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.tab-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ab-header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.tab-pills button {
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-weight: 600;
  font-size: 0.88rem;
  color: #334155;
  cursor: pointer;
}

.tab-pills button.active {
  background: var(--kv-blue);
  border-color: var(--kv-blue);
  color: #fff;
}

.btn-primary {
  background: var(--kv-blue);
  color: #fff;
  border: none;
  padding: 9px 16px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.88rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.btn-success {
  background: var(--kv-green);
  color: #fff;
  border: none;
  padding: 9px 16px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.88rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.btn-secondary {
  background: #eff6ff;
  color: var(--kv-blue);
  border: 1px solid #bfdbfe;
  padding: 8px 14px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.86rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.btn-ghost {
  background: #f1f5f9;
  color: #334155;
  border: none;
  padding: 9px 14px;
  border-radius: 10px;
  font-weight: 600;
  cursor: pointer;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

.stat-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 1rem 1.2rem;
}

.stat-card span {
  display: block;
  font-size: 0.8rem;
  color: #64748b;
  margin-bottom: 4px;
}

.stat-card strong {
  font-size: 1.5rem;
  font-weight: 800;
  color: #0f172a;
}

.stat-card.green strong { color: #059669; }
.stat-card.amber strong { color: #d97706; }
.stat-card.blue strong { color: var(--kv-blue); }

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 1rem;
}

.filter-tabs {
  display: inline-flex;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  overflow: hidden;
}

.filter-tabs button {
  padding: 7px 12px;
  border: none;
  background: transparent;
  font-weight: 600;
  font-size: 0.84rem;
  cursor: pointer;
}

.filter-tabs button.active {
  background: var(--kv-blue);
  color: #fff;
}

.filter-select,
.filter-search {
  padding: 7px 12px;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.86rem;
}

.filter-search {
  flex: 1;
  min-width: 220px;
}

.seed-banner {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  padding: 0.9rem 1.1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.table-card,
.panel-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 1.25rem;
}

.table-card {
  padding: 0;
  overflow-x: auto;
}

.posts-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 760px;
}

.posts-table th {
  text-align: left;
  padding: 0.85rem 1rem;
  background: #f8fafc;
  font-size: 0.8rem;
  text-transform: uppercase;
  color: #64748b;
  border-bottom: 1px solid #e2e8f0;
}

.posts-table td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.88rem;
  vertical-align: middle;
}

.post-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mini-thumb {
  width: 58px;
  height: 38px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
}

.post-title-line {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pin-tag {
  color: #f59e0b;
}

.slug-code {
  font-size: 0.76rem;
  color: #64748b;
}

.kw-chip {
  display: inline-block;
  background: #f1f5f9;
  color: #334155;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 0.8rem;
}

.score-pill {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-weight: 800;
  font-size: 0.8rem;
}
.score-pill.good { background: #dcfce7; color: #166534; }
.score-pill.warn { background: #fef3c7; color: #92400e; }
.score-pill.bad { background: #fee2e2; color: #991b1b; }

.status-pill {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.78rem;
}
.status-pill.published { background: #dbeafe; color: #1e40af; }
.status-pill.draft { background: #f1f5f9; color: #475569; }
.status-pill.hidden { background: #fee2e2; color: #991b1b; }

.row-actions {
  display: flex;
  gap: 6px;
}

.btn-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #334155;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.btn-icon:hover {
  background: #f1f5f9;
}

.btn-icon.danger {
  color: #dc2626;
}

.empty-state {
  padding: 2.5rem 1.5rem;
  text-align: center;
  color: #64748b;
}

.cat-layout {
  display: grid;
  grid-template-columns: 380px 1fr;
  gap: 1.25rem;
  align-items: start;
}

.cat-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cat-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  padding: 0.85rem;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.cat-row p {
  font-size: 0.84rem;
  color: #64748b;
  margin-top: 4px;
}

.editor-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 370px;
  gap: 1.25rem;
  align-items: start;
}

.editor-main,
.editor-side {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
  min-width: 0;
  max-width: 100%;
}

.panel-card h3 {
  font-size: 1rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 0.9rem;
}

.panel-head-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 0.75rem;
}

.panel-head-row h3 {
  margin-bottom: 0;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 0.9rem;
}

.form-group label {
  font-size: 0.83rem;
  font-weight: 700;
  color: #334155;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.form-group input[type='text'],
.form-group input[type='number'],
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.62rem 0.8rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.9rem;
  font-family: inherit;
  outline: none;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  border-color: var(--kv-blue);
}

.input-lg {
  font-size: 1.08rem !important;
  font-weight: 700;
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
}

.slug-input-wrap {
  display: flex;
  align-items: center;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  overflow: hidden;
}

.slug-input-wrap span {
  background: #f1f5f9;
  padding: 0.62rem 0.65rem;
  font-size: 0.84rem;
  color: #64748b;
  border-right: 1px solid #cbd5e1;
}

.slug-input-wrap input {
  border: none !important;
  border-radius: 0 !important;
}

.inline-check {
  display: inline-flex !important;
  align-items: center;
  gap: 6px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.checks-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 1rem;
}

.publish-actions,
.btn-row {
  display: flex;
  gap: 8px;
}

.publish-actions button {
  flex: 1;
}

.cover-preview {
  aspect-ratio: 16 / 9;
  border-radius: 10px;
  overflow: hidden;
  background: #f1f5f9;
  margin-bottom: 0.85rem;
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.url-upload-row {
  display: flex;
  gap: 6px;
}

.seo-score-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.seo-score-head h3 {
  margin-bottom: 2px;
}

.seo-sub-stats {
  font-size: 0.78rem;
  color: #64748b;
}

.score-ring {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 4px solid #cbd5e1;
}
.score-ring.good { border-color: #16a34a; background: #f0fdf4; color: #166534; }
.score-ring.warn { border-color: #f59e0b; background: #fffbeb; color: #92400e; }
.score-ring.bad { border-color: #ef4444; background: #fef2f2; color: #991b1b; }
.score-ring strong { font-size: 1.2rem; font-weight: 800; line-height: 1; }
.score-ring span { font-size: 0.68rem; }

.serp-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 0.8rem;
  margin-bottom: 1rem;
}

.serp-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  font-weight: 700;
  color: #475569;
  margin-bottom: 0.5rem;
}

.serp-toggle button {
  border: 1px solid #cbd5e1;
  background: #fff;
  padding: 2px 8px;
  font-size: 0.72rem;
  cursor: pointer;
}
.serp-toggle button.active {
  background: var(--kv-blue);
  color: #fff;
  border-color: var(--kv-blue);
}

.serp-preview {
  background: #fff;
  padding: 0.75rem;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.serp-preview.mobile {
  max-width: 310px;
}

.serp-url {
  font-size: 0.75rem;
  color: #166534;
  word-break: break-all;
}

.serp-title {
  font-size: 0.98rem;
  font-weight: 600;
  color: #1a0dab;
  margin: 2px 0;
  line-height: 1.3;
}

.serp-desc {
  font-size: 0.8rem;
  color: #4d5156;
  line-height: 1.45;
}

.seo-checklist {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 0.9rem;
}

.seo-checklist li {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  font-size: 0.8rem;
  line-height: 1.4;
}

.seo-checklist li.good i { color: #16a34a; margin-top: 2px; }
.seo-checklist li.warn i { color: #d97706; margin-top: 2px; }
.seo-checklist li.bad i { color: #dc2626; margin-top: 2px; }

.seo-checklist strong {
  display: block;
  color: #0f172a;
}

.seo-checklist span {
  color: #64748b;
}

.btn-link-toggle {
  background: none;
  border: none;
  color: var(--kv-blue);
  font-weight: 700;
  font-size: 0.82rem;
  cursor: pointer;
  padding: 0;
}

.advanced-box {
  margin-top: 0.85rem;
  padding-top: 0.85rem;
  border-top: 1px solid #e2e8f0;
}

.hint-text {
  font-size: 0.82rem;
  color: #64748b;
  margin-bottom: 0.85rem;
}

.faq-edit-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 0.85rem;
  margin-bottom: 0.75rem;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.faq-edit-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.86rem;
}

.faq-edit-card input,
.faq-edit-card textarea {
  width: 100%;
  padding: 0.55rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
  font-family: inherit;
  font-size: 0.88rem;
}

@media (max-width: 1120px) {
  .editor-grid,
  .cat-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .stats-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .two-col {
    grid-template-columns: 1fr;
  }
}
</style>
