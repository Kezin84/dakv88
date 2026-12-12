<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useSiteContact } from '@/services/siteConfig'
import type { BlogCategoryRecord, BlogPostRecord } from '@/services/blogApi'
import type { BlogSidebarConfig, PostSidebarOverride, SidebarBlockMode } from '@/utils/siteDefaults.js'
import {
  DEFAULT_BLOG_SIDEBAR_CONFIG,
  DEFAULT_SIDEBAR_SOLUTIONS,
  normalizeBlogSidebarConfig,
  normalizePostSidebarOverride,
  normalizeIdList,
  resolveSidebarFeaturedPosts,
  resolveEffectiveBlogSidebar,
  resolveSidebarBlogCategories,
  resolveSidebarSolutions,
  sanitizeBlogHtml,
  extractTocAndInjectHeadingIds,
  isPostPubliclyVisible,
} from '@/utils/blogSeo.js'

interface SidebarEditablePost {
  ID: string
  Slug: string
  Category_Slug: string
  Content_HTML: string
  TOC_Enabled: boolean
  TOC_Max_Level: number
  TOC_Custom_Labels: Record<string, string>
  TOC_Hidden_Ids: string[]
  Sidebar_Featured_Mode: 'global' | 'auto' | 'manual' | 'hidden'
  Sidebar_Featured_Title: string
  Sidebar_Featured_Ids: string[]
  Sidebar_Override: PostSidebarOverride
}

const props = withDefaults(
  defineProps<{
    mode?: 'global' | 'post'
    post?: SidebarEditablePost | null
    posts: BlogPostRecord[]
    categories: BlogCategoryRecord[]
  }>(),
  {
    mode: 'global',
    post: null,
  },
)

const emit = defineEmits<{
  (e: 'notify', message: string, type?: 'success' | 'error'): void
}>()

const { siteContact, saveBlogSidebarConfig } = useSiteContact()
const saving = ref(false)
const globalPostSearch = ref('')
const postFeaturedSearch = ref('')
const postShowcaseSearch = ref('')

const globalConfig = computed(() => normalizeBlogSidebarConfig(siteContact.value.blogSidebarConfig))
const draft = ref<BlogSidebarConfig>(normalizeBlogSidebarConfig(siteContact.value.blogSidebarConfig))

watch(
  () => siteContact.value.blogSidebarConfig,
  (val) => {
    draft.value = normalizeBlogSidebarConfig(val)
  },
  { deep: true },
)

const publishedPosts = computed(() => (props.posts || []).filter((p) => isPostPubliclyVisible(p)))

const allBlogCategoriesPool = computed(() => {
  const countMap = new Map<string, number>()
  for (const p of publishedPosts.value) {
    if (!p.Category_Slug) continue
    countMap.set(p.Category_Slug, (countMap.get(p.Category_Slug) || 0) + 1)
  }
  return (props.categories || [])
    .filter((c) => c?.Slug)
    .map((c) => ({
      Slug: c.Slug,
      Name: c.Name || c.Slug,
      count: countMap.get(c.Slug) || 0,
    }))
})

interface CatEditorRow {
  Slug: string
  originalName: string
  customLabel: string
  count: number
  visible: boolean
}

function buildCategoryEditorRows(
  source: 'auto' | 'manual',
  pickedSlugs: string[],
  customLabels: Record<string, string>,
): CatEditorRow[] {
  const pool = allBlogCategoriesPool.value
  const labelMap = customLabels && typeof customLabels === 'object' ? customLabels : {}
  const bySlug = new Map(pool.map((c) => [c.Slug, c]))

  if (source === 'manual') {
    const cleanSlugs = normalizeIdList(pickedSlugs).filter((s) => bySlug.has(s))
    const pickedSet = new Set(cleanSlugs)
    const visibleRows = cleanSlugs.map((slug) => {
      const cat = bySlug.get(slug)!
      return {
        Slug: cat.Slug,
        originalName: cat.Name,
        customLabel: String(labelMap[cat.Slug] || ''),
        count: cat.count,
        visible: true,
      }
    })
    const hiddenRows = pool
      .filter((c) => !pickedSet.has(c.Slug))
      .map((cat) => ({
        Slug: cat.Slug,
        originalName: cat.Name,
        customLabel: String(labelMap[cat.Slug] || ''),
        count: cat.count,
        visible: false,
      }))
    return [...visibleRows, ...hiddenRows]
  }

  const activeRows = pool
    .filter((c) => c.count > 0)
    .map((cat) => ({
      Slug: cat.Slug,
      originalName: cat.Name,
      customLabel: String(labelMap[cat.Slug] || ''),
      count: cat.count,
      visible: true,
    }))
  const zeroRows = pool
    .filter((c) => c.count <= 0)
    .map((cat) => ({
      Slug: cat.Slug,
      originalName: cat.Name,
      customLabel: String(labelMap[cat.Slug] || ''),
      count: cat.count,
      visible: false,
    }))
  return [...activeRows, ...zeroRows]
}

// --- GLOBAL MODE HELPERS ---
const globalSelectedPosts = computed(() => {
  const byId = new Map((props.posts || []).map((p) => [p.ID, p]))
  return normalizeIdList(draft.value.featuredPostIds)
    .map((id) => byId.get(id))
    .filter((x): x is BlogPostRecord => Boolean(x))
})

const globalCandidates = computed(() => {
  const picked = new Set(normalizeIdList(draft.value.featuredPostIds))
  const q = globalPostSearch.value.trim().toLowerCase()
  return publishedPosts.value
    .filter((p) => !picked.has(p.ID))
    .filter((p) => !q || `${p.Title} ${p.Category_Name} ${p.Slug}`.toLowerCase().includes(q))
    .slice(0, 10)
})

const globalPreviewFeatured = computed(() =>
  resolveSidebarFeaturedPosts(null, props.posts || [], draft.value),
)

const globalPreviewShowcase = computed(() =>
  DEFAULT_SIDEBAR_SOLUTIONS.slice(0, Number(draft.value.showcaseMaxCount) || 5),
)

const globalCategoryEditorRows = computed(() =>
  buildCategoryEditorRows(
    draft.value.categoriesMode,
    draft.value.categorySlugs,
    draft.value.categoryLabels,
  ),
)

const globalVisibleCategoryCount = computed(
  () => globalCategoryEditorRows.value.filter((r) => r.visible).length,
)

const hasGlobalCategoryCustomizations = computed(
  () =>
    draft.value.categoriesMode === 'manual' ||
    Object.keys(draft.value.categoryLabels || {}).length > 0,
)

const globalPreviewCategories = computed(() =>
  resolveSidebarBlogCategories(
    {
      visible: Boolean(draft.value.enabled && draft.value.showCategories),
      source: draft.value.categoriesMode,
      categorySlugs: draft.value.categorySlugs,
      customLabels: draft.value.categoryLabels,
    },
    props.categories || [],
    props.posts || [],
  ),
)

function addGlobalPicked(id: string) {
  const list = normalizeIdList(draft.value.featuredPostIds)
  if (!list.includes(id)) list.push(id)
  draft.value.featuredPostIds = list
}

function removeGlobalPicked(id: string) {
  draft.value.featuredPostIds = normalizeIdList(draft.value.featuredPostIds).filter((x) => x !== id)
}

function moveGlobalPicked(idx: number, delta: number) {
  const list = [...normalizeIdList(draft.value.featuredPostIds)]
  const target = idx + delta
  if (target < 0 || target >= list.length) return
  const moved = list.splice(idx, 1)[0]
  if (moved !== undefined) list.splice(target, 0, moved)
  draft.value.featuredPostIds = list
}

function toggleGlobalCategory(slug: string) {
  const visibleSlugs = globalCategoryEditorRows.value.filter((r) => r.visible).map((r) => r.Slug)
  const idx = visibleSlugs.indexOf(slug)
  if (idx >= 0) visibleSlugs.splice(idx, 1)
  else visibleSlugs.push(slug)
  draft.value.categoriesMode = 'manual'
  draft.value.categorySlugs = visibleSlugs
}

function moveGlobalCategory(slug: string, delta: number) {
  const visibleSlugs = globalCategoryEditorRows.value.filter((r) => r.visible).map((r) => r.Slug)
  const idx = visibleSlugs.indexOf(slug)
  const target = idx + delta
  if (idx < 0 || target < 0 || target >= visibleSlugs.length) return
  const moved = visibleSlugs.splice(idx, 1)[0]
  if (moved !== undefined) visibleSlugs.splice(target, 0, moved)
  draft.value.categoriesMode = 'manual'
  draft.value.categorySlugs = visibleSlugs
}

function setGlobalCategoryLabel(slug: string, val: string) {
  const next = { ...draft.value.categoryLabels }
  if (val.trim()) next[slug] = val
  else delete next[slug]
  draft.value.categoryLabels = next
}

function resetGlobalCategories() {
  draft.value.categoriesMode = 'auto'
  draft.value.categorySlugs = []
  draft.value.categoryLabels = {}
}

async function handleSaveGlobal() {
  saving.value = true
  try {
    const saved = await saveBlogSidebarConfig(draft.value)
    draft.value = normalizeBlogSidebarConfig(saved)
    emit('notify', 'Đã lưu cấu hình Sidebar cho trang Blog!')
  } catch (err: unknown) {
    emit('notify', `Lỗi lưu cấu hình Sidebar: ${(err as Error)?.message || ''}`, 'error')
  } finally {
    saving.value = false
  }
}

function resetGlobalDefaults() {
  draft.value = normalizeBlogSidebarConfig(DEFAULT_BLOG_SIDEBAR_CONFIG)
  emit('notify', 'Đã đặt lại mặc định — bấm Lưu cấu hình Sidebar để áp dụng.')
}

// --- PER-POST 4-BLOCK OVERRIDE HELPERS ---
const postOv = computed<PostSidebarOverride>(() => normalizePostSidebarOverride(props.post || {}))

const effectivePostSidebar = computed(() =>
  resolveEffectiveBlogSidebar(props.post || {}, props.posts || [], globalConfig.value),
)

function clonePostOverride(): PostSidebarOverride {
  const cur = normalizePostSidebarOverride(props.post || {})
  return {
    layout: cur.layout,
    featured: { ...cur.featured, postIds: [...cur.featured.postIds] },
    showcase: { ...cur.showcase, itemKeys: [...cur.showcase.itemKeys] },
    categories: {
      ...cur.categories,
      categorySlugs: [...cur.categories.categorySlugs],
      customLabels: { ...cur.categories.customLabels },
    },
    miniToc: { ...cur.miniToc },
    stickyCta: { ...cur.stickyCta },
  }
}

function commitPostOverride(next: PostSidebarOverride) {
  if (!props.post) return
  props.post.Sidebar_Override = next
  if (next.featured.mode === 'hidden') {
    props.post.Sidebar_Featured_Mode = 'hidden'
    props.post.Sidebar_Featured_Title = ''
    props.post.Sidebar_Featured_Ids = []
  } else if (next.featured.mode === 'custom') {
    props.post.Sidebar_Featured_Mode = next.featured.source === 'manual' ? 'manual' : 'auto'
    props.post.Sidebar_Featured_Title = next.featured.title || ''
    props.post.Sidebar_Featured_Ids =
      next.featured.source === 'manual' ? [...next.featured.postIds] : []
  } else {
    props.post.Sidebar_Featured_Mode = 'global'
    props.post.Sidebar_Featured_Title = ''
    props.post.Sidebar_Featured_Ids = []
  }
}

function setMasterLayout(val: string) {
  const next = clonePostOverride()
  next.layout = val === 'show' || val === 'hide' ? val : 'global'
  commitPostOverride(next)
}

function setBlockMode(
  blockKey: 'featured' | 'showcase' | 'categories' | 'miniToc' | 'stickyCta',
  modeVal: SidebarBlockMode,
) {
  const next = clonePostOverride()
  next[blockKey].mode = modeVal
  commitPostOverride(next)
}

function updateFeaturedBlock(patch: Partial<PostSidebarOverride['featured']>) {
  const next = clonePostOverride()
  next.featured = { ...next.featured, ...patch }
  commitPostOverride(next)
}

function updateShowcaseBlock(patch: Partial<PostSidebarOverride['showcase']>) {
  const next = clonePostOverride()
  next.showcase = { ...next.showcase, ...patch }
  commitPostOverride(next)
}

function updateCategoriesBlock(patch: Partial<PostSidebarOverride['categories']>) {
  const next = clonePostOverride()
  next.categories = { ...next.categories, ...patch }
  commitPostOverride(next)
}

function updateMiniTocBlock(patch: Partial<PostSidebarOverride['miniToc']>) {
  const next = clonePostOverride()
  next.miniToc = { ...next.miniToc, ...patch }
  commitPostOverride(next)
}

function updateStickyCtaBlock(patch: Partial<PostSidebarOverride['stickyCta']>) {
  const next = clonePostOverride()
  next.stickyCta = { ...next.stickyCta, ...patch }
  commitPostOverride(next)
}

function resetPostSidebarToGlobal() {
  commitPostOverride(normalizePostSidebarOverride({}))
}

// Summaries
const featuredRowSummary = computed(() => {
  const f = postOv.value.featured
  if (f.mode === 'hidden') return 'Đang ẩn riêng ở bài này'
  if (f.mode === 'custom') {
    const title = f.title || globalConfig.value.featuredTitle
    return f.source === 'manual'
      ? `Tùy chỉnh: "${title}" · Tự chọn (${f.postIds.length} bài)`
      : `Tùy chỉnh: "${title}" · Tự động (${f.maxCount || globalConfig.value.featuredMaxCount} bài)`
  }
  if (!globalConfig.value.showFeatured) return 'Theo chung: Đang ẩn'
  return `Theo chung: "${globalConfig.value.featuredTitle}" · ${
    globalConfig.value.featuredMode === 'manual'
      ? `Tự chọn (${globalConfig.value.featuredPostIds.length} bài)`
      : `Tự động (${globalConfig.value.featuredMaxCount} bài)`
  }`
})

const showcaseRowSummary = computed(() => {
  const s = postOv.value.showcase
  if (s.mode === 'hidden') return 'Đang ẩn riêng ở bài này'
  if (s.mode === 'custom') {
    const title = s.title || globalConfig.value.showcaseTitle
    return s.source === 'manual'
      ? `Tùy chỉnh: "${title}" · Tự chọn (${s.itemKeys.length} mục)`
      : `Tùy chỉnh: "${title}" · Tự động (${s.maxCount || globalConfig.value.showcaseMaxCount} mục)`
  }
  if (!globalConfig.value.showShowcase) return 'Theo chung: Đang ẩn'
  return `Theo chung: "${globalConfig.value.showcaseTitle}" (${globalConfig.value.showcaseMaxCount} mục)`
})

const categoriesRowSummary = computed(() => {
  const c = postOv.value.categories
  if (c.mode === 'hidden') return 'Đang ẩn riêng ở bài này'
  if (c.mode === 'custom') {
    const title = c.title || globalConfig.value.categoriesTitle
    if (c.source === 'manual') {
      return `Tùy chỉnh: "${title}" · ${c.categorySlugs.length}/${allBlogCategoriesPool.value.length} chuyên mục`
    }
    const renamed = Object.keys(c.customLabels || {}).length
    return renamed > 0 ? `Tùy chỉnh: "${title}" · Đổi tên ${renamed} mục` : `Tùy chỉnh: "${title}" · Tự động`
  }
  return globalConfig.value.showCategories
    ? `Theo chung: "${globalConfig.value.categoriesTitle}"${
        globalConfig.value.categoriesMode === 'manual'
          ? ` (${globalConfig.value.categorySlugs.length} mục)`
          : ''
      }`
    : 'Theo chung: Đang ẩn'
})

const miniTocRowSummary = computed(() => {
  const t = postOv.value.miniToc
  if (t.mode === 'hidden') return 'Đang ẩn riêng ở bài này'
  if (t.mode === 'custom') return `Tùy chỉnh: "${t.title || globalConfig.value.miniTocTitle}"`
  return globalConfig.value.showMiniToc
    ? `Theo chung: "${globalConfig.value.miniTocTitle}"`
    : 'Theo chung: Đang ẩn'
})

const stickyCtaRowSummary = computed(() => {
  const c = postOv.value.stickyCta
  if (c.mode === 'hidden') return 'Đang ẩn riêng ở bài này'
  if (c.mode === 'custom') {
    const btn = c.btnText || globalConfig.value.stickyCtaBtnText
    return `Tùy chỉnh: "${btn}"${c.btnUrl ? ` → ${c.btnUrl}` : ''}`
  }
  return globalConfig.value.showStickyCta
    ? `Theo chung: "${globalConfig.value.stickyCtaBtnText}"`
    : 'Theo chung: Đang ẩn'
})

// Per-post Featured manual picker
const postSelectedPosts = computed(() => {
  if (!props.post) return []
  const byId = new Map((props.posts || []).map((p) => [p.ID, p]))
  return postOv.value.featured.postIds
    .filter((id) => !props.post?.ID || id !== props.post.ID)
    .map((id) => byId.get(id))
    .filter((x): x is BlogPostRecord => Boolean(x))
})

const postCandidates = computed(() => {
  if (!props.post) return []
  const picked = new Set(postOv.value.featured.postIds)
  const q = postFeaturedSearch.value.trim().toLowerCase()
  return publishedPosts.value
    .filter((p) => p.ID !== props.post?.ID && !picked.has(p.ID))
    .filter((p) => !q || `${p.Title} ${p.Category_Name} ${p.Slug}`.toLowerCase().includes(q))
    .slice(0, 8)
})

function addPostPicked(id: string) {
  if (!props.post || id === props.post.ID) return
  const list = [...postOv.value.featured.postIds]
  if (!list.includes(id)) list.push(id)
  updateFeaturedBlock({ postIds: list })
}

function removePostPicked(id: string) {
  updateFeaturedBlock({ postIds: postOv.value.featured.postIds.filter((x) => x !== id) })
}

function movePostPicked(idx: number, delta: number) {
  const list = [...postOv.value.featured.postIds]
  const target = idx + delta
  if (target < 0 || target >= list.length) return
  const moved = list.splice(idx, 1)[0]
  if (moved !== undefined) list.splice(target, 0, moved)
  updateFeaturedBlock({ postIds: list })
}

// Per-post Showcase Solutions manual picker
const postSelectedShowcase = computed(() => {
  const byKey = new Map(DEFAULT_SIDEBAR_SOLUTIONS.map((x) => [x.key, x]))
  return postOv.value.showcase.itemKeys
    .map((k) => byKey.get(k))
    .filter((x): x is (typeof DEFAULT_SIDEBAR_SOLUTIONS)[number] => Boolean(x))
})

const showcaseCandidates = computed(() => {
  const picked = new Set(postOv.value.showcase.itemKeys)
  const q = postShowcaseSearch.value.trim().toLowerCase()
  return DEFAULT_SIDEBAR_SOLUTIONS.filter((x) => !picked.has(x.key)).filter(
    (x) => !q || `${x.label} ${x.sub} ${x.kind}`.toLowerCase().includes(q),
  )
})

function addShowcasePicked(key: string) {
  const list = [...postOv.value.showcase.itemKeys]
  if (!list.includes(key)) list.push(key)
  updateShowcaseBlock({ itemKeys: list })
}

function removeShowcasePicked(key: string) {
  updateShowcaseBlock({ itemKeys: postOv.value.showcase.itemKeys.filter((k) => k !== key) })
}

function moveShowcasePicked(idx: number, delta: number) {
  const list = [...postOv.value.showcase.itemKeys]
  const target = idx + delta
  if (target < 0 || target >= list.length) return
  const moved = list.splice(idx, 1)[0]
  if (moved !== undefined) list.splice(target, 0, moved)
  updateShowcaseBlock({ itemKeys: list })
}

// Per-post Blog Categories editor helpers
const postCategoryEditorRows = computed(() =>
  buildCategoryEditorRows(
    postOv.value.categories.source,
    postOv.value.categories.categorySlugs,
    postOv.value.categories.customLabels,
  ),
)

const postVisibleCategoryCount = computed(
  () => postCategoryEditorRows.value.filter((r) => r.visible).length,
)

const hasPostCategoryCustomizations = computed(
  () =>
    postOv.value.categories.source === 'manual' ||
    Object.keys(postOv.value.categories.customLabels || {}).length > 0,
)

function togglePostCategory(slug: string) {
  const visibleSlugs = postCategoryEditorRows.value.filter((r) => r.visible).map((r) => r.Slug)
  const idx = visibleSlugs.indexOf(slug)
  if (idx >= 0) visibleSlugs.splice(idx, 1)
  else visibleSlugs.push(slug)
  updateCategoriesBlock({ source: 'manual', categorySlugs: visibleSlugs })
}

function movePostCategory(slug: string, delta: number) {
  const visibleSlugs = postCategoryEditorRows.value.filter((r) => r.visible).map((r) => r.Slug)
  const idx = visibleSlugs.indexOf(slug)
  const target = idx + delta
  if (idx < 0 || target < 0 || target >= visibleSlugs.length) return
  const moved = visibleSlugs.splice(idx, 1)[0]
  if (moved !== undefined) visibleSlugs.splice(target, 0, moved)
  updateCategoriesBlock({ source: 'manual', categorySlugs: visibleSlugs })
}

function setPostCategoryLabel(slug: string, val: string) {
  const next = { ...postOv.value.categories.customLabels }
  if (val.trim()) next[slug] = val
  else delete next[slug]
  updateCategoriesBlock({ customLabels: next })
}

function resetPostCategoriesSelection() {
  updateCategoriesBlock({ source: 'auto', categorySlugs: [], customLabels: {} })
}

// --- PER-POST LIVE PREVIEW COMPUTEDS ---
const postPreviewShowcaseItems = computed(() =>
  resolveSidebarSolutions(effectivePostSidebar.value.showcase),
)

const postPreviewBlogCategories = computed(() =>
  resolveSidebarBlogCategories(
    effectivePostSidebar.value.categories,
    props.categories || [],
    props.posts || [],
  ),
)

const postPreviewTocItems = computed(() => {
  if (!props.post) return []
  return extractTocAndInjectHeadingIds(sanitizeBlogHtml(props.post.Content_HTML || ''), {
    maxLevel: Number(props.post.TOC_Max_Level) || 3,
    customLabels: props.post.TOC_Custom_Labels || {},
    hiddenIds: props.post.TOC_Hidden_Ids || [],
  }).tocItems
})

const postPreviewShowMiniToc = computed(() =>
  Boolean(
    effectivePostSidebar.value.enabled &&
      effectivePostSidebar.value.miniToc.visible &&
      props.post?.TOC_Enabled !== false &&
      postPreviewTocItems.value.length > 0,
  ),
)

const postPreviewHasAnyWidget = computed(() =>
  Boolean(
    effectivePostSidebar.value.enabled &&
      (effectivePostSidebar.value.featured.visible ||
        effectivePostSidebar.value.showcase.visible ||
        (effectivePostSidebar.value.categories.visible && postPreviewBlogCategories.value.length > 0) ||
        postPreviewShowMiniToc.value ||
        effectivePostSidebar.value.stickyCta.visible),
  ),
)
</script>

<template>
  <!-- GLOBAL BLOG SIDEBAR SETTINGS TAB -->
  <div v-if="mode === 'global'" class="panel-card sb-global-card">
    <div class="sb-top-head">
      <div>
        <h3><i class="fas fa-columns"></i> Cấu hình Cột phải (Sidebar) trang đọc bài Blog</h3>
        <p class="sb-sub">
          Thiết lập mặc định cho toàn bộ bài viết trên <code>/blog/:slug</code> (mỗi bài vẫn có thể tùy chỉnh hoặc ẩn từng khối riêng khi soạn bài).
        </p>
      </div>
      <label class="sb-toggle-pill">
        <input v-model="draft.enabled" type="checkbox" />
        <span>{{ draft.enabled ? 'Đang bật Sidebar' : 'Đang tắt Sidebar' }}</span>
      </label>
    </div>

    <div v-if="draft.enabled" class="sb-global-grid">
      <div class="sb-blocks-stack">
        <!-- 1. FEATURED POSTS -->
        <div class="sb-sec">
          <div class="sb-sec-head">
            <h4>1. Khối Bài viết nổi bật</h4>
            <label class="sb-inline-toggle">
              <input v-model="draft.showFeatured" type="checkbox" />
              <span>{{ draft.showFeatured ? 'Hiện' : 'Ẩn' }}</span>
            </label>
          </div>
          <div v-if="draft.showFeatured" class="sb-sec-body">
            <div class="sb-two-col">
              <div class="sb-field">
                <label>Tiêu đề Header (tùy biến)</label>
                <input v-model="draft.featuredTitle" type="text" placeholder="Bài viết nổi bật" />
              </div>
              <div class="sb-field">
                <label>Nguồn lấy bài viết</label>
                <select v-model="draft.featuredMode">
                  <option value="auto">Tự động lấy bài đã Ghim (bù bài mới nhất)</option>
                  <option value="manual">Tự chọn danh sách bài viết thủ công</option>
                </select>
              </div>
            </div>

            <div v-if="draft.featuredMode === 'auto'" class="sb-field" style="max-width: 240px">
              <label>Số bài viết tối đa</label>
              <select v-model.number="draft.featuredMaxCount">
                <option :value="3">3 bài viết</option>
                <option :value="4">4 bài viết</option>
                <option :value="5">5 bài viết (Khuyên dùng)</option>
                <option :value="6">6 bài viết</option>
                <option :value="8">8 bài viết</option>
              </select>
            </div>

            <div v-else class="sb-picker">
              <div class="sb-picker-title">Danh sách đã chọn ({{ globalSelectedPosts.length }} bài)</div>
              <div v-if="globalSelectedPosts.length" class="sb-picked-list">
                <div v-for="(p, idx) in globalSelectedPosts" :key="'gf-' + p.ID" class="sb-picked-item">
                  <span class="sb-picked-idx">{{ idx + 1 }}</span>
                  <div class="sb-opt-thumb">
                    <img
                      v-if="p.Featured_Image"
                      :src="p.Featured_Image"
                      :alt="p.Title"
                      loading="lazy"
                    />
                    <i v-else class="far fa-image"></i>
                  </div>
                  <div class="sb-opt-meta">
                    <span class="sb-picked-name">{{ p.Title }}</span>
                    <small v-if="p.Category_Name">{{ p.Category_Name }}</small>
                  </div>
                  <div class="sb-picked-btns">
                    <button type="button" class="sb-mini-btn" :disabled="idx === 0" title="Đưa lên" @click="moveGlobalPicked(idx, -1)">
                      <i class="fas fa-chevron-up"></i>
                    </button>
                    <button type="button" class="sb-mini-btn" :disabled="idx === globalSelectedPosts.length - 1" title="Đưa xuống" @click="moveGlobalPicked(idx, 1)">
                      <i class="fas fa-chevron-down"></i>
                    </button>
                    <button type="button" class="sb-mini-btn is-danger" title="Gỡ" @click="removeGlobalPicked(p.ID)">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                </div>
              </div>
              <p v-else class="sb-muted">Chưa chọn bài nào (nếu để trống sẽ tự lấy bài đã ghim).</p>

              <input v-model="globalPostSearch" type="text" class="sb-search" placeholder="Tìm bài viết đã xuất bản để thêm..." />
              <div v-if="globalCandidates.length" class="sb-cand-list">
                <button
                  v-for="cand in globalCandidates"
                  :key="'gc-' + cand.ID"
                  type="button"
                  class="sb-cand-btn"
                  @click="addGlobalPicked(cand.ID)"
                >
                  <i class="fas fa-plus sb-cand-plus"></i>
                  <div class="sb-opt-thumb">
                    <img
                      v-if="cand.Featured_Image"
                      :src="cand.Featured_Image"
                      :alt="cand.Title"
                      loading="lazy"
                    />
                    <i v-else class="far fa-image"></i>
                  </div>
                  <div class="sb-opt-meta">
                    <span class="sb-cand-title">{{ cand.Title }}</span>
                    <small v-if="cand.Category_Name">{{ cand.Category_Name }}</small>
                  </div>
                  <em v-if="cand.Pinned" class="sb-tag is-pin">Ghim</em>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. SHOWCASE SOLUTIONS + TRIAL CTA -->
        <div class="sb-sec">
          <div class="sb-sec-head">
            <h4>2. Khối Giải pháp KiotViet + Nút Dùng thử miễn phí</h4>
            <label class="sb-inline-toggle">
              <input v-model="draft.showShowcase" type="checkbox" />
              <span>{{ draft.showShowcase ? 'Hiện' : 'Ẩn' }}</span>
            </label>
          </div>
          <div v-if="draft.showShowcase" class="sb-sec-body">
            <div class="sb-two-col">
              <div class="sb-field">
                <label>Tiêu đề khối</label>
                <input v-model="draft.showcaseTitle" type="text" placeholder="Giải pháp & Dịch vụ KiotViet" />
              </div>
              <div class="sb-field">
                <label>Số mục hiển thị</label>
                <select v-model.number="draft.showcaseMaxCount">
                  <option :value="4">4 mục</option>
                  <option :value="5">5 mục (Khuyên dùng)</option>
                  <option :value="6">6 mục</option>
                  <option :value="8">8 mục</option>
                </select>
              </div>
              <div class="sb-field">
                <label>Chữ trên nút CTA</label>
                <input v-model="draft.showcaseCtaText" type="text" placeholder="Đăng ký dùng thử miễn phí" />
              </div>
              <div class="sb-field">
                <label>Dòng nhấn phụ dưới nút CTA</label>
                <input v-model="draft.showcaseCtaSub" type="text" placeholder="Chỉ từ 8K/ngày — Tặng Chữ ký số & HĐĐT" />
              </div>
            </div>
          </div>
        </div>

        <!-- 3. BLOG CATEGORIES (SILO) -->
        <div class="sb-sec">
          <div class="sb-sec-head">
            <h4>3. Chuyên mục Blog (SILO)</h4>
            <label class="sb-inline-toggle">
              <input v-model="draft.showCategories" type="checkbox" />
              <span>{{ draft.showCategories ? 'Hiện' : 'Ẩn' }}</span>
            </label>
          </div>
          <div v-if="draft.showCategories" class="sb-sec-body">
            <div class="sb-field" style="max-width: 360px">
              <label>Tiêu đề hộp chuyên mục</label>
              <input v-model="draft.categoriesTitle" type="text" placeholder="Chuyên mục Blog" />
            </div>

            <div class="sb-cat-editor">
              <div class="sb-cat-editor-head">
                <span>
                  Chọn, đổi tên &amp; sắp xếp chuyên mục ({{ globalVisibleCategoryCount }}/{{ globalCategoryEditorRows.length }} đang hiện)
                </span>
                <button
                  v-if="hasGlobalCategoryCustomizations"
                  type="button"
                  class="sb-link-btn"
                  @click="resetGlobalCategories"
                >
                  Đặt lại mặc định
                </button>
              </div>
              <div v-if="globalCategoryEditorRows.length" class="sb-cat-rows">
                <div
                  v-for="(cat, idx) in globalCategoryEditorRows"
                  :key="'gcat-row-' + cat.Slug"
                  class="sb-cat-row"
                  :class="{ 'is-off': !cat.visible }"
                >
                  <button
                    type="button"
                    class="sb-mini-btn"
                    :class="{ 'is-eye-on': cat.visible }"
                    :title="cat.visible ? 'Ẩn chuyên mục này' : 'Hiện chuyên mục này'"
                    @click="toggleGlobalCategory(cat.Slug)"
                  >
                    <i :class="cat.visible ? 'fas fa-eye' : 'fas fa-eye-slash'"></i>
                  </button>
                  <input
                    type="text"
                    class="sb-cat-input"
                    :value="cat.customLabel"
                    :placeholder="cat.originalName"
                    :disabled="!cat.visible"
                    @input="setGlobalCategoryLabel(cat.Slug, ($event.target as HTMLInputElement).value)"
                  />
                  <span class="sb-cat-pill">{{ cat.count }} bài</span>
                  <div class="sb-picked-btns">
                    <button type="button" class="sb-mini-btn" :disabled="!cat.visible || idx === 0" title="Đưa lên" @click="moveGlobalCategory(cat.Slug, -1)">
                      <i class="fas fa-chevron-up"></i>
                    </button>
                    <button type="button" class="sb-mini-btn" :disabled="!cat.visible || idx >= globalVisibleCategoryCount - 1" title="Đưa xuống" @click="moveGlobalCategory(cat.Slug, 1)">
                      <i class="fas fa-chevron-down"></i>
                    </button>
                  </div>
                </div>
              </div>
              <p v-else class="sb-muted" style="margin: 0">Chưa có chuyên mục Blog nào.</p>
            </div>
          </div>
        </div>

        <!-- 4. STICKY MINI TOC -->
        <div class="sb-sec">
          <div class="sb-sec-head">
            <h4>4. Mục lục mini bám cuộn (ScrollSpy)</h4>
            <label class="sb-inline-toggle">
              <input v-model="draft.showMiniToc" type="checkbox" />
              <span>{{ draft.showMiniToc ? 'Hiện' : 'Ẩn' }}</span>
            </label>
          </div>
          <div v-if="draft.showMiniToc" class="sb-sec-body">
            <div class="sb-field" style="max-width: 360px; margin-bottom: 0">
              <label>Tiêu đề mục lục mini</label>
              <input v-model="draft.miniTocTitle" type="text" placeholder="Trong bài viết này" />
            </div>
          </div>
        </div>

        <!-- 5. STICKY CONVERSION CTA CARD -->
        <div class="sb-sec">
          <div class="sb-sec-head">
            <h4>5. Thẻ CTA chuyển đổi bám cuộn (dưới Mục lục mini)</h4>
            <label class="sb-inline-toggle">
              <input v-model="draft.showStickyCta" type="checkbox" />
              <span>{{ draft.showStickyCta ? 'Hiện' : 'Ẩn' }}</span>
            </label>
          </div>
          <div v-if="draft.showStickyCta" class="sb-sec-body">
            <div class="sb-two-col">
              <div class="sb-field">
                <label>Tiêu đề thẻ CTA</label>
                <input v-model="draft.stickyCtaTitle" type="text" placeholder="Trải nghiệm KiotViet miễn phí" />
              </div>
              <div class="sb-field">
                <label>Mô tả ngắn / Ưu đãi</label>
                <input v-model="draft.stickyCtaDesc" type="text" placeholder="Chỉ từ 8K/ngày — Tặng Chữ ký số & HĐĐT" />
              </div>
              <div class="sb-field">
                <label>Chữ trên nút CTA chính</label>
                <input v-model="draft.stickyCtaBtnText" type="text" placeholder="Đăng ký dùng thử miễn phí" />
              </div>
              <div class="sb-field">
                <label>Link nút CTA chính (trống = link dùng thử)</label>
                <input v-model="draft.stickyCtaBtnUrl" type="text" placeholder="https://... hoặc /phi-dich-vu" />
              </div>
              <div class="sb-field" style="margin-bottom: 0">
                <label>Chữ nút phụ (tùy chọn, trống = ẩn)</label>
                <input v-model="draft.stickyCtaSecondaryText" type="text" placeholder="Liên hệ tư vấn 24/24" />
              </div>
              <div class="sb-field" style="margin-bottom: 0">
                <label>Link nút phụ</label>
                <input v-model="draft.stickyCtaSecondaryUrl" type="text" placeholder="/lien-he hoặc tel:0933511334" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- LIVE PREVIEW (GLOBAL) -->
      <aside class="sb-preview is-global-pv">
        <div class="sb-pv-head">
          <span class="sb-pv-kicker"><i class="far fa-eye"></i> Xem trước cột phải PC</span>
          <span class="sb-live-dot">Live</span>
        </div>
        <div v-if="draft.showFeatured" class="sb-pv-card">
          <div class="sb-pv-title">{{ draft.featuredTitle || 'Bài viết nổi bật' }}</div>
          <ul v-if="globalPreviewFeatured.items.length" class="sb-pv-list">
            <li v-for="(it, i) in globalPreviewFeatured.items" :key="'gpv-' + it.ID">
              <div class="sb-pv-thumb">
                <img v-if="it.Featured_Image" :src="it.Featured_Image" :alt="it.Title" loading="lazy" />
                <span v-else>{{ String(i + 1).padStart(2, '0') }}</span>
              </div>
              <strong>{{ it.Title }}</strong>
            </li>
          </ul>
          <p v-else class="sb-muted">Chưa có bài viết đã xuất bản.</p>
        </div>

        <div v-if="draft.showShowcase" class="sb-pv-card">
          <div class="sb-pv-title">{{ draft.showcaseTitle || 'Giải pháp & Dịch vụ KiotViet' }}</div>
          <ul v-if="globalPreviewShowcase.length" class="sb-pv-links">
            <li v-for="sh in globalPreviewShowcase" :key="'gsh-' + sh.key">
              <div class="sb-pv-link-left">
                <img v-if="sh.thumb" :src="sh.thumb" :alt="sh.label" class="sb-pv-mini-thumb" loading="lazy" />
                <span>{{ sh.label }}</span>
              </div>
              <i class="fas fa-chevron-right"></i>
            </li>
          </ul>
          <div class="sb-pv-cta">{{ draft.showcaseCtaText || 'Đăng ký dùng thử miễn phí' }} →</div>
          <div v-if="draft.showcaseCtaSub" class="sb-pv-sub">{{ draft.showcaseCtaSub }}</div>
        </div>

        <div v-if="draft.showCategories && globalPreviewCategories.length" class="sb-pv-card">
          <div class="sb-pv-title">{{ draft.categoriesTitle || 'Chuyên mục Blog' }}</div>
          <ul class="sb-pv-cats">
            <li v-for="cat in globalPreviewCategories" :key="'gcat-' + cat.Slug">
              <span>{{ cat.Name }}</span>
              <em>{{ cat.count }}</em>
            </li>
          </ul>
        </div>

        <div v-if="draft.showMiniToc" class="sb-pv-card is-accent">
          <div class="sb-pv-mtoc-head">
            <span class="sb-pv-title is-inline">{{ draft.miniTocTitle || 'Trong bài viết này' }}</span>
            <span class="sb-pv-pct">28%</span>
          </div>
          <div class="sb-pv-bar"><i style="width: 28%"></i></div>
          <div class="sb-pv-toc-sample">1. Tổng quan KiotViet · 2. Bảng giá · 3. Câu hỏi thường gặp</div>
        </div>

        <div v-if="draft.showStickyCta" class="sb-pv-card is-sticky-cta">
          <div class="sb-pv-scta-title">{{ draft.stickyCtaTitle || 'Trải nghiệm KiotViet miễn phí' }}</div>
          <p v-if="draft.stickyCtaDesc" class="sb-pv-scta-desc">{{ draft.stickyCtaDesc }}</p>
          <div class="sb-pv-cta">{{ draft.stickyCtaBtnText || 'Đăng ký dùng thử miễn phí' }} →</div>
          <div v-if="draft.stickyCtaSecondaryText" class="sb-pv-cta-sec">
            {{ draft.stickyCtaSecondaryText }}
          </div>
        </div>
      </aside>
    </div>

    <div class="sb-footer">
      <button type="button" class="sb-btn-primary" :disabled="saving" @click="handleSaveGlobal">
        <i class="fas fa-save"></i> {{ saving ? 'Đang lưu...' : 'Lưu cấu hình Sidebar' }}
      </button>
      <button type="button" class="sb-btn-outline" @click="resetGlobalDefaults">
        <i class="fas fa-undo"></i> Khôi phục mặc định
      </button>
    </div>
  </div>

  <!-- PER-POST 4-BLOCK SIDEBAR OVERRIDE + LIVE VISUAL PREVIEW -->
  <div v-else-if="post" class="panel-card sb-post-card">
    <div class="sb-top-head sb-post-head">
      <div>
        <div class="sb-title-row">
          <h3><i class="fas fa-columns"></i> Sidebar phải của bài viết này</h3>
          <span class="sb-ov-pill" :class="{ 'is-custom': effectivePostSidebar.overriddenCount > 0 }">
            {{
              effectivePostSidebar.overriddenCount > 0
                ? `Tùy chỉnh ${effectivePostSidebar.overriddenCount} mục`
                : 'Đang theo cấu hình chung'
            }}
          </span>
        </div>
        <p class="sb-sub">
          Từng khối mặc định kế thừa cấu hình chung của Blog. Bấm <strong>Tùy chỉnh</strong> hoặc <strong>Ẩn</strong> ở bất kỳ khối nào và xem trước ngay bên dưới/bên cạnh.
        </p>
      </div>

      <div class="sb-master-ctrl">
        <select
          class="sb-master-select"
          :value="postOv.layout"
          aria-label="Hiển thị Sidebar bài viết này"
          @change="setMasterLayout(($event.target as HTMLSelectElement).value)"
        >
          <option value="global">
            Theo chung ({{ globalConfig.enabled ? 'Đang bật' : 'Đang tắt' }})
          </option>
          <option value="show">Luôn hiện Sidebar bài này</option>
          <option value="hide">Ẩn toàn bộ Sidebar bài này</option>
        </select>
        <button
          v-if="effectivePostSidebar.overriddenCount > 0"
          type="button"
          class="sb-btn-outline sm"
          title="Đưa tất cả 4 khối về Theo cấu hình chung"
          @click="resetPostSidebarToGlobal"
        >
          <i class="fas fa-undo"></i> Theo chung
        </button>
      </div>
    </div>

    <div class="sb-post-grid">
      <!-- 4 INDEPENDENT COMPACT BLOCKS -->
      <div class="sb-blocks-stack">
        <div v-if="postOv.layout === 'hide'" class="sb-notice">
          <strong>Đã ẩn toàn bộ Sidebar phải riêng cho bài viết này.</strong>
          <span>Bài viết sẽ hiển thị 1 cột rộng rãi căn giữa màn hình.</span>
        </div>

        <template v-else>
          <div v-if="!effectivePostSidebar.enabled" class="sb-notice is-warn">
            <strong>Cấu hình chung của Blog hiện đang tắt Sidebar.</strong>
            <span>Chọn <em>"Luôn hiện Sidebar bài này"</em> ở góc trên phải nếu muốn bật riêng cho bài này.</span>
          </div>

          <!-- BLOCK 1: FEATURED POSTS -->
          <div class="sb-row-card" :class="`is-${postOv.featured.mode}`">
            <div class="sb-row-head">
              <div class="sb-row-info">
                <strong>1. Bài viết nổi bật</strong>
                <span>{{ featuredRowSummary }}</span>
              </div>
              <div class="sb-seg" role="group" aria-label="Chế độ Bài viết nổi bật">
                <button type="button" :class="{ active: postOv.featured.mode === 'global' }" @click="setBlockMode('featured', 'global')">Theo chung</button>
                <button type="button" :class="{ active: postOv.featured.mode === 'custom' }" @click="setBlockMode('featured', 'custom')">Tùy chỉnh</button>
                <button type="button" :class="{ active: postOv.featured.mode === 'hidden', 'is-hide': postOv.featured.mode === 'hidden' }" @click="setBlockMode('featured', 'hidden')">Ẩn</button>
              </div>
            </div>

            <div v-if="postOv.featured.mode === 'custom'" class="sb-row-body">
              <div class="sb-two-col">
                <div class="sb-field">
                  <label>Tiêu đề Header riêng (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.featured.title"
                    :placeholder="globalConfig.featuredTitle || 'Bài viết nổi bật'"
                    @input="updateFeaturedBlock({ title: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="sb-field">
                  <label>Nguồn lấy bài</label>
                  <select
                    :value="postOv.featured.source"
                    @change="updateFeaturedBlock({ source: ($event.target as HTMLSelectElement).value as 'auto' | 'manual' })"
                  >
                    <option value="auto">Tự động bài ghim (bù bài mới nhất)</option>
                    <option value="manual">Tự chọn danh sách bài riêng</option>
                  </select>
                </div>
              </div>

              <div v-if="postOv.featured.source === 'auto'" class="sb-field" style="max-width: 240px; margin-bottom: 0">
                <label>Số bài viết tối đa</label>
                <select
                  :value="postOv.featured.maxCount"
                  @change="updateFeaturedBlock({ maxCount: Number(($event.target as HTMLSelectElement).value) || 0 })"
                >
                  <option :value="0">Theo chung ({{ globalConfig.featuredMaxCount }} bài)</option>
                  <option :value="3">3 bài viết</option>
                  <option :value="4">4 bài viết</option>
                  <option :value="5">5 bài viết</option>
                  <option :value="6">6 bài viết</option>
                  <option :value="8">8 bài viết</option>
                </select>
              </div>

              <div v-else class="sb-picker">
                <div class="sb-picker-title">Bài đã chọn riêng ({{ postSelectedPosts.length }} bài)</div>
                <div v-if="postSelectedPosts.length" class="sb-picked-list">
                  <div v-for="(p, idx) in postSelectedPosts" :key="'pf-' + p.ID" class="sb-picked-item">
                    <span class="sb-picked-idx">{{ idx + 1 }}</span>
                    <div class="sb-opt-thumb">
                      <img v-if="p.Featured_Image" :src="p.Featured_Image" :alt="p.Title" loading="lazy" />
                      <i v-else class="far fa-image"></i>
                    </div>
                    <div class="sb-opt-meta">
                      <span class="sb-picked-name">{{ p.Title }}</span>
                      <small v-if="p.Category_Name">{{ p.Category_Name }}</small>
                    </div>
                    <div class="sb-picked-btns">
                      <button type="button" class="sb-mini-btn" :disabled="idx === 0" title="Đưa lên" @click="movePostPicked(idx, -1)">
                        <i class="fas fa-chevron-up"></i>
                      </button>
                      <button type="button" class="sb-mini-btn" :disabled="idx === postSelectedPosts.length - 1" title="Đưa xuống" @click="movePostPicked(idx, 1)">
                        <i class="fas fa-chevron-down"></i>
                      </button>
                      <button type="button" class="sb-mini-btn is-danger" title="Gỡ" @click="removePostPicked(p.ID)">
                        <i class="fas fa-times"></i>
                      </button>
                    </div>
                  </div>
                </div>
                <p v-else class="sb-muted">Chưa chọn bài nào (nếu để trống sẽ tự lấy bài ghim).</p>

                <input v-model="postFeaturedSearch" type="text" class="sb-search" placeholder="Tìm bài viết đã xuất bản để thêm..." />
                <div v-if="postCandidates.length" class="sb-cand-list">
                  <button
                    v-for="cand in postCandidates"
                    :key="'pc-' + cand.ID"
                    type="button"
                    class="sb-cand-btn"
                    @click="addPostPicked(cand.ID)"
                  >
                    <i class="fas fa-plus sb-cand-plus"></i>
                    <div class="sb-opt-thumb">
                      <img v-if="cand.Featured_Image" :src="cand.Featured_Image" :alt="cand.Title" loading="lazy" />
                      <i v-else class="far fa-image"></i>
                    </div>
                    <div class="sb-opt-meta">
                      <span class="sb-cand-title">{{ cand.Title }}</span>
                      <small v-if="cand.Category_Name">{{ cand.Category_Name }}</small>
                    </div>
                    <em v-if="cand.Pinned" class="sb-tag is-pin">Ghim</em>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- BLOCK 2: KIOTVIET SOLUTIONS + CTA -->
          <div class="sb-row-card" :class="`is-${postOv.showcase.mode}`">
            <div class="sb-row-head">
              <div class="sb-row-info">
                <strong>2. Giải pháp &amp; Dịch vụ KiotViet + CTA</strong>
                <span>{{ showcaseRowSummary }}</span>
              </div>
              <div class="sb-seg" role="group" aria-label="Chế độ Giải pháp KiotViet">
                <button type="button" :class="{ active: postOv.showcase.mode === 'global' }" @click="setBlockMode('showcase', 'global')">Theo chung</button>
                <button type="button" :class="{ active: postOv.showcase.mode === 'custom' }" @click="setBlockMode('showcase', 'custom')">Tùy chỉnh</button>
                <button type="button" :class="{ active: postOv.showcase.mode === 'hidden', 'is-hide': postOv.showcase.mode === 'hidden' }" @click="setBlockMode('showcase', 'hidden')">Ẩn</button>
              </div>
            </div>

            <div v-if="postOv.showcase.mode === 'custom'" class="sb-row-body">
              <div class="sb-two-col">
                <div class="sb-field">
                  <label>Tiêu đề khối riêng (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.showcase.title"
                    :placeholder="globalConfig.showcaseTitle"
                    @input="updateShowcaseBlock({ title: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="sb-field">
                  <label>Nguồn danh sách giải pháp</label>
                  <select
                    :value="postOv.showcase.source"
                    @change="updateShowcaseBlock({ source: ($event.target as HTMLSelectElement).value as 'auto' | 'manual' })"
                  >
                    <option value="auto">Tự động Giải pháp &amp; Bảng phí KiotViet</option>
                    <option value="manual">Tự chọn giải pháp khớp chủ đề bài này</option>
                  </select>
                </div>
                <div class="sb-field">
                  <label>Chữ trên nút CTA (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.showcase.ctaText"
                    :placeholder="globalConfig.showcaseCtaText"
                    @input="updateShowcaseBlock({ ctaText: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="sb-field">
                  <label>Dòng nhấn phụ CTA (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.showcase.ctaSub"
                    :placeholder="globalConfig.showcaseCtaSub"
                    @input="updateShowcaseBlock({ ctaSub: ($event.target as HTMLInputElement).value })"
                  />
                </div>
              </div>

              <div v-if="postOv.showcase.source === 'auto'" class="sb-field" style="max-width: 240px; margin-bottom: 0">
                <label>Số mục hiển thị</label>
                <select
                  :value="postOv.showcase.maxCount"
                  @change="updateShowcaseBlock({ maxCount: Number(($event.target as HTMLSelectElement).value) || 0 })"
                >
                  <option :value="0">Theo chung ({{ globalConfig.showcaseMaxCount }} mục)</option>
                  <option :value="4">4 mục</option>
                  <option :value="5">5 mục</option>
                  <option :value="6">6 mục</option>
                  <option :value="8">8 mục</option>
                </select>
              </div>

              <div v-else class="sb-picker">
                <div class="sb-picker-title">Giải pháp / Trang đích đã chọn ({{ postSelectedShowcase.length }} mục)</div>
                <div v-if="postSelectedShowcase.length" class="sb-picked-list">
                  <div v-for="(sh, idx) in postSelectedShowcase" :key="'psh-' + sh.key" class="sb-picked-item">
                    <span class="sb-picked-idx">{{ idx + 1 }}</span>
                    <div class="sb-opt-thumb">
                      <img v-if="sh.thumb" :src="sh.thumb" :alt="sh.label" loading="lazy" />
                      <i v-else class="far fa-image"></i>
                    </div>
                    <div class="sb-opt-meta">
                      <span class="sb-picked-name">{{ sh.label }}</span>
                      <small>{{ sh.sub }}</small>
                    </div>
                    <em class="sb-tag">{{ sh.kind }}</em>
                    <div class="sb-picked-btns">
                      <button type="button" class="sb-mini-btn" :disabled="idx === 0" title="Đưa lên" @click="moveShowcasePicked(idx, -1)">
                        <i class="fas fa-chevron-up"></i>
                      </button>
                      <button type="button" class="sb-mini-btn" :disabled="idx === postSelectedShowcase.length - 1" title="Đưa xuống" @click="moveShowcasePicked(idx, 1)">
                        <i class="fas fa-chevron-down"></i>
                      </button>
                      <button type="button" class="sb-mini-btn is-danger" title="Gỡ" @click="removeShowcasePicked(sh.key)">
                        <i class="fas fa-times"></i>
                      </button>
                    </div>
                  </div>
                </div>
                <p v-else class="sb-muted">Chưa chọn mục nào (để trống sẽ tự lấy theo mặc định).</p>

                <input v-model="postShowcaseSearch" type="text" class="sb-search" placeholder="Tìm ngành hàng, bảng giá, bảo hành..." />
                <div v-if="showcaseCandidates.length" class="sb-cand-list">
                  <button
                    v-for="cand in showcaseCandidates"
                    :key="'shc-' + cand.key"
                    type="button"
                    class="sb-cand-btn"
                    @click="addShowcasePicked(cand.key)"
                  >
                    <i class="fas fa-plus sb-cand-plus"></i>
                    <div class="sb-opt-thumb">
                      <img v-if="cand.thumb" :src="cand.thumb" :alt="cand.label" loading="lazy" />
                      <i v-else class="far fa-image"></i>
                    </div>
                    <div class="sb-opt-meta">
                      <span class="sb-cand-title">{{ cand.label }}</span>
                      <small>{{ cand.sub }}</small>
                    </div>
                    <em class="sb-tag">{{ cand.kind }}</em>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- BLOCK 3: BLOG CATEGORIES (SILO) -->
          <div class="sb-row-card" :class="`is-${postOv.categories.mode}`">
            <div class="sb-row-head">
              <div class="sb-row-info">
                <strong>3. Chuyên mục Blog (SILO)</strong>
                <span>{{ categoriesRowSummary }}</span>
              </div>
              <div class="sb-seg" role="group" aria-label="Chế độ Chuyên mục Blog">
                <button type="button" :class="{ active: postOv.categories.mode === 'global' }" @click="setBlockMode('categories', 'global')">Theo chung</button>
                <button type="button" :class="{ active: postOv.categories.mode === 'custom' }" @click="setBlockMode('categories', 'custom')">Tùy chỉnh</button>
                <button type="button" :class="{ active: postOv.categories.mode === 'hidden', 'is-hide': postOv.categories.mode === 'hidden' }" @click="setBlockMode('categories', 'hidden')">Ẩn</button>
              </div>
            </div>

            <div v-if="postOv.categories.mode === 'custom'" class="sb-row-body">
              <div class="sb-field">
                <label>Tiêu đề hộp chuyên mục riêng (trống = lấy chung)</label>
                <input
                  type="text"
                  :value="postOv.categories.title"
                  :placeholder="globalConfig.categoriesTitle || 'Chuyên mục Blog'"
                  @input="updateCategoriesBlock({ title: ($event.target as HTMLInputElement).value })"
                />
              </div>

              <div class="sb-cat-editor">
                <div class="sb-cat-editor-head">
                  <span>
                    Chọn, đổi tên &amp; sắp xếp chuyên mục ({{ postVisibleCategoryCount }}/{{ postCategoryEditorRows.length }} đang hiện)
                  </span>
                  <button
                    v-if="hasPostCategoryCustomizations"
                    type="button"
                    class="sb-link-btn"
                    @click="resetPostCategoriesSelection"
                  >
                    Mặc định tất cả
                  </button>
                </div>
                <div v-if="postCategoryEditorRows.length" class="sb-cat-rows">
                  <div
                    v-for="(cat, idx) in postCategoryEditorRows"
                    :key="'pcat-row-' + cat.Slug"
                    class="sb-cat-row"
                    :class="{ 'is-off': !cat.visible }"
                  >
                    <button
                      type="button"
                      class="sb-mini-btn"
                      :class="{ 'is-eye-on': cat.visible }"
                      :title="cat.visible ? 'Ẩn chuyên mục này ở bài này' : 'Hiện chuyên mục này ở bài này'"
                      @click="togglePostCategory(cat.Slug)"
                    >
                      <i :class="cat.visible ? 'fas fa-eye' : 'fas fa-eye-slash'"></i>
                    </button>
                    <input
                      type="text"
                      class="sb-cat-input"
                      :value="cat.customLabel"
                      :placeholder="cat.originalName"
                      :disabled="!cat.visible"
                      @input="setPostCategoryLabel(cat.Slug, ($event.target as HTMLInputElement).value)"
                    />
                    <em v-if="post.Category_Slug === cat.Slug" class="sb-tag is-pin">Bài này</em>
                    <span class="sb-cat-pill">{{ cat.count }} bài</span>
                    <div class="sb-picked-btns">
                      <button type="button" class="sb-mini-btn" :disabled="!cat.visible || idx === 0" title="Đưa lên" @click="movePostCategory(cat.Slug, -1)">
                        <i class="fas fa-chevron-up"></i>
                      </button>
                      <button type="button" class="sb-mini-btn" :disabled="!cat.visible || idx >= postVisibleCategoryCount - 1" title="Đưa xuống" @click="movePostCategory(cat.Slug, 1)">
                        <i class="fas fa-chevron-down"></i>
                      </button>
                    </div>
                  </div>
                </div>
                <p v-else class="sb-muted" style="margin: 0">Chưa có chuyên mục Blog nào.</p>
                <p
                  v-if="postOv.categories.source === 'manual' && !postOv.categories.categorySlugs.length"
                  class="sb-muted"
                  style="margin: 6px 0 0"
                >
                  * Chưa bật chuyên mục nào — tạm hiển thị tự động tất cả chuyên mục có bài (hoặc bấm nút <strong>Ẩn</strong> ở trên để tắt hẳn khối).
                </p>
              </div>
            </div>
          </div>

          <!-- BLOCK 4: STICKY MINI TOC -->
          <div class="sb-row-card" :class="`is-${postOv.miniToc.mode}`">
            <div class="sb-row-head">
              <div class="sb-row-info">
                <strong>4. Mục lục mini bám cuộn (ScrollSpy)</strong>
                <span>{{ miniTocRowSummary }}</span>
              </div>
              <div class="sb-seg" role="group" aria-label="Chế độ Mục lục mini">
                <button type="button" :class="{ active: postOv.miniToc.mode === 'global' }" @click="setBlockMode('miniToc', 'global')">Theo chung</button>
                <button type="button" :class="{ active: postOv.miniToc.mode === 'custom' }" @click="setBlockMode('miniToc', 'custom')">Tùy chỉnh</button>
                <button type="button" :class="{ active: postOv.miniToc.mode === 'hidden', 'is-hide': postOv.miniToc.mode === 'hidden' }" @click="setBlockMode('miniToc', 'hidden')">Ẩn</button>
              </div>
            </div>

            <div v-if="postOv.miniToc.mode === 'custom'" class="sb-row-body">
              <div class="sb-field" style="margin-bottom: 0">
                <label>Tiêu đề mục lục mini riêng (trống = lấy chung)</label>
                <input
                  type="text"
                  :value="postOv.miniToc.title"
                  :placeholder="globalConfig.miniTocTitle || 'Trong bài viết này'"
                  @input="updateMiniTocBlock({ title: ($event.target as HTMLInputElement).value })"
                />
              </div>
              <p v-if="!post.TOC_Enabled" class="sb-muted" style="margin: 8px 0 0">
                * Lưu ý: Hộp Mục lục bài viết phía trên đang tắt nên Mục lục mini sẽ không hiện.
              </p>
            </div>
          </div>

          <!-- BLOCK 5: STICKY CONVERSION CTA CARD -->
          <div class="sb-row-card" :class="`is-${postOv.stickyCta.mode}`">
            <div class="sb-row-head">
              <div class="sb-row-info">
                <strong>5. Thẻ CTA chuyển đổi bám cuộn</strong>
                <span>{{ stickyCtaRowSummary }}</span>
              </div>
              <div class="sb-seg" role="group" aria-label="Chế độ Thẻ CTA bám cuộn">
                <button type="button" :class="{ active: postOv.stickyCta.mode === 'global' }" @click="setBlockMode('stickyCta', 'global')">Theo chung</button>
                <button type="button" :class="{ active: postOv.stickyCta.mode === 'custom' }" @click="setBlockMode('stickyCta', 'custom')">Tùy chỉnh</button>
                <button type="button" :class="{ active: postOv.stickyCta.mode === 'hidden', 'is-hide': postOv.stickyCta.mode === 'hidden' }" @click="setBlockMode('stickyCta', 'hidden')">Ẩn</button>
              </div>
            </div>

            <div v-if="postOv.stickyCta.mode === 'custom'" class="sb-row-body">
              <div class="sb-two-col">
                <div class="sb-field">
                  <label>Tiêu đề thẻ CTA riêng (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.stickyCta.title"
                    :placeholder="globalConfig.stickyCtaTitle"
                    @input="updateStickyCtaBlock({ title: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="sb-field">
                  <label>Mô tả ngắn / Ưu đãi riêng (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.stickyCta.desc"
                    :placeholder="globalConfig.stickyCtaDesc"
                    @input="updateStickyCtaBlock({ desc: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="sb-field">
                  <label>Chữ nút CTA chính (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.stickyCta.btnText"
                    :placeholder="globalConfig.stickyCtaBtnText"
                    @input="updateStickyCtaBlock({ btnText: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="sb-field">
                  <label>Link nút CTA chính (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.stickyCta.btnUrl"
                    :placeholder="globalConfig.stickyCtaBtnUrl || 'Mặc định: link dùng thử KiotViet'"
                    @input="updateStickyCtaBlock({ btnUrl: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="sb-field" style="margin-bottom: 0">
                  <label>Chữ nút phụ riêng (trống = lấy chung)</label>
                  <input
                    type="text"
                    :value="postOv.stickyCta.secondaryText"
                    :placeholder="globalConfig.stickyCtaSecondaryText || 'VD: Gọi tư vấn 24/24'"
                    @input="updateStickyCtaBlock({ secondaryText: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="sb-field" style="margin-bottom: 0">
                  <label>Link nút phụ riêng</label>
                  <input
                    type="text"
                    :value="postOv.stickyCta.secondaryUrl"
                    :placeholder="globalConfig.stickyCtaSecondaryUrl || '/lien-he'"
                    @input="updateStickyCtaBlock({ secondaryUrl: ($event.target as HTMLInputElement).value })"
                  />
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- LIVE VISUAL PREVIEW FOR THIS POST (CONTAINER-RESPONSIVE, ZERO OVERFLOW) -->
      <aside class="sb-preview" aria-label="Xem trước cột phải bài viết này">
        <div class="sb-pv-head">
          <span class="sb-pv-kicker"><i class="far fa-eye"></i> Xem trước Sidebar bài này</span>
          <span class="sb-live-dot" :class="{ 'is-off': !postPreviewHasAnyWidget }">
            {{ postPreviewHasAnyWidget ? 'Live' : 'Đang ẩn' }}
          </span>
        </div>

        <div v-if="!effectivePostSidebar.enabled" class="sb-pv-empty">
          Sidebar phải đang tắt cho bài này — nội dung bài sẽ căn giữa 1 cột rộng rãi.
        </div>

        <div v-else-if="!postPreviewHasAnyWidget" class="sb-pv-empty">
          Tất cả 4 khối đang ẩn hoặc chưa có dữ liệu — cột phải sẽ tự ẩn ngoài giao diện.
        </div>

        <div v-else class="sb-pv-cards-wrap">
          <div v-if="effectivePostSidebar.featured.visible" class="sb-pv-card">
            <div class="sb-pv-title">{{ effectivePostSidebar.featured.title }}</div>
            <ul class="sb-pv-list">
              <li
                v-for="(it, i) in effectivePostSidebar.featured.items"
                :key="'ppv-f-' + (it.ID || it.Slug)"
              >
                <div class="sb-pv-thumb">
                  <img v-if="it.Featured_Image" :src="it.Featured_Image" :alt="it.Title" loading="lazy" />
                  <span v-else>{{ String(i + 1).padStart(2, '0') }}</span>
                </div>
                <strong>{{ it.Title }}</strong>
              </li>
            </ul>
            <p v-if="effectivePostSidebar.featured.usedFallback" class="sb-pv-note">
              (Chưa chọn bài riêng — đang tự bù bài ghim)
            </p>
          </div>

          <div v-if="effectivePostSidebar.showcase.visible" class="sb-pv-card">
            <div class="sb-pv-title">{{ effectivePostSidebar.showcase.title }}</div>
            <ul v-if="postPreviewShowcaseItems.length" class="sb-pv-links">
              <li v-for="sh in postPreviewShowcaseItems" :key="'ppv-sh-' + sh.key">
                <div class="sb-pv-link-left">
                  <img v-if="sh.thumb" :src="sh.thumb" :alt="sh.label" class="sb-pv-mini-thumb" loading="lazy" />
                  <span>{{ sh.label }}</span>
                </div>
                <i class="fas fa-chevron-right"></i>
              </li>
            </ul>
            <div class="sb-pv-cta">{{ effectivePostSidebar.showcase.ctaText }} →</div>
            <div v-if="effectivePostSidebar.showcase.ctaSub" class="sb-pv-sub">
              {{ effectivePostSidebar.showcase.ctaSub }}
            </div>
          </div>

          <div
            v-if="effectivePostSidebar.categories.visible && postPreviewBlogCategories.length"
            class="sb-pv-card"
          >
            <div class="sb-pv-title">{{ effectivePostSidebar.categories.title }}</div>
            <ul class="sb-pv-cats">
              <li
                v-for="cat in postPreviewBlogCategories"
                :key="'ppv-c-' + cat.Slug"
                :class="{ active: post.Category_Slug === cat.Slug }"
              >
                <span>{{ cat.Name }}</span>
                <em>{{ cat.count }}</em>
              </li>
            </ul>
          </div>

          <div v-if="postPreviewShowMiniToc" class="sb-pv-card is-accent">
            <div class="sb-pv-mtoc-head">
              <span class="sb-pv-title is-inline">{{ effectivePostSidebar.miniToc.title }}</span>
              <span class="sb-pv-pct">25%</span>
            </div>
            <div class="sb-pv-bar"><i style="width: 25%"></i></div>
            <ol class="sb-pv-toc-list">
              <li
                v-for="(item, idx) in postPreviewTocItems.slice(0, 6)"
                :key="'ppv-t-' + item.id"
                :class="[`lvl-${item.level}`, { active: idx === 0 }]"
              >
                <span>{{ item.number }}.</span>
                <em>{{ item.text }}</em>
              </li>
            </ol>
            <p v-if="postPreviewTocItems.length > 6" class="sb-pv-note">
              + {{ postPreviewTocItems.length - 6 }} mục lục nữa (cuộn gọn trong hộp)
            </p>
          </div>

          <div v-if="effectivePostSidebar.stickyCta.visible" class="sb-pv-card is-sticky-cta">
            <div class="sb-pv-scta-title">{{ effectivePostSidebar.stickyCta.title }}</div>
            <p v-if="effectivePostSidebar.stickyCta.desc" class="sb-pv-scta-desc">
              {{ effectivePostSidebar.stickyCta.desc }}
            </p>
            <div class="sb-pv-cta">{{ effectivePostSidebar.stickyCta.btnText }} →</div>
            <div v-if="effectivePostSidebar.stickyCta.secondaryText" class="sb-pv-cta-sec">
              {{ effectivePostSidebar.stickyCta.secondaryText }}
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.sb-global-card,
.sb-post-card {
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  container-type: inline-size;
}

.sb-top-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.sb-post-head {
  padding-bottom: 12px;
  border-bottom: 1px solid #e2e8f0;
}

.sb-top-head h3 {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 800;
  color: #0f172a;
}

.sb-top-head h3 i {
  color: var(--kv-blue, #0050b3);
  margin-right: 6px;
}

.sb-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sb-sub {
  margin: 0;
  font-size: 0.82rem;
  color: #64748b;
}

.sb-toggle-pill,
.sb-inline-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #0f172a;
  cursor: pointer;
}

.sb-toggle-pill {
  padding: 5px 11px;
  border-radius: 999px;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
}

.sb-ov-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 999px;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #475569;
}

.sb-ov-pill.is-custom {
  background: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.sb-master-ctrl {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sb-master-select {
  padding: 6px 10px;
  border-radius: 9px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.82rem;
  font-weight: 600;
  color: #0f172a;
  max-width: 100%;
}

.sb-global-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 290px;
  gap: 18px;
  align-items: start;
}

.sb-post-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  align-items: start;
  min-width: 0;
}

.sb-blocks-stack {
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}

.sb-sec {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 13px 15px;
  min-width: 0;
}

.sb-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.sb-sec-head h4 {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 800;
  color: #0f172a;
}

.sb-sec-body {
  margin-top: 11px;
  padding-top: 11px;
  border-top: 1px dashed #cbd5e1;
}

.sb-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.sb-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
  min-width: 0;
}

.sb-field label {
  font-size: 0.78rem;
  font-weight: 700;
  color: #334155;
}

.sb-field input[type='text'],
.sb-field select,
.sb-search {
  width: 100%;
  box-sizing: border-box;
  padding: 0.52rem 0.72rem;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.84rem;
  font-family: inherit;
  color: #0f172a;
}

.sb-notice {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 12px 14px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  font-size: 0.84rem;
  color: #0f172a;
}

.sb-notice.is-warn {
  background: #fffbeb;
  border-color: #fcd34d;
  color: #92400e;
}

.sb-notice span {
  font-size: 0.78rem;
  color: #64748b;
}

.sb-row-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 11px 13px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  transition: border-color 0.15s ease, opacity 0.15s ease;
}

.sb-row-card.is-custom {
  border-color: var(--kv-blue, #0050b3);
  box-shadow: 0 1px 4px rgba(0, 80, 179, 0.08);
}

.sb-row-card.is-hidden {
  background: #f8fafc;
  opacity: 0.82;
}

.sb-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.sb-row-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.sb-row-info strong {
  font-size: 0.87rem;
  color: #0f172a;
}

.sb-row-info span {
  font-size: 0.76rem;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sb-seg {
  display: inline-flex;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
  background: #f8fafc;
  flex-shrink: 0;
}

.sb-seg button {
  border: none;
  background: transparent;
  padding: 5px 10px;
  font-size: 0.75rem;
  font-weight: 700;
  color: #475569;
  cursor: pointer;
}

.sb-seg button + button {
  border-left: 1px solid #e2e8f0;
}

.sb-seg button.active {
  background: var(--kv-blue, #0050b3);
  color: #fff;
}

.sb-seg button.active.is-hide {
  background: #dc2626;
  color: #fff;
}

.sb-row-body {
  margin-top: 11px;
  padding-top: 11px;
  border-top: 1px dashed #cbd5e1;
}

/* Picker with thumbnails */
.sb-picker {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 12px;
  margin-top: 6px;
}

.sb-picker-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 8px;
}

.sb-picked-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.sb-picked-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 6px 8px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #bfdbfe;
  font-size: 0.8rem;
}

.sb-picked-idx {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--kv-blue, #0050b3);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.sb-opt-thumb {
  width: 48px;
  height: 34px;
  border-radius: 6px;
  overflow: hidden;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  color: #94a3b8;
  font-size: 0.82rem;
}

.sb-opt-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.sb-opt-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.sb-opt-meta small {
  font-size: 0.7rem;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sb-picked-name,
.sb-cand-title {
  font-weight: 600;
  color: #0f172a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sb-picked-btns {
  display: inline-flex;
  gap: 3px;
  flex-shrink: 0;
}

.sb-mini-btn {
  width: 25px;
  height: 25px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  cursor: pointer;
}

.sb-mini-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.sb-mini-btn.is-danger:hover {
  border-color: #fecaca;
  color: #dc2626;
  background: #fef2f2;
}

.sb-mini-btn.is-eye-on {
  border-color: #93c5fd;
  color: var(--kv-blue, #0050b3);
}

.sb-search {
  margin-bottom: 8px;
}

.sb-cand-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 205px;
  overflow-y: auto;
  padding-right: 4px;
}

@supports not selector(::-webkit-scrollbar) {
  .sb-cand-list {
    scrollbar-width: thin;
    scrollbar-color: rgba(100, 116, 139, 0.35) transparent;
  }
}

.sb-cand-list::-webkit-scrollbar {
  width: 4px;
}

.sb-cand-list::-webkit-scrollbar-track {
  background: transparent;
}

.sb-cand-list::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.3);
  border-radius: 999px;
}

.sb-cand-list::-webkit-scrollbar-button {
  display: none;
}

.sb-cand-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  text-align: left;
  padding: 6px 8px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
}

.sb-cand-btn:hover {
  border-color: var(--kv-blue, #0050b3);
  background: #f8fbff;
}

.sb-cand-plus {
  color: var(--kv-blue, #0050b3);
  font-size: 0.78rem;
  flex-shrink: 0;
}

.sb-tag {
  font-style: normal;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: #e0f2fe;
  color: #0369a1;
  flex-shrink: 0;
}

.sb-tag.is-pin {
  background: #fef3c7;
  color: #b45309;
}

.sb-muted {
  margin: 0 0 8px;
  font-size: 0.78rem;
  color: #64748b;
}

/* Interactive Blog Categories checklist */
.sb-cat-editor {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 12px;
}

.sb-cat-editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #334155;
}

.sb-link-btn {
  border: none;
  background: transparent;
  color: var(--kv-blue, #0050b3);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
}

.sb-cat-rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sb-cat-row {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 7px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e2e8f0;
}

.sb-cat-row.is-off {
  opacity: 0.56;
  border-style: dashed;
  background: transparent;
}

.sb-cat-input {
  flex: 1;
  min-width: 0;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  font-size: 0.8rem;
  font-weight: 600;
  color: #0f172a;
}

.sb-cat-input:focus {
  outline: none;
  border-color: var(--kv-blue, #0050b3);
  background: #fff;
}

.sb-cat-input:disabled {
  background: transparent;
  border-color: transparent;
}

.sb-cat-pill {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
  flex-shrink: 0;
}

/* Live Preview (zero overflow, container-query responsive) */
.sb-preview {
  display: grid;
  gap: 10px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  overflow: hidden;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
}

.sb-preview.is-global-pv {
  position: sticky;
  top: 16px;
}

.sb-pv-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sb-pv-kicker {
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #475569;
}

.sb-live-dot {
  font-size: 0.68rem;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 999px;
  background: #dcfce7;
  color: #15803d;
}

.sb-live-dot.is-off {
  background: #fee2e2;
  color: #b91c1c;
}

.sb-pv-empty {
  padding: 14px 10px;
  border-radius: 8px;
  background: #fff;
  border: 1px dashed #cbd5e1;
  font-size: 0.78rem;
  color: #64748b;
  text-align: center;
}

.sb-pv-cards-wrap {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
  align-items: start;
  min-width: 0;
}

.sb-pv-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 11px 12px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  overflow: hidden;
}

.sb-pv-card.is-accent {
  border-left: 3px solid var(--kv-blue, #0050b3);
}

.sb-pv-card.is-sticky-cta {
  background: linear-gradient(155deg, #f0f7ff 0%, #ffffff 100%);
  border-color: #bfdbfe;
}

.sb-pv-scta-title {
  font-size: 0.8rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 4px;
}

.sb-pv-scta-desc {
  margin: 0 0 9px;
  font-size: 0.72rem;
  line-height: 1.4;
  color: #475569;
}

.sb-pv-cta-sec {
  margin-top: 6px;
  text-align: center;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid #93c5fd;
  background: #fff;
  color: var(--kv-blue, #0050b3);
  font-size: 0.72rem;
  font-weight: 700;
}

.sb-pv-title {
  font-size: 0.74rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #0f172a;
  padding-bottom: 6px;
  margin-bottom: 8px;
  border-bottom: 1px solid #f1f5f9;
}

.sb-pv-title.is-inline {
  padding-bottom: 0;
  margin-bottom: 0;
  border-bottom: none;
}

.sb-pv-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 7px;
}

.sb-pv-list li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  font-size: 0.76rem;
  line-height: 1.38;
  color: #0f172a;
}

.sb-pv-thumb {
  width: 44px;
  height: 32px;
  border-radius: 5px;
  overflow: hidden;
  background: #eff6ff;
  border: 1px solid #dbeafe;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.sb-pv-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.sb-pv-thumb span {
  font-size: 0.72rem;
  font-weight: 800;
  color: var(--kv-blue, #0050b3);
}

.sb-pv-list li strong {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.sb-pv-links {
  list-style: none;
  margin: 0 0 9px;
  padding: 0;
  display: grid;
  gap: 4px;
}

.sb-pv-links li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  padding: 4px 0;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.75rem;
  color: #334155;
}

.sb-pv-links li:last-child {
  border-bottom: none;
}

.sb-pv-links li i {
  font-size: 0.65rem;
  color: #94a3b8;
  flex-shrink: 0;
}

.sb-pv-link-left {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1;
}

.sb-pv-link-left span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sb-pv-mini-thumb {
  width: 28px;
  height: 22px;
  border-radius: 4px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid #e2e8f0;
}

.sb-pv-cta {
  text-align: center;
  padding: 8px 10px;
  border-radius: 999px;
  background: #00a65a;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 800;
}

.sb-pv-sub {
  margin-top: 5px;
  text-align: center;
  font-size: 0.7rem;
  color: #64748b;
}

.sb-pv-cats {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
}

.sb-pv-cats li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 7px;
  border-radius: 6px;
  font-size: 0.75rem;
  color: #334155;
}

.sb-pv-cats li.active {
  background: #eff6ff;
  color: var(--kv-blue, #0050b3);
  font-weight: 700;
}

.sb-pv-cats li em {
  font-style: normal;
  font-size: 0.68rem;
  padding: 1px 6px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
}

.sb-pv-mtoc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 6px;
}

.sb-pv-pct {
  font-size: 0.68rem;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 999px;
  background: #eff6ff;
  color: var(--kv-blue, #0050b3);
}

.sb-pv-bar {
  height: 3px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
  margin-bottom: 8px;
}

.sb-pv-bar i {
  display: block;
  height: 100%;
  background: var(--kv-blue, #0050b3);
}

.sb-pv-toc-sample {
  font-size: 0.74rem;
  color: #64748b;
}

.sb-pv-toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
}

.sb-pv-toc-list li {
  display: flex;
  gap: 5px;
  min-width: 0;
  font-size: 0.74rem;
  color: #475569;
  padding: 2px 6px;
  border-radius: 4px;
}

.sb-pv-toc-list li.lvl-3 {
  padding-left: 14px;
  font-size: 0.71rem;
}

.sb-pv-toc-list li.lvl-4 {
  padding-left: 22px;
  font-size: 0.7rem;
}

.sb-pv-toc-list li.active {
  background: #eff6ff;
  color: var(--kv-blue, #0050b3);
  font-weight: 700;
}

.sb-pv-toc-list li span {
  font-weight: 800;
  color: var(--kv-blue, #0050b3);
  flex-shrink: 0;
}

.sb-pv-toc-list li em {
  flex: 1;
  min-width: 0;
  font-style: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sb-pv-note {
  margin: 6px 0 0;
  font-size: 0.7rem;
  color: #64748b;
  font-style: italic;
}

.sb-footer {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #e2e8f0;
}

.sb-btn-primary,
.sb-btn-outline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 10px;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
}

.sb-btn-primary {
  border: none;
  background: var(--kv-blue, #0050b3);
  color: #fff;
}

.sb-btn-outline {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
}

.sb-btn-outline.sm {
  padding: 6px 10px;
  font-size: 0.78rem;
}

@container (min-width: 900px) {
  .sb-post-grid {
    grid-template-columns: minmax(0, 1fr) 275px;
  }

  .sb-post-grid .sb-preview {
    position: sticky;
    top: 16px;
  }

  .sb-post-grid .sb-pv-cards-wrap {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 980px) {
  .sb-global-grid {
    grid-template-columns: 1fr;
  }

  .sb-preview.is-global-pv {
    position: static;
  }
}

@media (max-width: 640px) {
  .sb-two-col {
    grid-template-columns: 1fr;
  }
}
</style>
