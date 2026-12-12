import { ref, computed } from 'vue'
import { ref as dbRef, get, onValue, set } from 'firebase/database'
import { db } from '@/config/firebase'
import {
  DEFAULT_SITE_CONTACT,
  normalizeSiteContact,
  normalizeBlogSidebarConfig,
  type BlogSidebarConfig,
} from '@/utils/siteDefaults.js'

export interface SocialLinkItem {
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

export interface CommunityItem {
  id: string
  title: string
  desc: string
  url: string
  imageUrl: string
  enabled: boolean
  includeInSameAs: boolean
}

export interface SiteContactConfig {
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
  socialLinks: SocialLinkItem[]
  communities: CommunityItem[]
  blogSidebarConfig: BlogSidebarConfig
  updatedAt: number
}

const siteContactState = ref<SiteContactConfig>(normalizeSiteContact(DEFAULT_SITE_CONTACT) as SiteContactConfig)
const siteContactLoaded = ref(false)
const siteContactError = ref('')
let subscribed = false

export function initSiteContactSubscription() {
  if (subscribed || typeof window === 'undefined') return
  subscribed = true
  try {
    const contactRef = dbRef(db, 'site_contact')
    onValue(
      contactRef,
      (snap) => {
        const val = snap.val()
        if (val && typeof val === 'object') {
          siteContactState.value = normalizeSiteContact(val) as SiteContactConfig
        } else {
          siteContactState.value = normalizeSiteContact(DEFAULT_SITE_CONTACT) as SiteContactConfig
        }
        siteContactLoaded.value = true
        siteContactError.value = ''
      },
      (err) => {
        siteContactLoaded.value = true
        siteContactError.value = err?.message || 'Không thể đọc cấu hình site_contact từ Firebase.'
      },
    )
  } catch (err: unknown) {
    siteContactLoaded.value = true
    siteContactError.value = (err as Error)?.message || ''
  }
}

export async function fetchSiteContactOnce(): Promise<SiteContactConfig> {
  try {
    const snap = await get(dbRef(db, 'site_contact'))
    const val = snap.val()
    const normalized = normalizeSiteContact(val || DEFAULT_SITE_CONTACT) as SiteContactConfig
    siteContactState.value = normalized
    siteContactLoaded.value = true
    siteContactError.value = ''
    return normalized
  } catch (err: unknown) {
    siteContactLoaded.value = true
    siteContactError.value = (err as Error)?.message || ''
    return siteContactState.value
  }
}

export async function saveSiteContact(payload: Partial<SiteContactConfig>): Promise<SiteContactConfig> {
  const normalized = normalizeSiteContact({
    ...siteContactState.value,
    ...payload,
    updatedAt: Date.now(),
  }) as SiteContactConfig
  await set(dbRef(db, 'site_contact'), normalized)
  siteContactState.value = normalized
  siteContactError.value = ''
  return normalized
}

export async function saveBlogSidebarConfig(
  cfg: Partial<BlogSidebarConfig>,
): Promise<BlogSidebarConfig> {
  const next = normalizeBlogSidebarConfig(cfg)
  const saved = await saveSiteContact({ blogSidebarConfig: next })
  return normalizeBlogSidebarConfig(saved.blogSidebarConfig)
}

export function useSiteContact() {
  initSiteContactSubscription()
  const activeSocialLinks = computed(() =>
    (siteContactState.value.socialLinks || []).filter((s) => s.enabled !== false),
  )
  const activeCommunities = computed(() =>
    (siteContactState.value.communities || []).filter((c) => c.enabled !== false),
  )
  return {
    siteContact: siteContactState,
    siteContactLoaded,
    siteContactError,
    activeSocialLinks,
    activeCommunities,
    fetchSiteContactOnce,
    saveSiteContact,
    saveBlogSidebarConfig,
  }
}
