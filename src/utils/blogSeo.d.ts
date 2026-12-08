export interface TocItem {
  id: string
  level: number
  text: string
  number: string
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
  options?: { maxLevel?: number },
): { htmlWithIds: string; tocItems: TocItem[] }
export declare function renderBlogArticleHtml(
  rawHtml?: string,
  options?: { maxLevel?: number },
): { html: string; tocItems: TocItem[] }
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
