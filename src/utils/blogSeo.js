// Shared Blog SEO, Auto-TOC, HTML Sanitizer, 100-Point SEO/E-E-A-T Scorer & JSON-LD Builder
// Pure ESM — zero browser-only dependencies so both Vue app and Vercel API/SSR can use it!

import {
  DEFAULT_SITE_CONTACT,
  DEFAULT_BLOG_SIDEBAR_CONFIG,
  DEFAULT_SIDEBAR_SOLUTIONS,
  normalizeIdList,
  normalizeSlugLabelMap,
  normalizeSidebarFeaturedMode,
  normalizeSidebarBlockMode,
  normalizeBlogSidebarConfig,
  normalizePostSidebarOverride,
  compactPostSidebarOverride,
  resolveSiteOrigin,
} from './siteDefaults.js'

export {
  DEFAULT_BLOG_SIDEBAR_CONFIG,
  DEFAULT_SIDEBAR_SOLUTIONS,
  normalizeIdList,
  normalizeSlugLabelMap,
  normalizeSidebarFeaturedMode,
  normalizeSidebarBlockMode,
  normalizeBlogSidebarConfig,
  normalizePostSidebarOverride,
  compactPostSidebarOverride,
}

export const DEFAULT_TOC_TITLE = 'Mục lục bài viết'
export const DEFAULT_TOC_COUNT_LABEL = 'mục'

export function formatTocCountBadge(count, countLabel = DEFAULT_TOC_COUNT_LABEL, showCount = true) {
  if (showCount === false) return ''
  const num = Number(count || 0)
  if (!Number.isFinite(num) || num <= 0) return ''
  const label = String(countLabel ?? '').trim() || DEFAULT_TOC_COUNT_LABEL
  if (label.includes('{n}')) {
    return label.replace(/\{n\}/g, String(num))
  }
  return `${num} ${label}`
}

export function slugifyVi(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function normalizeCompareVi(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

export function escapeHtml(raw = '') {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function decodeBasicHtmlEntities(raw = '') {
  return String(raw || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code)
      return Number.isFinite(n) ? String.fromCharCode(n) : ''
    })
}

export function stripHtmlToText(html = '') {
  const withoutBlocks = String(html || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote|br|figure|figcaption)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
  return decodeBasicHtmlEntities(withoutBlocks).replace(/\s+/g, ' ').trim()
}

export function countWords(html = '') {
  const text = stripHtmlToText(html)
  if (!text) return 0
  return text.split(/\s+/).filter(Boolean).length
}

export function estimateReadingMinutes(html = '') {
  return Math.max(1, Math.ceil(countWords(html) / 220))
}

export function buildAutoExcerpt(html = '', maxLen = 175) {
  const text = stripHtmlToText(html)
  if (text.length <= maxLen) return text
  const cut = text.slice(0, maxLen).replace(/\s+\S*$/, '').trim()
  return cut ? `${cut}...` : text.slice(0, maxLen)
}

export function fitSeoTitle(raw = '', maxLen = 60) {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim()
  if (!clean || clean.length <= maxLen) return clean
  const pipeIdx = clean.lastIndexOf(' | ')
  if (pipeIdx > 10) {
    const suffix = clean.slice(pipeIdx)
    const room = maxLen - suffix.length
    if (room >= 18) {
      const head = clean.slice(0, pipeIdx)
      const cut = head.slice(0, room).replace(/[\s–—-]+$/, '').replace(/\s+\S*$/, '').trim()
      if (cut) return `${cut}${suffix}`
    }
  }
  const cut = clean.slice(0, maxLen - 1).replace(/\s+\S*$/, '').trim()
  return cut ? `${cut}…` : clean.slice(0, maxLen)
}

export function fitSeoDescription(raw = '', maxLen = 160) {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim()
  if (!clean || clean.length <= maxLen) return clean
  const cut = clean.slice(0, maxLen - 1).replace(/\s+\S*$/, '').replace(/[,;:\-–—]+$/, '').trim()
  return cut ? `${cut}…` : clean.slice(0, maxLen)
}

export function sanitizeBlogHtml(html = '') {
  let clean = String(html || '')
  clean = clean.replace(
    /<(script|style|iframe|object|embed|form|textarea|select|button)\b[^>]*>[\s\S]*?<\/\1>/gi,
    '',
  )
  clean = clean.replace(
    /<(script|style|iframe|object|embed|input|meta|link|base)\b[^>]*\/?>/gi,
    '',
  )
  clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  clean = clean.replace(
    /\b(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi,
    '$1="#"',
  )
  clean = clean.replace(/\b(href|src)\s*=\s*(?:javascript|vbscript):[^\s>]+/gi, '$1="#"')
  return clean.trim()
}

export function extractTocAndInjectHeadingIds(html = '', options = {}) {
  const rawMax = Number(options.maxLevel)
  const maxLevel = rawMax === 2 || rawMax === 3 || rawMax === 4 ? rawMax : 3
  const customLabels = normalizeSlugLabelMap(options.customLabels)
  const hiddenSet = new Set(normalizeIdList(options.hiddenIds))
  const usedIds = new Map()
  const tocItems = []
  const allTocItems = []

  let c2 = 0
  let c3 = 0
  let c4 = 0
  let fallbackIndex = 0

  const htmlWithIds = String(html || '').replace(
    /<h([2-4])(\b[^>]*)>([\s\S]*?)<\/h\1>/gi,
    (fullMatch, levelStr, rawAttrs, innerHtml) => {
      const level = Number(levelStr)
      const plainText = stripHtmlToText(innerHtml)
      if (!plainText) return fullMatch

      fallbackIndex += 1
      const baseSlug = slugifyVi(plainText) || `muc-${fallbackIndex}`
      const seenCount = (usedIds.get(baseSlug) || 0) + 1
      usedIds.set(baseSlug, seenCount)
      const id = seenCount === 1 ? baseSlug : `${baseSlug}-${seenCount}`

      if (level <= maxLevel) {
        const hidden = hiddenSet.has(id)
        const customText = customLabels[id] || ''
        const displayText = customText || plainText
        let number = ''
        if (!hidden) {
          if (level === 2) {
            c2 += 1
            c3 = 0
            c4 = 0
            number = `${c2}`
          } else if (level === 3) {
            c3 += 1
            c4 = 0
            number = `${Math.max(1, c2)}.${c3}`
          } else {
            c4 += 1
            number = `${Math.max(1, c2)}.${Math.max(1, c3)}.${c4}`
          }
        }
        const entry = {
          id,
          level,
          text: displayText,
          originalText: plainText,
          customText,
          number,
          hidden,
        }
        allTocItems.push(entry)
        if (!hidden) tocItems.push(entry)
      }

      const cleanAttrs = String(rawAttrs || '').replace(
        /\s+id\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
        '',
      )
      return `<h${level}${cleanAttrs} id="${id}">${innerHtml}</h${level}>`
    },
  )

  return { htmlWithIds, tocItems, allTocItems }
}

export function renderBlogArticleHtml(rawHtml = '', options = {}) {
  const safeHtml = sanitizeBlogHtml(rawHtml)
  const { htmlWithIds, tocItems, allTocItems } = extractTocAndInjectHeadingIds(safeHtml, options)

  const html = htmlWithIds
    .replace(/<img\b([^>]*?)>/gi, (fullTag, rawAttrs) => {
      const capMatch = rawAttrs.match(/\bdata-caption\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
      const caption = decodeBasicHtmlEntities((capMatch?.[1] ?? capMatch?.[2] ?? '').trim())
      let nextAttrs = rawAttrs
      if (!/\bloading\s*=/i.test(nextAttrs)) nextAttrs = ` loading="lazy"${nextAttrs}`
      if (!/\bdecoding\s*=/i.test(nextAttrs)) nextAttrs = ` decoding="async"${nextAttrs}`
      const imgTag = `<img${nextAttrs}>`
      if (!caption) return imgTag
      return `<figure class="blog-figure">${imgTag}<figcaption class="blog-figcaption">${escapeHtml(caption)}</figcaption></figure>`
    })
    .replace(/<table\b([\s\S]*?)<\/table>/gi, (tableHtml) => {
      return `<div class="blog-table-scroll">${tableHtml}</div>`
    })

  return { html, tocItems, allTocItems }
}

export function parseTags(raw) {
  const list = Array.isArray(raw)
    ? raw
    : String(raw || '')
        .split(',')
        .map((x) => x.trim())
  const seen = new Set()
  const result = []
  for (const item of list) {
    const clean = String(item || '').trim()
    if (!clean) continue
    const key = clean.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(clean)
  }
  return result
}

export function normalizeBlogStatus(val) {
  const s = String(val || '').trim().toLowerCase()
  if (s === 'published' || s === 'draft' || s === 'hidden') return s
  return 'draft'
}

export function normalizeRobots(val) {
  const s = String(val || '').trim().toLowerCase()
  if (s.includes('noindex')) return 'noindex, nofollow'
  return 'index, follow'
}

export function toRobotsMetaContent(val) {
  if (normalizeRobots(val).includes('noindex')) return 'noindex, nofollow'
  return 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
}

export function normalizeTocMaxLevel(val) {
  const num = Number(val)
  return num === 2 || num === 3 || num === 4 ? num : 3
}

function toBool(val, fallback = true) {
  if (val === undefined || val === null || val === '') return fallback
  if (typeof val === 'boolean') return val
  const s = String(val).trim().toLowerCase()
  if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false
  if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true
  return fallback
}

export function normalizeFaqItems(raw) {
  let list = raw
  if (typeof raw === 'string' && raw.trim()) {
    try {
      list = JSON.parse(raw)
    } catch {
      list = []
    }
  }
  if (!Array.isArray(list)) return []
  return list
    .map((item) => ({
      q: String(item?.q || item?.question || '').trim(),
      a: String(item?.a || item?.answer || '').trim(),
    }))
    .filter((item) => item.q && item.a)
}

export function normalizeReferences(raw) {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === 'string') {
          const clean = item.trim()
          if (!clean) return null
          return /^https?:\/\//i.test(clean)
            ? { label: clean.replace(/^https?:\/\//i, '').replace(/\/$/, ''), url: clean }
            : { label: clean, url: '' }
        }
        const label = String(item?.label || item?.title || '').trim()
        const url = String(item?.url || item?.href || '').trim()
        if (!label && !url) return null
        return {
          label: label || url.replace(/^https?:\/\//i, '').replace(/\/$/, ''),
          url: /^https?:\/\//i.test(url) ? url : '',
        }
      })
      .filter(Boolean)
  }
  const text = String(raw || '').trim()
  if (!text) return []
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((x) => x.trim())
      if (parts.length >= 2 && /^https?:\/\//i.test(parts[1])) {
        return { label: parts[0] || parts[1], url: parts[1] }
      }
      if (/^https?:\/\//i.test(line)) {
        return { label: line.replace(/^https?:\/\//i, '').replace(/\/$/, ''), url: line }
      }
      return { label: line, url: '' }
    })
}

export function serializeReferencesText(refs) {
  return normalizeReferences(refs)
    .map((r) => (r.url ? `${r.label} | ${r.url}` : r.label))
    .join('\n')
}

export function normalizeBlogCategory(raw = {}) {
  const name = String(raw?.Name || '').trim()
  const slug = slugifyVi(raw?.Slug || name)
  return {
    _key: String(raw?._key || '').trim(),
    ID: String(raw?.ID || '').trim(),
    Name: name,
    Slug: slug,
    Description: String(raw?.Description || '').trim(),
    Order: Number.isFinite(Number(raw?.Order)) ? Number(raw.Order) : 0,
    Updated_at: Number(raw?.Updated_at || 0) || 0,
  }
}

export function normalizeBlogPost(raw = {}, siteContact = DEFAULT_SITE_CONTACT) {
  const title = String(raw?.Title || '').trim()
  const slug = slugifyVi(raw?.Slug || title)
  const contentHtml = String(raw?.Content_HTML || '')
  const tagsList = parseTags(raw?.Tags)
  const faqItems = normalizeFaqItems(raw?.FAQ_Items)
  const referencesList = normalizeReferences(raw?.References)
  const createdAt = Number(raw?.Created_at || 0) || 0
  const updatedAt = Number(raw?.Updated_at || createdAt || 0) || 0
  const publishedAt = Number(raw?.Published_at || createdAt || 0) || 0

  return {
    _key: String(raw?._key || '').trim(),
    ID: String(raw?.ID || '').trim(),
    Title: title,
    Slug: slug,
    Category_ID: String(raw?.Category_ID || '').trim(),
    Category_Name: String(raw?.Category_Name || '').trim(),
    Category_Slug: slugifyVi(raw?.Category_Slug || raw?.Category_Name || ''),
    Tags: tagsList.join(', '),
    tagsList,
    Excerpt: String(raw?.Excerpt || '').trim(),
    Content_HTML: contentHtml,
    Featured_Image: String(raw?.Featured_Image || '').trim(),
    Featured_Alt: String(raw?.Featured_Alt || '').trim(),
    Status: normalizeBlogStatus(raw?.Status),
    Author: String(raw?.Author || siteContact?.defaultAuthor || DEFAULT_SITE_CONTACT.defaultAuthor).trim(),
    Author_Role: String(
      raw?.Author_Role || siteContact?.defaultAuthorRole || DEFAULT_SITE_CONTACT.defaultAuthorRole,
    ).trim(),
    Author_Bio: String(
      raw?.Author_Bio || siteContact?.defaultAuthorBio || DEFAULT_SITE_CONTACT.defaultAuthorBio,
    ).trim(),
    Author_Avatar: String(raw?.Author_Avatar || '').trim(),
    FAQ_Items: faqItems,
    References: serializeReferencesText(referencesList),
    referencesList,
    Focus_Keyword: String(raw?.Focus_Keyword || '').trim(),
    SEO_Title: String(raw?.SEO_Title || '').trim(),
    SEO_Description: String(raw?.SEO_Description || '').trim(),
    Canonical_URL: String(raw?.Canonical_URL || '').trim(),
    Robots: normalizeRobots(raw?.Robots),
    TOC_Enabled: toBool(raw?.TOC_Enabled, true),
    TOC_Max_Level: normalizeTocMaxLevel(raw?.TOC_Max_Level),
    TOC_Default_Open: toBool(raw?.TOC_Default_Open, true),
    TOC_Title: String(raw?.TOC_Title || DEFAULT_TOC_TITLE).trim() || DEFAULT_TOC_TITLE,
    TOC_Count_Label: String(raw?.TOC_Count_Label || '').trim() || DEFAULT_TOC_COUNT_LABEL,
    TOC_Show_Count: toBool(raw?.TOC_Show_Count, true),
    TOC_Custom_Labels: normalizeSlugLabelMap(raw?.TOC_Custom_Labels),
    TOC_Hidden_Ids: normalizeIdList(raw?.TOC_Hidden_Ids),
    Sidebar_Featured_Mode: normalizeSidebarFeaturedMode(raw?.Sidebar_Featured_Mode),
    Sidebar_Featured_Title: String(raw?.Sidebar_Featured_Title || '').trim(),
    Sidebar_Featured_Ids: normalizeIdList(raw?.Sidebar_Featured_Ids),
    Sidebar_Override: normalizePostSidebarOverride(raw),
    Pinned: toBool(raw?.Pinned, false),
    Sort_order: Number.isFinite(Number(raw?.Sort_order)) ? Number(raw.Sort_order) : 0,
    SEO_Score: Number.isFinite(Number(raw?.SEO_Score)) ? Number(raw.SEO_Score) : 0,
    Created_at: createdAt,
    Updated_at: updatedAt,
    Published_at: publishedAt,
  }
}

export function isPostPubliclyVisible(post) {
  return Boolean(post && post.Status === 'published' && post.Slug && post.Title)
}

export function compareBlogPosts(a, b) {
  if (Boolean(a?.Pinned) !== Boolean(b?.Pinned)) return a?.Pinned ? -1 : 1
  const sa = Number(a?.Sort_order || 0)
  const sb = Number(b?.Sort_order || 0)
  if (sa > 0 && sb > 0 && sa !== sb) return sa - sb
  if (sa > 0 && sb <= 0) return -1
  if (sb > 0 && sa <= 0) return 1
  const ta = Number(a?.Published_at || a?.Created_at || 0)
  const tb = Number(b?.Published_at || b?.Created_at || 0)
  return tb - ta
}

export function resolveSidebarFeaturedPosts(currentPost, allPosts = [], sidebarConfig = null) {
  const cfg = normalizeBlogSidebarConfig(sidebarConfig)
  const ov = normalizePostSidebarOverride(currentPost || {})
  const sidebarEnabled = ov.layout === 'hide' ? false : ov.layout === 'show' ? true : cfg.enabled
  const featOv = ov.featured

  if (!sidebarEnabled || featOv.mode === 'hidden' || (featOv.mode === 'global' && !cfg.showFeatured)) {
    return {
      visible: false,
      title: '',
      mode: featOv.mode,
      items: [],
      usedFallback: false,
    }
  }

  const effectiveSource = featOv.mode === 'custom' ? featOv.source : cfg.featuredMode
  const title =
    (featOv.mode === 'custom' && featOv.title) ||
    cfg.featuredTitle ||
    DEFAULT_BLOG_SIDEBAR_CONFIG.featuredTitle
  const maxCount =
    featOv.mode === 'custom' && featOv.maxCount > 0 ? featOv.maxCount : cfg.featuredMaxCount

  const currentId = String(currentPost?.ID || '').trim()
  const currentSlug = String(currentPost?.Slug || '').trim()
  const candidates = (Array.isArray(allPosts) ? allPosts : []).filter((p) => {
    if (!isPostPubliclyVisible(p)) return false
    if (String(p.Robots || '').toLowerCase().includes('noindex')) return false
    if (currentId && String(p.ID || '').trim() === currentId) return false
    if (currentSlug && String(p.Slug || '').trim() === currentSlug) return false
    return true
  })

  const buildAutoList = () => [...candidates].sort(compareBlogPosts).slice(0, maxCount)

  if (effectiveSource === 'manual') {
    const pickedIds = featOv.mode === 'custom' ? featOv.postIds : cfg.featuredPostIds
    const byId = new Map()
    const bySlug = new Map()
    for (const p of candidates) {
      if (p.ID) byId.set(String(p.ID).trim(), p)
      if (p.Slug) bySlug.set(String(p.Slug).trim(), p)
    }
    const seen = new Set()
    const manualItems = []
    for (const key of pickedIds) {
      const found = byId.get(key) || bySlug.get(key)
      if (!found) continue
      const uniq = found.ID || found.Slug
      if (seen.has(uniq)) continue
      seen.add(uniq)
      manualItems.push(found)
    }
    if (manualItems.length > 0) {
      return { visible: true, title, mode: 'manual', items: manualItems, usedFallback: false }
    }
    const fallback = buildAutoList()
    return {
      visible: fallback.length > 0,
      title,
      mode: 'manual',
      items: fallback,
      usedFallback: true,
    }
  }

  const autoItems = buildAutoList()
  return {
    visible: autoItems.length > 0,
    title,
    mode: 'auto',
    items: autoItems,
    usedFallback: false,
  }
}

export function resolveEffectiveBlogSidebar(currentPost, allPosts = [], sidebarConfig = null) {
  const cfg = normalizeBlogSidebarConfig(sidebarConfig)
  const ov = normalizePostSidebarOverride(currentPost || {})
  const enabled = ov.layout === 'hide' ? false : ov.layout === 'show' ? true : cfg.enabled
  const featured = resolveSidebarFeaturedPosts(currentPost, allPosts, cfg)

  const showOv = ov.showcase
  const showcaseVisible =
    enabled && (showOv.mode === 'hidden' ? false : showOv.mode === 'custom' ? true : cfg.showShowcase)
  const showcase = {
    visible: showcaseVisible,
    title: (showOv.mode === 'custom' && showOv.title) || cfg.showcaseTitle,
    source: showOv.mode === 'custom' ? showOv.source : 'auto',
    maxCount: showOv.mode === 'custom' && showOv.maxCount > 0 ? showOv.maxCount : cfg.showcaseMaxCount,
    itemKeys: showOv.mode === 'custom' ? showOv.itemKeys : [],
    ctaText: (showOv.mode === 'custom' && showOv.ctaText) || cfg.showcaseCtaText,
    ctaSub: (showOv.mode === 'custom' && showOv.ctaSub) || cfg.showcaseCtaSub,
    mode: showOv.mode,
  }

  const catOv = ov.categories
  const categories = {
    visible:
      enabled && (catOv.mode === 'hidden' ? false : catOv.mode === 'custom' ? true : cfg.showCategories),
    title: (catOv.mode === 'custom' && catOv.title) || cfg.categoriesTitle,
    source: catOv.mode === 'custom' ? catOv.source : cfg.categoriesMode,
    categorySlugs: catOv.mode === 'custom' ? catOv.categorySlugs : cfg.categorySlugs,
    customLabels: catOv.mode === 'custom' ? catOv.customLabels : cfg.categoryLabels,
    mode: catOv.mode,
  }

  const tocOv = ov.miniToc
  const miniToc = {
    visible:
      enabled && (tocOv.mode === 'hidden' ? false : tocOv.mode === 'custom' ? true : cfg.showMiniToc),
    title: (tocOv.mode === 'custom' && tocOv.title) || cfg.miniTocTitle,
    mode: tocOv.mode,
  }

  const ctaOv = ov.stickyCta
  const stickyCta = {
    visible:
      enabled && (ctaOv.mode === 'hidden' ? false : ctaOv.mode === 'custom' ? true : cfg.showStickyCta),
    title: (ctaOv.mode === 'custom' && ctaOv.title) || cfg.stickyCtaTitle,
    desc: (ctaOv.mode === 'custom' && ctaOv.desc) || cfg.stickyCtaDesc,
    btnText: (ctaOv.mode === 'custom' && ctaOv.btnText) || cfg.stickyCtaBtnText,
    btnUrl: (ctaOv.mode === 'custom' && ctaOv.btnUrl) || cfg.stickyCtaBtnUrl,
    secondaryText: (ctaOv.mode === 'custom' && ctaOv.secondaryText) || cfg.stickyCtaSecondaryText,
    secondaryUrl: (ctaOv.mode === 'custom' && ctaOv.secondaryUrl) || cfg.stickyCtaSecondaryUrl,
    mode: ctaOv.mode,
  }

  const overriddenCount =
    (ov.layout !== 'global' ? 1 : 0) +
    (ov.featured.mode !== 'global' ? 1 : 0) +
    (ov.showcase.mode !== 'global' ? 1 : 0) +
    (ov.categories.mode !== 'global' ? 1 : 0) +
    (ov.miniToc.mode !== 'global' ? 1 : 0) +
    (ov.stickyCta.mode !== 'global' ? 1 : 0)

  return {
    enabled,
    layout: ov.layout,
    featured,
    showcase,
    categories,
    miniToc,
    stickyCta,
    overriddenCount,
  }
}

export function resolveSidebarBlogCategories(categoriesCfg, allCategories = [], allPosts = []) {
  if (!categoriesCfg?.visible) return []
  const pubPosts = (Array.isArray(allPosts) ? allPosts : []).filter((p) => isPostPubliclyVisible(p))
  const countBySlug = new Map()
  const nameBySlug = new Map()
  for (const p of pubPosts) {
    const slug = String(p.Category_Slug || '').trim()
    if (!slug) continue
    countBySlug.set(slug, (countBySlug.get(slug) || 0) + 1)
    if (p.Category_Name && !nameBySlug.has(slug)) {
      nameBySlug.set(slug, String(p.Category_Name).trim())
    }
  }

  const labelMap = normalizeSlugLabelMap(categoriesCfg.customLabels)
  const validCats = (Array.isArray(allCategories) ? allCategories : []).filter((c) =>
    String(c?.Slug || '').trim(),
  )
  const bySlug = new Map()
  for (const c of validCats) {
    const slug = String(c.Slug).trim()
    if (!bySlug.has(slug)) {
      bySlug.set(slug, { Slug: slug, Name: String(c.Name || slug).trim() })
    }
  }
  for (const slug of countBySlug.keys()) {
    if (!bySlug.has(slug)) {
      bySlug.set(slug, { Slug: slug, Name: nameBySlug.get(slug) || slug })
    }
  }

  const mapEntry = (cat) => ({
    Slug: cat.Slug,
    Name: labelMap[cat.Slug] || cat.Name,
    originalName: cat.Name,
    count: countBySlug.get(cat.Slug) || 0,
  })

  if (categoriesCfg.source === 'manual') {
    const slugs = normalizeIdList(categoriesCfg.categorySlugs)
    const picked = slugs.map((s) => bySlug.get(s)).filter(Boolean).map(mapEntry)
    if (picked.length > 0) return picked
  }

  const seen = new Set()
  const result = []
  for (const cat of validCats) {
    const slug = String(cat.Slug).trim()
    if (seen.has(slug)) continue
    const count = countBySlug.get(slug) || 0
    if (count <= 0) continue
    seen.add(slug)
    result.push(mapEntry({ Slug: slug, Name: String(cat.Name || slug).trim() }))
  }
  for (const [slug, count] of countBySlug.entries()) {
    if (seen.has(slug) || count <= 0) continue
    result.push(mapEntry({ Slug: slug, Name: nameBySlug.get(slug) || slug }))
  }
  return result
}

export function resolveSidebarSolutions(showcaseCfg, pool = DEFAULT_SIDEBAR_SOLUTIONS) {
  if (!showcaseCfg?.visible) return []
  const items = Array.isArray(pool) ? pool : DEFAULT_SIDEBAR_SOLUTIONS
  if (showcaseCfg.source === 'manual' && Array.isArray(showcaseCfg.itemKeys) && showcaseCfg.itemKeys.length > 0) {
    const byKey = new Map(items.map((x) => [x.key, x]))
    const picked = showcaseCfg.itemKeys.map((k) => byKey.get(k)).filter(Boolean)
    if (picked.length > 0) return picked
  }
  return items.slice(0, Number(showcaseCfg.maxCount) || DEFAULT_BLOG_SIDEBAR_CONFIG.showcaseMaxCount)
}

export function analyzePostSeo(rawPost = {}, siteOrigin = '') {
  const post = normalizeBlogPost(rawPost)
  const focusKw = post.Focus_Keyword
  const focusKwNorm = normalizeCompareVi(focusKw)
  const focusKwSlug = slugifyVi(focusKw)

  const effectiveTitle = post.SEO_Title || post.Title
  const titleNorm = normalizeCompareVi(effectiveTitle)
  const explicitDescNorm = normalizeCompareVi(post.SEO_Description)
  const slugVal = post.Slug

  const contentHtml = post.Content_HTML || ''
  const plainText = stripHtmlToText(contentHtml)
  const plainNorm = normalizeCompareVi(plainText)
  const words = plainText ? plainText.split(/\s+/).filter(Boolean) : []
  const wordCount = words.length
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 220))

  const h1Count = (contentHtml.match(/<h1\b[^>]*>/gi) || []).length
  const h2Matches = contentHtml.match(/<h2\b[^>]*>[\s\S]*?<\/h2>/gi) || []
  const h3Matches = contentHtml.match(/<h3\b[^>]*>[\s\S]*?<\/h3>/gi) || []
  const h4Matches = contentHtml.match(/<h4\b[^>]*>[\s\S]*?<\/h4>/gi) || []
  const h2Count = h2Matches.length
  const h3Count = h3Matches.length
  const headingCount = h2Count + h3Count + h4Matches.length
  const kwInH2 = Boolean(
    focusKwNorm && h2Matches.some((h) => normalizeCompareVi(stripHtmlToText(h)).includes(focusKwNorm)),
  )

  const pMatches = contentHtml.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || []
  const longParagraphCount = pMatches.filter((p) => countWords(p) > 110).length

  const imgTags = contentHtml.match(/<img\b[^>]*>/gi) || []
  const imageCount = imgTags.length
  const missingAltImgs = imgTags.filter((tag) => {
    const m = tag.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    return !String(m?.[1] ?? m?.[2] ?? '').trim()
  }).length

  const siteHost =
    String(siteOrigin || post.Canonical_URL || '')
      .match(/^https?:\/\/([^/]+)/i)?.[1]
      ?.toLowerCase() || ''

  const hrefMatches = [...contentHtml.matchAll(/\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)]
  let internalLinkCount = 0
  let outboundLinkCount = 0
  for (const m of hrefMatches) {
    const href = String(m[1] || m[2] || '').trim().toLowerCase()
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue
    if (href.startsWith('/') || (siteHost && href.includes(siteHost))) {
      internalLinkCount += 1
    } else if (/^https?:\/\//i.test(href)) {
      outboundLinkCount += 1
    }
  }

  let keywordOccurrences = 0
  let keywordDensity = 0
  let kwInIntro = false
  if (focusKwNorm && wordCount > 0) {
    const introText = normalizeCompareVi(words.slice(0, 100).join(' '))
    kwInIntro = introText.includes(focusKwNorm)
    const escaped = focusKwNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(escaped, 'g')
    const kwWordCount = focusKwNorm.split(/\s+/).filter(Boolean).length || 1
    keywordOccurrences = (plainNorm.match(re) || []).length
    keywordDensity = Number((((keywordOccurrences * kwWordCount) / wordCount) * 100).toFixed(2))
  }

  const hasYearInSlug = /(?:^|-)20[2-3]\d(?:$|-)/.test(slugVal)
  const checks = []
  let score = 0

  // 1. Focus keyword in SEO Title (10 pts)
  if (!focusKwNorm) {
    checks.push({ id: 'kw_title', status: 'bad', label: 'Từ khóa chính (Focus Keyword)', detail: 'Chưa nhập Focus Keyword để chấm điểm chuẩn SEO.' })
  } else if (titleNorm.includes(focusKwNorm)) {
    score += 10
    checks.push({ id: 'kw_title', status: 'good', label: 'Từ khóa trong Tiêu đề SEO', detail: `Tiêu đề đã chứa "${focusKw}".` })
  } else {
    checks.push({ id: 'kw_title', status: 'bad', label: 'Từ khóa trong Tiêu đề SEO', detail: `Nên thêm "${focusKw}" vào Tiêu đề SEO.` })
  }

  // 2. Focus keyword in Meta Description (8 pts)
  if (!focusKwNorm) {
    checks.push({ id: 'kw_desc', status: 'warn', label: 'Từ khóa trong Meta Description', detail: 'Nhập Focus Keyword để kiểm tra mô tả SEO.' })
  } else if (!explicitDescNorm) {
    checks.push({ id: 'kw_desc', status: 'bad', label: 'Từ khóa trong Meta Description', detail: 'Chưa viết Meta Description riêng cho bài viết.' })
  } else if (explicitDescNorm.includes(focusKwNorm)) {
    score += 8
    checks.push({ id: 'kw_desc', status: 'good', label: 'Từ khóa trong Meta Description', detail: 'Meta Description đã chứa từ khóa chính tự nhiên.' })
  } else {
    checks.push({ id: 'kw_desc', status: 'bad', label: 'Từ khóa trong Meta Description', detail: `Nên lồng "${focusKw}" vào Meta Description.` })
  }

  // 3. Focus keyword in Slug + Evergreen URL (8 pts)
  if (!slugVal) {
    checks.push({ id: 'kw_slug', status: 'bad', label: 'Đường dẫn URL (Slug)', detail: 'Chưa có đường dẫn bài viết (/blog/...).' })
  } else if (hasYearInSlug) {
    score += 3
    checks.push({ id: 'kw_slug', status: 'warn', label: 'URL gắn năm dễ lỗi thời', detail: `Nên bỏ năm khỏi /blog/${slugVal} để giữ URL Evergreen.` })
  } else if (focusKwSlug && slugVal.includes(focusKwSlug)) {
    score += 8
    checks.push({ id: 'kw_slug', status: 'good', label: 'Từ khóa trong URL Slug (Evergreen)', detail: `/blog/${slugVal} chứa từ khóa chính và không gắn năm.` })
  } else {
    score += 3
    checks.push({ id: 'kw_slug', status: 'warn', label: 'Từ khóa trong URL Slug', detail: `Slug /blog/${slugVal} nên chứa "${focusKwSlug}".` })
  }

  // 4. Focus keyword in first 100 words (9 pts)
  if (!focusKwNorm) {
    checks.push({ id: 'kw_intro', status: 'warn', label: 'Từ khóa trong 100 từ đầu', detail: 'Nhập Focus Keyword để kiểm tra mở bài.' })
  } else if (kwInIntro) {
    score += 9
    checks.push({ id: 'kw_intro', status: 'good', label: 'Từ khóa trong 100 từ đầu tiên', detail: 'Từ khóa xuất hiện sớm ngay Sapo mở bài.' })
  } else {
    checks.push({ id: 'kw_intro', status: 'bad', label: 'Từ khóa trong 100 từ đầu tiên', detail: `Chưa thấy "${focusKw}" trong 100 từ đầu.` })
  }

  // 5. Focus keyword in H2 (8 pts)
  if (!focusKwNorm) {
    checks.push({ id: 'kw_h2', status: 'warn', label: 'Từ khóa trong thẻ H2', detail: 'Nhập Focus Keyword để kiểm tra thẻ H2.' })
  } else if (kwInH2) {
    score += 8
    checks.push({ id: 'kw_h2', status: 'good', label: 'Từ khóa trong thẻ H2', detail: `Ít nhất 1 thẻ H2 đã chứa "${focusKw}".` })
  } else {
    checks.push({ id: 'kw_h2', status: 'warn', label: 'Từ khóa trong thẻ H2', detail: `Nên lồng "${focusKw}" vào ít nhất 1 thẻ H2.` })
  }

  // 6. SEO Title length 30-60 chars (8 pts)
  const titleLen = effectiveTitle.length
  if (titleLen >= 30 && titleLen <= 60) {
    score += 8
    checks.push({ id: 'title_len', status: 'good', label: `Độ dài Tiêu đề SEO (${titleLen}/60 ký tự)`, detail: 'Chuẩn đẹp trên Google SERP.' })
  } else if (titleLen >= 15 && titleLen <= 72) {
    score += 5
    checks.push({ id: 'title_len', status: 'warn', label: `Độ dài Tiêu đề SEO (${titleLen}/60 ký tự)`, detail: 'Khuyến nghị 30–60 ký tự để không bị cắt chữ.' })
  } else {
    checks.push({ id: 'title_len', status: 'bad', label: `Độ dài Tiêu đề SEO (${titleLen}/60 ký tự)`, detail: 'Quá ngắn hoặc quá dài (chuẩn 30–60 ký tự).' })
  }

  // 7. Meta Description length 110-160 chars (8 pts)
  const descLen = post.SEO_Description.length
  if (descLen >= 110 && descLen <= 160) {
    score += 8
    checks.push({ id: 'desc_len', status: 'good', label: `Độ dài Meta Description (${descLen}/160 ký tự)`, detail: 'Hiển thị trọn vẹn 2–3 dòng trên Google.' })
  } else if (descLen >= 60 && descLen <= 180) {
    score += 5
    checks.push({ id: 'desc_len', status: 'warn', label: `Độ dài Meta Description (${descLen}/160 ký tự)`, detail: 'Khuyến nghị 110–160 ký tự.' })
  } else {
    checks.push({ id: 'desc_len', status: 'bad', label: `Độ dài Meta Description (${descLen}/160 ký tự)`, detail: 'Chưa viết hoặc sai độ dài (chuẩn 110–160 ký tự).' })
  }

  // 8. Word count >= 800 (12 pts)
  if (wordCount >= 800) {
    score += 12
    checks.push({ id: 'content_len', status: 'good', label: `Độ dài bài viết (${wordCount} từ)`, detail: `Đạt chuẩn chuyên sâu ≥ 800 từ (~${readingMinutes} phút đọc).` })
  } else if (wordCount >= 500) {
    score += 7
    checks.push({ id: 'content_len', status: 'warn', label: `Độ dài bài viết (${wordCount}/800 từ)`, detail: 'Nên viết ≥ 800 từ để cạnh tranh Top Google.' })
  } else {
    checks.push({ id: 'content_len', status: 'bad', label: `Độ dài bài viết (${wordCount}/800 từ)`, detail: 'Nội dung còn mỏng (< 500 từ).' })
  }

  // 9. Headings H2/H3, 0 H1 inside body & readability (8 pts)
  if (h2Count >= 2 && h1Count === 0 && longParagraphCount <= 2) {
    score += 8
    checks.push({ id: 'headings_toc', status: 'good', label: `Cấu trúc Heading (${h2Count} H2, ${h3Count} H3)`, detail: 'Phân cấp rõ ràng, đoạn văn ngắn dễ đọc trên mobile.' })
  } else if (headingCount >= 1) {
    score += 4
    checks.push({
      id: 'headings_toc',
      status: 'warn',
      label: `Cấu trúc Heading (${h2Count} H2, ${h3Count} H3)`,
      detail: h1Count > 0
        ? `Không đặt thẻ H1 trong thân bài (hiện có ${h1Count} H1).`
        : longParagraphCount > 2
          ? `Có ${longParagraphCount} đoạn > 110 từ. Nên tách đoạn ngắn 3–4 dòng.`
          : 'Nên chia tối thiểu 2 thẻ H2 để tạo Mục lục tự động.',
    })
  } else {
    checks.push({ id: 'headings_toc', status: 'bad', label: 'Cấu trúc Heading & Mục lục', detail: 'Chưa có thẻ H2/H3 nào.' })
  }

  // 10. Featured image & Alt attributes (7 pts)
  const hasFeatured = Boolean(post.Featured_Image)
  const hasFeaturedAlt = Boolean(post.Featured_Alt)
  if (hasFeatured && hasFeaturedAlt && missingAltImgs === 0) {
    score += 7
    checks.push({ id: 'images_alt', status: 'good', label: `Hình ảnh & thẻ Alt (${imageCount} ảnh trong bài)`, detail: 'Đủ ảnh đại diện và thẻ Alt chuẩn Google Images.' })
  } else if (hasFeatured && missingAltImgs === 0) {
    score += 4
    checks.push({ id: 'images_alt', status: 'warn', label: 'Hình ảnh & thẻ Alt', detail: 'Thiếu mô tả Alt cho ảnh đại diện.' })
  } else {
    score += hasFeatured ? 2 : 0
    checks.push({
      id: 'images_alt',
      status: 'bad',
      label: 'Hình ảnh & thẻ Alt',
      detail: !hasFeatured ? 'Chưa chọn Ảnh đại diện (1200×630).' : `Có ${missingAltImgs} ảnh trong bài thiếu thẻ Alt.`,
    })
  }

  // 11. Internal links & keyword density (7 pts)
  const densityTooHigh = focusKwNorm && keywordDensity > 3.2
  if (internalLinkCount >= 1 && !densityTooHigh) {
    score += 7
    checks.push({ id: 'links_density', status: 'good', label: `Internal Link (${internalLinkCount}) & Mật độ (${keywordDensity}%)`, detail: 'Có liên kết nội bộ và mật độ từ khóa tự nhiên.' })
  } else if (densityTooHigh) {
    score += 2
    checks.push({ id: 'links_density', status: 'warn', label: `Mật độ từ khóa cao (${keywordDensity}%)`, detail: 'Nên giữ trong khoảng 0.8% – 2.5%.' })
  } else {
    score += 3
    checks.push({ id: 'links_density', status: 'warn', label: 'Liên kết nội bộ (Internal Link)', detail: 'Chèn tối thiểu 1 link về trang chủ `/` hoặc bài cùng Silo.' })
  }

  // 12. E-E-A-T signals (7 pts)
  const hasAuthorEeat = Boolean(post.Author_Bio || post.Author_Role)
  const hasCitations = post.referencesList.length > 0 || outboundLinkCount > 0
  const hasFaq = post.FAQ_Items.length > 0
  const eeatCount = (hasAuthorEeat ? 1 : 0) + (hasCitations ? 1 : 0) + (hasFaq ? 1 : 0)
  if (eeatCount >= 2) {
    score += 7
    checks.push({ id: 'eeat_faq', status: 'good', label: `Tín hiệu E-E-A-T & FAQ (${eeatCount}/3 yếu tố)`, detail: 'Đã có Hồ sơ tác giả, Nguồn tham khảo và/hoặc FAQ Schema.' })
  } else if (eeatCount === 1) {
    score += 4
    checks.push({ id: 'eeat_faq', status: 'warn', label: `Tín hiệu E-E-A-T & FAQ (${eeatCount}/3 yếu tố)`, detail: 'Nên bổ sung đủ Author Bio, Nguồn trích dẫn và FAQ.' })
  } else {
    checks.push({ id: 'eeat_faq', status: 'warn', label: 'Tín hiệu E-E-A-T & FAQ Schema', detail: 'Thêm Tiểu sử tác giả, Nguồn uy tín và FAQ.' })
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)))
  return {
    score: finalScore,
    grade: finalScore >= 80 ? 'good' : finalScore >= 50 ? 'warn' : 'bad',
    wordCount,
    readingMinutes,
    headingCount,
    h2Count,
    h3Count,
    imageCount,
    internalLinkCount,
    outboundLinkCount,
    longParagraphCount,
    keywordOccurrences,
    keywordDensity,
    checks,
  }
}

export function toAbsoluteUrl(urlOrPath = '', origin = 'https://dakv88.site') {
  const clean = String(urlOrPath || '').trim()
  if (!clean) return ''
  if (/^https?:\/\//i.test(clean)) return clean
  const base = String(origin || 'https://dakv88.site').replace(/\/+$/, '')
  return `${base}${clean.startsWith('/') ? clean : `/${clean}`}`
}

export function buildHomeJsonLd(siteContact = DEFAULT_SITE_CONTACT, fallbackOrigin = 'https://dakv88.site') {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const sameAs = (siteContact.socialLinks || [])
    .filter((s) => s.enabled !== false && /^https?:\/\//i.test(String(s.link || '')))
    .map((s) => s.link)

  const communityUrls = (siteContact.communities || [])
    .filter(
      (c) =>
        c.enabled !== false &&
        c.includeInSameAs !== false &&
        /^https?:\/\//i.test(String(c.url || '')) &&
        !/demo\.|localhost/i.test(String(c.url || '')),
    )
    .map((c) => c.url)

  const allSameAs = [...new Set([...sameAs, ...communityUrls])]
  const logoUrl = toAbsoluteUrl(siteContact.logoPrimary || '/logo-dakv88.png', origin)
  const shareUrl = toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin)

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: origin,
        name: `${siteContact.brandName} — ${siteContact.fullName}`,
        description: siteContact.seoHomeDescription,
        inLanguage: 'vi-VN',
      },
      {
        '@type': 'Person',
        '@id': `${origin}/#person`,
        name: siteContact.fullName,
        alternateName: siteContact.brandName,
        jobTitle: siteContact.roleTitle,
        worksFor: {
          '@type': 'Organization',
          name: siteContact.companyName,
        },
        url: origin,
        image: shareUrl,
        telephone: siteContact.phoneRaw,
        email: siteContact.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: siteContact.address,
          addressLocality: 'TP. Hồ Chí Minh',
          addressCountry: 'VN',
        },
        sameAs: allSameAs,
      },
      {
        '@type': 'LocalBusiness',
        '@id': `${origin}/#business`,
        name: `${siteContact.brandName} - Tư Vấn Phần Mềm Bán Hàng KiotViet`,
        url: origin,
        logo: logoUrl,
        image: shareUrl,
        description: siteContact.seoHomeDescription,
        telephone: siteContact.phoneRaw,
        email: siteContact.email,
        openingHours: 'Mo-Su 00:00-23:59',
        areaServed: ['Vietnam', 'International'],
        address: {
          '@type': 'PostalAddress',
          streetAddress: siteContact.address,
          addressLocality: 'TP. Hồ Chí Minh',
          addressCountry: 'VN',
        },
        sameAs: allSameAs,
      },
    ],
  }
}

export function buildBlogJsonLd(rawPost = {}, siteContact = DEFAULT_SITE_CONTACT, fallbackOrigin = 'https://dakv88.site') {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const post = normalizeBlogPost(rawPost, siteContact)
  const canonicalUrl = post.Canonical_URL || `${origin}/blog/${post.Slug}`
  const headline = post.SEO_Title || post.Title
  const description = post.SEO_Description || post.Excerpt || buildAutoExcerpt(post.Content_HTML, 160)
  const image = toAbsoluteUrl(post.Featured_Image || siteContact.shareImage || '/sections/sec-1.jpg', origin)
  const logoUrl = toAbsoluteUrl(siteContact.logoPrimary || '/logo-dakv88.png', origin)

  const publishedIso = new Date(post.Published_at || post.Created_at || Date.now()).toISOString()
  const modifiedIso = new Date(post.Updated_at || post.Published_at || Date.now()).toISOString()

  const articleNode = {
    '@type': 'BlogPosting',
    '@id': `${canonicalUrl}#article`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
    headline,
    description,
    image: [image],
    datePublished: publishedIso,
    dateModified: modifiedIso,
    inLanguage: 'vi-VN',
    wordCount: countWords(post.Content_HTML),
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.article-h1', '.article-content > p:first-of-type'],
    },
    author: {
      '@type': 'Person',
      name: post.Author || siteContact.defaultAuthor,
      ...(post.Author_Role ? { jobTitle: post.Author_Role } : {}),
      ...(post.Author_Bio ? { description: post.Author_Bio } : {}),
      url: `${origin}/lien-he`,
    },
    publisher: {
      '@type': 'Organization',
      name: `${siteContact.brandName} — ${siteContact.fullName}`,
      url: origin,
      logo: { '@type': 'ImageObject', url: logoUrl },
    },
    ...(post.Tags || post.Focus_Keyword ? { keywords: post.Tags || post.Focus_Keyword } : {}),
    ...(post.Category_Name ? { articleSection: post.Category_Name } : {}),
  }

  const citationUrls = post.referencesList.map((r) => r.url).filter((u) => /^https?:\/\//i.test(u))
  if (citationUrls.length) articleNode.citation = citationUrls

  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
    { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/blog` },
  ]
  if (post.Category_Slug && post.Category_Name) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: post.Category_Name,
      item: `${origin}/blog/danh-muc/${encodeURIComponent(post.Category_Slug)}`,
    })
  }
  breadcrumbItems.push({
    '@type': 'ListItem',
    position: breadcrumbItems.length + 1,
    name: post.Title,
    item: canonicalUrl,
  })

  const graph = [
    articleNode,
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: breadcrumbItems,
    },
  ]

  if (post.FAQ_Items.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: post.FAQ_Items.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
  }

  return { '@context': 'https://schema.org', '@graph': graph }
}

export function buildBlogListJsonLd(siteContact = DEFAULT_SITE_CONTACT, fallbackOrigin = 'https://dakv88.site') {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${origin}/blog#collection`,
        url: `${origin}/blog`,
        name: siteContact.blogSectionTitle,
        description: siteContact.blogSectionDescription,
        inLanguage: 'vi-VN',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/blog` },
        ],
      },
    ],
  }
}

export function buildBlogCategoryJsonLd(
  category = {},
  siteContact = DEFAULT_SITE_CONTACT,
  fallbackOrigin = 'https://dakv88.site',
) {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const catUrl = `${origin}/blog/danh-muc/${encodeURIComponent(category.Slug || '')}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${catUrl}#collection`,
        url: catUrl,
        name: `${category.Name || 'Chuyên mục'} — Blog ${siteContact.brandName}`,
        description: category.Description || siteContact.blogSectionDescription,
        inLanguage: 'vi-VN',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/blog` },
          { '@type': 'ListItem', position: 3, name: category.Name || 'Chuyên mục', item: catUrl },
        ],
      },
    ],
  }
}

export function buildWarrantyJsonLd(
  siteContact = DEFAULT_SITE_CONTACT,
  faqs = [],
  fallbackOrigin = 'https://dakv88.site',
) {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const pageUrl = `${origin}/bao-hanh`
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: siteContact.warrantyTitle,
      description: siteContact.warrantyDescription,
      inLanguage: 'vi-VN',
      isPartOf: { '@id': `${origin}/#website` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
        { '@type': 'ListItem', position: 2, name: 'Bảo hành & Hỗ trợ', item: pageUrl },
      ],
    },
  ]
  if (Array.isArray(faqs) && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function buildContactPageJsonLd(
  siteContact = DEFAULT_SITE_CONTACT,
  faqs = [],
  fallbackOrigin = 'https://dakv88.site',
) {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const pageUrl = `${origin}/lien-he`
  const sameAs = (siteContact.socialLinks || [])
    .filter((s) => s.enabled !== false && /^https?:\/\//i.test(String(s.link || '')))
    .map((s) => s.link)

  const graph = [
    {
      '@type': 'ContactPage',
      '@id': `${pageUrl}#contactpage`,
      url: pageUrl,
      name: siteContact.contactPageTitle,
      description: siteContact.contactPageDescription,
      inLanguage: 'vi-VN',
      mainEntity: {
        '@type': 'Person',
        name: siteContact.fullName,
        alternateName: siteContact.brandName,
        jobTitle: siteContact.roleTitle,
        telephone: siteContact.phoneRaw,
        email: siteContact.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: siteContact.address,
          addressLocality: 'TP. Hồ Chí Minh',
          addressCountry: 'VN',
        },
        sameAs,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
        { '@type': 'ListItem', position: 2, name: 'Liên hệ', item: pageUrl },
      ],
    },
  ]
  if (Array.isArray(faqs) && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function buildPricingJsonLd(
  siteContact = DEFAULT_SITE_CONTACT,
  faqs = [],
  fallbackOrigin = 'https://dakv88.site',
) {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const pageUrl = `${origin}/phi-dich-vu`
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: `Bảng Phí Dịch Vụ Phần Mềm Quản Lý Bán Hàng KiotViet | ${siteContact.brandName}`,
      description:
        'Bảng phí dịch vụ KiotViet mới nhất cho Bán lẻ, Ăn uống F&B, Spa Salon và Khách sạn từ 220.000đ – 270.000đ/tháng, tặng miễn phí Hóa đơn điện tử, Chữ ký số và Kế toán hộ kinh doanh.',
      inLanguage: 'vi-VN',
      mainEntity: {
        '@type': 'OfferCatalog',
        name: 'Các gói phần mềm quản lý bán hàng KiotViet',
        itemListElement: [
          {
            '@type': 'Offer',
            name: 'Gói Hỗ trợ (Bán lẻ / F&B / Làm đẹp)',
            url: siteContact.trialLink || pageUrl,
            availability: 'https://schema.org/InStock',
            price: '270000',
            priceCurrency: 'VND',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: '270000',
              priceCurrency: 'VND',
              unitCode: 'MON',
              unitText: 'tháng',
            },
            itemOffered: {
              '@type': 'SoftwareApplication',
              name: 'Phần mềm quản lý bán hàng KiotViet — Gói Hỗ trợ',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web, iOS, Android, Windows',
            },
          },
          {
            '@type': 'Offer',
            name: 'Gói Chuyên nghiệp (Bán lẻ / F&B / Làm đẹp)',
            url: siteContact.trialLink || pageUrl,
            availability: 'https://schema.org/InStock',
            price: '330000',
            priceCurrency: 'VND',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: '330000',
              priceCurrency: 'VND',
              unitCode: 'MON',
              unitText: 'tháng',
            },
            itemOffered: {
              '@type': 'SoftwareApplication',
              name: 'Phần mềm quản lý bán hàng KiotViet — Gói Chuyên nghiệp',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web, iOS, Android, Windows',
            },
          },
          {
            '@type': 'Offer',
            name: 'Gói Cao cấp (Bán lẻ / F&B / Làm đẹp)',
            url: siteContact.trialLink || pageUrl,
            availability: 'https://schema.org/InStock',
            price: '490000',
            priceCurrency: 'VND',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: '490000',
              priceCurrency: 'VND',
              unitCode: 'MON',
              unitText: 'tháng',
            },
            itemOffered: {
              '@type': 'SoftwareApplication',
              name: 'Phần mềm quản lý bán hàng KiotViet — Gói Cao cấp',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web, iOS, Android, Windows',
            },
          },
          {
            '@type': 'Offer',
            name: 'Gói Hỗ trợ Lưu trú (1–15 phòng)',
            url: siteContact.trialLink || pageUrl,
            availability: 'https://schema.org/InStock',
            price: '220000',
            priceCurrency: 'VND',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: '220000',
              priceCurrency: 'VND',
              unitCode: 'MON',
              unitText: 'tháng',
            },
            itemOffered: {
              '@type': 'SoftwareApplication',
              name: 'Phần mềm quản lý khách sạn KiotViet — Gói Hỗ trợ',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web, iOS, Android, Windows',
            },
          },
          {
            '@type': 'Offer',
            name: 'Gói Chuyên nghiệp Lưu trú (16–30 phòng)',
            url: siteContact.trialLink || pageUrl,
            availability: 'https://schema.org/InStock',
            price: '490000',
            priceCurrency: 'VND',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: '490000',
              priceCurrency: 'VND',
              unitCode: 'MON',
              unitText: 'tháng',
            },
            itemOffered: {
              '@type': 'SoftwareApplication',
              name: 'Phần mềm quản lý khách sạn KiotViet — Gói Chuyên nghiệp',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web, iOS, Android, Windows',
            },
          },
          {
            '@type': 'Offer',
            name: 'Gói Cao cấp Lưu trú (Không giới hạn phòng)',
            url: siteContact.trialLink || pageUrl,
            availability: 'https://schema.org/InStock',
            price: '990000',
            priceCurrency: 'VND',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: '990000',
              priceCurrency: 'VND',
              unitCode: 'MON',
              unitText: 'tháng',
            },
            itemOffered: {
              '@type': 'SoftwareApplication',
              name: 'Phần mềm quản lý khách sạn KiotViet — Gói Cao cấp',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web, iOS, Android, Windows',
            },
          },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
        { '@type': 'ListItem', position: 2, name: 'Phí dịch vụ KiotViet', item: pageUrl },
      ],
    },
  ]
  if (Array.isArray(faqs) && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function buildIndustriesJsonLd(
  siteContact = DEFAULT_SITE_CONTACT,
  faqs = [],
  fallbackOrigin = 'https://dakv88.site',
) {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const pageUrl = `${origin}/nganh-hang`
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: `Giải Pháp Phần Mềm KiotViet Theo Ngành Hàng | ${siteContact.brandName}`,
      description:
        'Tổng hợp giải pháp phần mềm quản lý bán hàng KiotViet chuyên biệt cho 4 nhóm ngành (32 lĩnh vực): Bán buôn – Bán lẻ, Ăn uống F&B, Sức khỏe – Làm đẹp và Khách sạn – Lưu trú.',
      inLanguage: 'vi-VN',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
        { '@type': 'ListItem', position: 2, name: 'Ngành hàng KiotViet', item: pageUrl },
      ],
    },
  ]
  if (Array.isArray(faqs) && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function buildFeedJsonLd(
  siteContact = DEFAULT_SITE_CONTACT,
  fallbackOrigin = 'https://dakv88.site',
) {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const pageUrl = `${origin}/bang-tin`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#collection`,
        url: pageUrl,
        name: `Bảng Tin, Ảnh Hỗ Trợ & Feedback Khách Hàng | ${siteContact.brandName}`,
        description: `Hình ảnh hỗ trợ lắp đặt phần mềm KiotViet thực tế, feedback từ chủ shop và tin tức ưu đãi mới nhất từ ${siteContact.fullName} (${siteContact.brandName}).`,
        inLanguage: 'vi-VN',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
          { '@type': 'ListItem', position: 2, name: 'Bảng tin & Feedback', item: pageUrl },
        ],
      },
    ],
  }
}

export function buildFeedPostJsonLd(
  post = {},
  siteContact = DEFAULT_SITE_CONTACT,
  fallbackOrigin = 'https://dakv88.site',
) {
  const origin = resolveSiteOrigin(siteContact, fallbackOrigin)
  const id = String(post?.ID || '').trim()
  const postUrl = `${origin}/bang-tin/${encodeURIComponent(id)}`
  const headline = String(post?.Title || post?.Customer_Name || `Feedback khách hàng KiotViet | ${siteContact.brandName}`).trim()
  const bodyText = String(post?.Content || headline).trim()
  const images = Array.isArray(post?.Images)
    ? post.Images.map((u) => toAbsoluteUrl(u, origin)).filter(Boolean)
    : []
  const publishedIso = new Date(post?.Created_at || Date.now()).toISOString()
  const modifiedIso = new Date(post?.Updated_at || post?.Created_at || Date.now()).toISOString()

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SocialMediaPosting',
        '@id': `${postUrl}#post`,
        url: postUrl,
        headline,
        articleBody: bodyText,
        ...(images.length ? { image: images } : {}),
        datePublished: publishedIso,
        dateModified: modifiedIso,
        inLanguage: 'vi-VN',
        author: {
          '@type': 'Person',
          '@id': `${origin}/#person`,
          name: siteContact.fullName,
          url: `${origin}/lien-he`,
        },
        publisher: {
          '@type': 'Organization',
          name: `${siteContact.brandName} — ${siteContact.fullName}`,
          url: origin,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${postUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: siteContact.brandName, item: origin },
          { '@type': 'ListItem', position: 2, name: 'Bảng tin & Feedback', item: `${origin}/bang-tin` },
          { '@type': 'ListItem', position: 3, name: headline, item: postUrl },
        ],
      },
    ],
  }
}
