import type {
  BlogSidebarConfig,
  PostSidebarOverride,
  SidebarBlockMode,
  SidebarSolutionItem,
} from './siteDefaults.js'

export interface TocItem {
  id: string
  level: number
  text: string
  originalText: string
  customText: string
  number: string
  hidden: boolean
}

export interface SidebarFeaturedResult {
  visible: boolean
  title: string
  mode: string
  items: NormalizedBlogPost[]
  usedFallback: boolean
}

export interface EffectiveBlogSidebar {
  enabled: boolean
  layout: 'global' | 'show' | 'hide'
  featured: SidebarFeaturedResult
  showcase: {
    visible: boolean
    title: string
    source: 'auto' | 'manual'
    maxCount: number
    itemKeys: string[]
    ctaText: string
    ctaSub: string
    mode: SidebarBlockMode
  }
  categories: {
    visible: boolean
    title: string
    source: 'auto' | 'manual'
    categorySlugs: string[]
    customLabels: Record<string, string>
    mode: SidebarBlockMode
  }
  miniToc: {
    visible: boolean
    title: string
    mode: SidebarBlockMode
  }
  stickyCta: {
    visible: boolean
    title: string
    desc: string
    btnText: string
    btnUrl: string
    secondaryText: string
    secondaryUrl: string
    mode: SidebarBlockMode
  }
  overriddenCount: number
}

export interface SidebarCategoryItem {
  Slug: string
  Name: string
  originalName: string
  count: number
}

export interface SeoCheckItem {
  id: string
  status: 'good' | 'warn' | 'bad'
  label: string
  detail: string
}

export interface SeoAnalysisReport {
  score: number
  grade: 'good' | 'warn' | 'bad'
  wordCount: number
  readingMinutes: number
  headingCount: number
  h2Count: number
  h3Count: number
  imageCount: number
  internalLinkCount: number
  outboundLinkCount: number
  longParagraphCount: number
  keywordOccurrences: number
  keywordDensity: number
  checks: SeoCheckItem[]
}

export declare const DEFAULT_TOC_TITLE: string
export declare const DEFAULT_TOC_COUNT_LABEL: string
export declare const DEFAULT_BLOG_SIDEBAR_CONFIG: BlogSidebarConfig
export declare const DEFAULT_SIDEBAR_SOLUTIONS: SidebarSolutionItem[]
export declare function formatTocCountBadge(
  count?: number,
  countLabel?: string,
  showCount?: boolean,
): string
export declare function normalizeIdList(raw: unknown): string[]
export declare function normalizeSlugLabelMap(raw: unknown): Record<string, string>
export declare function normalizeSidebarFeaturedMode(val: unknown): 'global' | 'auto' | 'manual' | 'hidden'
export declare function normalizeSidebarBlockMode(val: unknown): SidebarBlockMode
export declare function normalizeBlogSidebarConfig(raw?: unknown): BlogSidebarConfig
export declare function normalizePostSidebarOverride(post?: unknown): PostSidebarOverride
export declare function compactPostSidebarOverride(rawOverride?: unknown): Record<string, unknown>
export declare function slugifyVi(raw?: string): string
export declare function normalizeCompareVi(raw?: string): string
export declare function escapeHtml(raw?: string): string
export declare function decodeBasicHtmlEntities(raw?: string): string
export declare function stripHtmlToText(html?: string): string
export declare function countWords(html?: string): number
export declare function estimateReadingMinutes(html?: string): number
export declare function buildAutoExcerpt(html?: string, maxLen?: number): string
export declare function fitSeoTitle(raw?: string, maxLen?: number): string
export declare function fitSeoDescription(raw?: string, maxLen?: number): string
export declare function sanitizeBlogHtml(html?: string): string
export declare function extractTocAndInjectHeadingIds(
  html?: string,
  options?: {
    maxLevel?: number
    customLabels?: Record<string, string> | null
    hiddenIds?: string[] | null
  },
): { htmlWithIds: string; tocItems: TocItem[]; allTocItems: TocItem[] }
export declare function renderBlogArticleHtml(
  rawHtml?: string,
  options?: {
    maxLevel?: number
    customLabels?: Record<string, string> | null
    hiddenIds?: string[] | null
  },
): { html: string; tocItems: TocItem[]; allTocItems: TocItem[] }
export declare function parseTags(raw: unknown): string[]
export declare function normalizeBlogStatus(val: unknown): 'published' | 'draft' | 'hidden'
export declare function normalizeRobots(val: unknown): string
export declare function toRobotsMetaContent(val: unknown): string
export declare function normalizeTocMaxLevel(val: unknown): number
export declare function normalizeFaqItems(raw: unknown): Array<{ q: string; a: string }>
export declare function normalizeReferences(raw: unknown): Array<{ label: string; url: string }>
export declare function serializeReferencesText(refs: unknown): string
export interface NormalizedBlogCategory {
  _key: string
  ID: string
  Name: string
  Slug: string
  Description: string
  Order: number
  Updated_at: number
}

export interface NormalizedBlogPost {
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
  FAQ_Items: Array<{ q: string; a: string }>
  References: string
  referencesList: Array<{ label: string; url: string }>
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

export declare function normalizeBlogCategory(raw?: unknown): NormalizedBlogCategory
export declare function normalizeBlogPost(raw?: unknown, siteContact?: unknown): NormalizedBlogPost
export declare function isPostPubliclyVisible(post: unknown): boolean
export declare function compareBlogPosts(a: unknown, b: unknown): number
export declare function resolveSidebarFeaturedPosts(
  currentPost?: unknown,
  allPosts?: unknown[],
  sidebarConfig?: unknown,
): SidebarFeaturedResult
export declare function resolveEffectiveBlogSidebar(
  currentPost?: unknown,
  allPosts?: unknown[],
  sidebarConfig?: unknown,
): EffectiveBlogSidebar
export declare function resolveSidebarBlogCategories(
  categoriesCfg?: unknown,
  allCategories?: unknown[],
  allPosts?: unknown[],
): SidebarCategoryItem[]
export declare function resolveSidebarSolutions(
  showcaseCfg?: unknown,
  pool?: SidebarSolutionItem[],
): SidebarSolutionItem[]
export declare function analyzePostSeo(rawPost?: unknown, siteOrigin?: string): SeoAnalysisReport
export declare function toAbsoluteUrl(urlOrPath?: string, origin?: string): string
export declare function buildHomeJsonLd(
  siteContact?: unknown,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildBlogJsonLd(
  rawPost?: unknown,
  siteContact?: unknown,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildBlogListJsonLd(
  siteContact?: unknown,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildBlogCategoryJsonLd(
  category?: unknown,
  siteContact?: unknown,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildWarrantyJsonLd(
  siteContact?: unknown,
  faqs?: Array<{ q: string; a: string }>,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildContactPageJsonLd(
  siteContact?: unknown,
  faqs?: Array<{ q: string; a: string }>,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildPricingJsonLd(
  siteContact?: unknown,
  faqs?: Array<{ q: string; a: string }>,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildIndustriesJsonLd(
  siteContact?: unknown,
  faqs?: Array<{ q: string; a: string }>,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildFeedJsonLd(
  siteContact?: unknown,
  fallbackOrigin?: string,
): Record<string, unknown>
export declare function buildFeedPostJsonLd(
  post?: unknown,
  siteContact?: unknown,
  fallbackOrigin?: string,
): Record<string, unknown>
