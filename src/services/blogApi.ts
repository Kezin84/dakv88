import { ref as dbRef, get, set, remove } from 'firebase/database'
import { db } from '@/config/firebase'
import {
  normalizeBlogCategory,
  normalizeBlogPost,
  compareBlogPosts,
  analyzePostSeo,
  sanitizeBlogHtml,
  extractTocAndInjectHeadingIds,
  compactPostSidebarOverride,
  slugifyVi,
  parseTags,
} from '@/utils/blogSeo.js'
import { DEFAULT_SITE_CONTACT, type PostSidebarOverride } from '@/utils/siteDefaults.js'

let rowSeq = 0
export function createRowKey(): string {
  rowSeq = (rowSeq + 1) % 1000000
  const ts = String(Date.now()).padStart(13, '0')
  const seq = String(rowSeq).padStart(6, '0')
  const rand = Math.random().toString(36).slice(2, 6).padEnd(4, 'x')
  return `r_${ts}_${seq}_${rand}`
}

export interface BlogFaqItem {
  q: string
  a: string
}

export interface BlogReferenceItem {
  label: string
  url: string
}

export interface BlogCategoryRecord {
  _key: string
  ID: string
  Name: string
  Slug: string
  Description: string
  Order: number
  Updated_at: number
}

export interface BlogPostRecord {
  _key: string
  ID: string
  Title: string
  Slug: string
  Category_ID: string
  Category_Name: string
  Category_Slug: string
  Tags: string
  tagsList: string[]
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
  referencesList: BlogReferenceItem[]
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
  SEO_Score: number
  Created_at: number
  Updated_at: number
  Published_at: number
}

export const DEFAULT_BLOG_CATEGORIES: Omit<BlogCategoryRecord, '_key' | 'Updated_at'>[] = [
  {
    ID: 'CAT-KIOTVIET',
    Name: 'Hướng dẫn KiotViet',
    Slug: 'huong-dan-kiotviet',
    Description:
      'Hướng dẫn sử dụng phần mềm quản lý bán hàng KiotViet từ A–Z cho chủ shop mới: thiết lập kho, bán hàng POS, báo cáo và mẹo vận hành hiệu quả.',
    Order: 1,
  },
  {
    ID: 'CAT-BANGGIA',
    Name: 'Bảng giá & Khuyến mãi',
    Slug: 'bang-gia-khuyen-mai',
    Description:
      'Cập nhật bảng giá các gói phần mềm KiotViet, chương trình dùng thử miễn phí, ưu đãi tặng Chữ ký số và Hóa đơn điện tử mới nhất từ DAKV88.',
    Order: 2,
  },
  {
    ID: 'CAT-THUEHDDT',
    Name: 'Thuế & Hóa đơn điện tử',
    Slug: 'thue-hoa-don-dien-tu',
    Description:
      'Kiến thức về hóa đơn điện tử từ máy tính tiền, chữ ký số, sổ sách kế toán và tuân thủ thuế dành cho hộ kinh doanh và doanh nghiệp bán lẻ.',
    Order: 3,
  },
  {
    ID: 'CAT-KINHDOANH',
    Name: 'Kinh nghiệm kinh doanh',
    Slug: 'kinh-nghiem-kinh-doanh',
    Description:
      'Kinh nghiệm quản lý cửa hàng bán lẻ, quán ăn F&B, spa, khách sạn và đồng bộ bán hàng đa kênh Shopee, TikTok Shop, Lazada, Facebook, Zalo.',
    Order: 4,
  },
]

const BLOG_CACHE_TTL_MS = 60 * 1000
let cachedCategories: BlogCategoryRecord[] | null = null
let cachedCategoriesAt = 0
let inflightCategories: Promise<BlogCategoryRecord[]> | null = null

let cachedPosts: BlogPostRecord[] | null = null
let cachedPostsAt = 0
let inflightPosts: Promise<BlogPostRecord[]> | null = null

export function getCachedBlogCategories(): BlogCategoryRecord[] {
  return cachedCategories ? [...cachedCategories] : []
}

export function getCachedBlogPosts(): BlogPostRecord[] {
  return cachedPosts ? [...cachedPosts] : []
}

export function invalidateBlogCache() {
  cachedCategories = null
  cachedCategoriesAt = 0
  cachedPosts = null
  cachedPostsAt = 0
}

export async function fetchBlogCategories(forceRefresh = false): Promise<BlogCategoryRecord[]> {
  const now = Date.now()
  if (!forceRefresh && cachedCategories && now - cachedCategoriesAt < BLOG_CACHE_TTL_MS) {
    return [...cachedCategories]
  }
  if (!forceRefresh && inflightCategories) {
    return inflightCategories
  }
  inflightCategories = get(dbRef(db, 'blog_categories'))
    .then((snap) => {
      const raw = snap.val()
      const list =
        !raw || typeof raw !== 'object'
          ? []
          : Object.entries(raw)
              .map(([key, val]) => normalizeBlogCategory({ ...(val as Record<string, unknown>), _key: key }) as BlogCategoryRecord)
              .filter((c) => c.ID || c.Name)
              .sort((a, b) => (a.Order || 999) - (b.Order || 999) || a.Name.localeCompare(b.Name, 'vi'))
      cachedCategories = list
      cachedCategoriesAt = Date.now()
      return [...list]
    })
    .finally(() => {
      inflightCategories = null
    })
  return inflightCategories
}

export async function saveBlogCategory(
  input: Partial<BlogCategoryRecord>,
  existingKey = '',
): Promise<BlogCategoryRecord> {
  const now = Date.now()
  const name = String(input.Name || '').trim()
  if (!name) throw new Error('Vui lòng nhập tên chuyên mục.')
  const slug = slugifyVi(input.Slug || name)
  if (!slug) throw new Error('Không thể tạo slug hợp lệ cho chuyên mục.')
  const id = String(input.ID || '').trim() || `CAT-${slug.replace(/-/g, '').slice(0, 12).toUpperCase()}`
  const key = existingKey || createRowKey()

  const record = {
    ID: id,
    Name: name,
    Slug: slug,
    Description: String(input.Description || '').trim(),
    Order: Number.isFinite(Number(input.Order)) ? Number(input.Order) : 0,
    Updated_at: now,
  }
  await set(dbRef(db, `blog_categories/${key}`), record)
  invalidateBlogCache()
  return { ...record, _key: key }
}

export async function deleteBlogCategory(rowKey: string): Promise<void> {
  if (!rowKey) return
  await remove(dbRef(db, `blog_categories/${rowKey}`))
  invalidateBlogCache()
}

export async function seedDefaultBlogCategories(): Promise<BlogCategoryRecord[]> {
  const existing = await fetchBlogCategories()
  if (existing.length > 0) return existing
  const created: BlogCategoryRecord[] = []
  for (const cat of DEFAULT_BLOG_CATEGORIES) {
    const saved = await saveBlogCategory(cat)
    created.push(saved)
  }
  return created
}

export async function fetchBlogPosts(
  siteContact = DEFAULT_SITE_CONTACT,
  forceRefresh = false,
): Promise<BlogPostRecord[]> {
  const now = Date.now()
  if (!forceRefresh && cachedPosts && now - cachedPostsAt < BLOG_CACHE_TTL_MS) {
    return [...cachedPosts]
  }
  if (!forceRefresh && inflightPosts) {
    return inflightPosts
  }
  inflightPosts = get(dbRef(db, 'blog_posts'))
    .then((snap) => {
      const raw = snap.val()
      const list =
        !raw || typeof raw !== 'object'
          ? []
          : Object.entries(raw)
              .map(([key, val]) => normalizeBlogPost({ ...(val as Record<string, unknown>), _key: key }, siteContact) as BlogPostRecord)
              .filter((p) => p.ID || p.Title)
              .sort(compareBlogPosts)
      cachedPosts = list
      cachedPostsAt = Date.now()
      return [...list]
    })
    .finally(() => {
      inflightPosts = null
    })
  return inflightPosts
}

export async function saveBlogPost(
  input: Partial<BlogPostRecord>,
  existingKey = '',
  siteOrigin = '',
): Promise<BlogPostRecord> {
  const now = Date.now()
  const title = String(input.Title || '').trim()
  if (!title) throw new Error('Vui lòng nhập tiêu đề bài viết (H1).')

  const slug = slugifyVi(input.Slug || title)
  if (!slug) throw new Error('Vui lòng nhập đường dẫn URL (Slug) hợp lệ.')

  const cleanHtml = sanitizeBlogHtml(String(input.Content_HTML || ''))
  const id = String(input.ID || '').trim() || `POST-${Date.now().toString(36).toUpperCase()}`
  const key = existingKey || createRowKey()
  const createdAt = Number(input.Created_at || 0) || now
  const status = input.Status === 'published' || input.Status === 'hidden' ? input.Status : 'draft'
  const publishedAt =
    status === 'published' ? Number(input.Published_at || 0) || now : Number(input.Published_at || 0) || 0

  const normalized = normalizeBlogPost({
    ...input,
    ID: id,
    Title: title,
    Slug: slug,
    Content_HTML: cleanHtml,
    Tags: parseTags(input.Tags).join(', '),
    Status: status,
    Created_at: createdAt,
    Updated_at: now,
    Published_at: publishedAt,
  })

  const seoReport = analyzePostSeo(normalized, siteOrigin)
  const validHeadingIds = new Set(
    extractTocAndInjectHeadingIds(normalized.Content_HTML, { maxLevel: 4 }).allTocItems.map(
      (item) => item.id,
    ),
  )
  const prunedCustomLabels: Record<string, string> = {}
  for (const [k, v] of Object.entries(normalized.TOC_Custom_Labels || {})) {
    const cleanVal = String(v || '').trim()
    if (cleanVal && validHeadingIds.has(k)) prunedCustomLabels[k] = cleanVal
  }
  const prunedHiddenIds = (normalized.TOC_Hidden_Ids || []).filter((id) => validHeadingIds.has(id))

  const compactOv = compactPostSidebarOverride(normalized.Sidebar_Override) as Record<
    string,
    Record<string, unknown>
  >
  const featOv = compactOv.featured
  const syncedFeaturedMode =
    featOv?.mode === 'hidden'
      ? 'hidden'
      : featOv?.mode === 'custom'
        ? featOv.source === 'manual'
          ? 'manual'
          : 'auto'
        : 'global'
  const syncedFeaturedTitle = featOv?.mode === 'custom' ? String(featOv.title || '') : ''
  const syncedFeaturedIds =
    featOv?.mode === 'custom' && featOv.source === 'manual' && Array.isArray(featOv.postIds)
      ? (featOv.postIds as string[])
      : []

  const recordToWrite = {
    ID: normalized.ID,
    Title: normalized.Title,
    Slug: normalized.Slug,
    Category_ID: normalized.Category_ID,
    Category_Name: normalized.Category_Name,
    Category_Slug: normalized.Category_Slug,
    Tags: normalized.Tags,
    Excerpt: normalized.Excerpt,
    Content_HTML: normalized.Content_HTML,
    Featured_Image: normalized.Featured_Image,
    Featured_Alt: normalized.Featured_Alt,
    Status: normalized.Status,
    Author: normalized.Author,
    Author_Role: normalized.Author_Role,
    Author_Bio: normalized.Author_Bio,
    Author_Avatar: normalized.Author_Avatar,
    FAQ_Items: normalized.FAQ_Items,
    References: normalized.References,
    Focus_Keyword: normalized.Focus_Keyword,
    SEO_Title: normalized.SEO_Title,
    SEO_Description: normalized.SEO_Description,
    Canonical_URL: normalized.Canonical_URL,
    Robots: normalized.Robots,
    TOC_Enabled: normalized.TOC_Enabled,
    TOC_Max_Level: normalized.TOC_Max_Level,
    TOC_Default_Open: normalized.TOC_Default_Open,
    TOC_Title: normalized.TOC_Title,
    TOC_Count_Label: normalized.TOC_Count_Label,
    TOC_Show_Count: normalized.TOC_Show_Count,
    TOC_Custom_Labels: prunedCustomLabels,
    TOC_Hidden_Ids: prunedHiddenIds,
    Sidebar_Featured_Mode: syncedFeaturedMode,
    Sidebar_Featured_Title: syncedFeaturedTitle,
    Sidebar_Featured_Ids: syncedFeaturedIds,
    Sidebar_Override: compactOv,
    Pinned: normalized.Pinned,
    Sort_order: normalized.Sort_order,
    SEO_Score: seoReport.score,
    Created_at: createdAt,
    Updated_at: now,
    Published_at: publishedAt,
  }

  await set(dbRef(db, `blog_posts/${key}`), recordToWrite)
  invalidateBlogCache()
  return normalizeBlogPost({ ...recordToWrite, _key: key }) as BlogPostRecord
}

export async function deleteBlogPost(rowKey: string): Promise<void> {
  if (!rowKey) return
  await remove(dbRef(db, `blog_posts/${rowKey}`))
  invalidateBlogCache()
}

async function compressImageToWebp(file: File, maxWidth = 1200, quality = 0.84): Promise<Blob> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) return file
  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const scale = img.width > maxWidth ? maxWidth / img.width : 1
      const w = Math.max(1, Math.round(img.width * scale))
      const h = Math.max(1, Math.round(img.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(file)
        return
      }
      ctx.drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        (blob) => {
          resolve(blob || file)
        },
        'image/webp',
        quality,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(file)
    }
    img.src = url
  })
}

const CLOUDINARY_CLOUD_NAME = 'dsmtq5rbh'
const CLOUDINARY_SIGN_ENDPOINT = '/api/cloudinary-sign'

interface CloudinarySignResponse {
  success?: boolean
  cloudName?: string
  apiKey?: string
  timestamp?: number
  signature?: string
  folder?: string
  message?: string
}

async function requestCloudinarySignature(folder: string): Promise<Required<Pick<CloudinarySignResponse, 'cloudName' | 'apiKey' | 'timestamp' | 'signature' | 'folder'>>> {
  const res = await fetch(CLOUDINARY_SIGN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder }),
  })
  const json = (await res.json().catch(() => ({}))) as CloudinarySignResponse
  if (!res.ok || !json?.success || !json?.signature || !json?.apiKey || !json?.timestamp) {
    throw new Error(json?.message || 'Không thể tạo chữ ký upload Cloudinary (/api/cloudinary-sign).')
  }
  return {
    cloudName: json.cloudName || CLOUDINARY_CLOUD_NAME,
    apiKey: json.apiKey,
    timestamp: json.timestamp,
    signature: json.signature,
    folder: json.folder || folder,
  }
}

export async function uploadSeoImage(
  file: File,
  folder: 'blog' | 'contact' | 'feed' = 'blog',
): Promise<string> {
  const compressed = await compressImageToWebp(file, folder === 'contact' ? 800 : 1200, 0.84)
  const baseName = slugifyVi(file.name.replace(/\.[^.]+$/, '')) || 'dakv88-image'
  const ext = compressed.type === 'image/webp' ? 'webp' : file.name.split('.').pop() || 'jpg'
  const uploadFileName = `${baseName}.${ext}`
  const targetFolder = `dakv88/${folder}`

  const sign = await requestCloudinarySignature(targetFolder)
  const cloudName = sign.cloudName || CLOUDINARY_CLOUD_NAME

  const formData = new FormData()
  formData.append('file', compressed, uploadFileName)
  formData.append('api_key', sign.apiKey)
  formData.append('timestamp', String(sign.timestamp))
  formData.append('signature', sign.signature)
  if (sign.folder) {
    formData.append('folder', sign.folder)
  }

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  })
  const json = (await res.json().catch(() => ({}))) as {
    secure_url?: string
    url?: string
    error?: { message?: string }
  }

  if (!res.ok || !(json?.secure_url || json?.url)) {
    throw new Error(json?.error?.message || 'Upload ảnh lên Cloudinary thất bại.')
  }

  return String(json.secure_url || json.url)
}
