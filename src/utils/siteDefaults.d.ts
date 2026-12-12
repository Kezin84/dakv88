export interface SocialLinkDefault {
  id: string
  name: string
  info: string
  link: string
  color: string
  iconUrl: string
  qrUrl: string
  extraRound: boolean
  enabled: boolean
}

export interface CommunityDefault {
  id: string
  title: string
  desc: string
  url: string
  imageUrl: string
  enabled: boolean
  includeInSameAs: boolean
}

export interface SidebarSolutionItem {
  key: string
  label: string
  sub: string
  path: string
  thumb: string
  kind: string
}

export type SidebarBlockMode = 'global' | 'custom' | 'hidden'

export interface BlogSidebarConfig {
  enabled: boolean
  showFeatured: boolean
  featuredTitle: string
  featuredMode: 'auto' | 'manual'
  featuredPostIds: string[]
  featuredMaxCount: number
  showShowcase: boolean
  showcaseTitle: string
  showcaseMaxCount: number
  showcaseCtaText: string
  showcaseCtaSub: string
  showCategories: boolean
  categoriesTitle: string
  categoriesMode: 'auto' | 'manual'
  categorySlugs: string[]
  categoryLabels: Record<string, string>
  showMiniToc: boolean
  miniTocTitle: string
  showStickyCta: boolean
  stickyCtaTitle: string
  stickyCtaDesc: string
  stickyCtaBtnText: string
  stickyCtaBtnUrl: string
  stickyCtaSecondaryText: string
  stickyCtaSecondaryUrl: string
}

export interface PostSidebarOverride {
  layout: 'global' | 'show' | 'hide'
  featured: {
    mode: SidebarBlockMode
    title: string
    source: 'auto' | 'manual'
    maxCount: number
    postIds: string[]
  }
  showcase: {
    mode: SidebarBlockMode
    title: string
    source: 'auto' | 'manual'
    maxCount: number
    itemKeys: string[]
    ctaText: string
    ctaSub: string
  }
  categories: {
    mode: SidebarBlockMode
    title: string
    source: 'auto' | 'manual'
    categorySlugs: string[]
    customLabels: Record<string, string>
  }
  miniToc: {
    mode: SidebarBlockMode
    title: string
  }
  stickyCta: {
    mode: SidebarBlockMode
    title: string
    desc: string
    btnText: string
    btnUrl: string
    secondaryText: string
    secondaryUrl: string
  }
}

export interface SiteContactDefault {
  brandName: string
  fullName: string
  roleTitle: string
  companyName: string
  siteUrl: string
  phoneDisplay: string
  phoneRaw: string
  email: string
  address: string
  workHours: string
  supportScope: string
  trialLink: string
  priceNote: string
  mapEmbedUrl: string
  copyrightText: string
  disclaimerText: string
  logoPrimary: string
  logoSecondary: string
  shareImage: string
  seoHomeTitle: string
  seoHomeDescription: string
  seoHomeKeywords: string
  blogSectionTitle: string
  blogSectionDescription: string
  defaultAuthor: string
  defaultAuthorRole: string
  defaultAuthorBio: string
  warrantyTitle: string
  warrantyDescription: string
  warrantyPolicyNote: string
  contactPageTitle: string
  contactPageDescription: string
  socialLinks: SocialLinkDefault[]
  communities: CommunityDefault[]
  blogSidebarConfig: BlogSidebarConfig
  updatedAt: number
}

export declare const DEFAULT_SOCIAL_LINKS: SocialLinkDefault[]
export declare const DEFAULT_COMMUNITIES: CommunityDefault[]
export declare const DEFAULT_BLOG_SIDEBAR_CONFIG: BlogSidebarConfig
export declare const DEFAULT_SIDEBAR_SOLUTIONS: SidebarSolutionItem[]
export declare const DEFAULT_SITE_CONTACT: SiteContactDefault
export declare function cleanPhoneDigits(raw?: string): string
export declare function normalizeIdList(raw: unknown): string[]
export declare function normalizeSlugLabelMap(raw: unknown): Record<string, string>
export declare function normalizeSidebarFeaturedMode(val: unknown): 'global' | 'auto' | 'manual' | 'hidden'
export declare function normalizeSidebarBlockMode(val: unknown): SidebarBlockMode
export declare function normalizeBlogSidebarConfig(raw?: unknown): BlogSidebarConfig
export declare function normalizePostSidebarOverride(post?: unknown): PostSidebarOverride
export declare function compactPostSidebarOverride(rawOverride?: unknown): Record<string, unknown>
export declare function normalizeSocialList(raw: unknown): SocialLinkDefault[]
export declare function normalizeCommunityList(raw: unknown): CommunityDefault[]
export declare function normalizeSiteContact(raw?: unknown): SiteContactDefault
export declare function resolveSiteOrigin(
  siteContact?: Partial<SiteContactDefault> | null,
  fallbackOrigin?: string,
): string
