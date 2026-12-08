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
  updatedAt: number
}

export declare const DEFAULT_SOCIAL_LINKS: SocialLinkDefault[]
export declare const DEFAULT_COMMUNITIES: CommunityDefault[]
export declare const DEFAULT_SITE_CONTACT: SiteContactDefault
export declare function cleanPhoneDigits(raw?: string): string
export declare function normalizeSocialList(raw: unknown): SocialLinkDefault[]
export declare function normalizeCommunityList(raw: unknown): CommunityDefault[]
export declare function normalizeSiteContact(raw?: unknown): SiteContactDefault
export declare function resolveSiteOrigin(
  siteContact?: Partial<SiteContactDefault> | null,
  fallbackOrigin?: string,
): string
