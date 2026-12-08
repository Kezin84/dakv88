// Client-side Head SEO & JSON-LD manager for SPA navigation
import { fitSeoTitle, fitSeoDescription } from '@/utils/blogSeo.js'

export interface PageSeoInput {
  title: string
  description: string
  keywords?: string
  canonical?: string
  robots?: string
  ogType?: string
  ogImage?: string
  jsonLd?: Record<string, unknown> | null
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(href: string) {
  if (typeof document === 'undefined' || !href) return
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function upsertJsonLd(data: Record<string, unknown> | null | undefined) {
  if (typeof document === 'undefined') return
  const id = 'dakv88-seo-jsonld'
  const existing = document.getElementById(id)
  if (!data) {
    existing?.remove()
    return
  }
  let script = existing as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.id = id
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify(data)
}

export function applyPageSeo(input: PageSeoInput) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = 'vi'
  const safeTitle = input.title ? fitSeoTitle(input.title, 60) : ''
  const safeDescription = input.description ? fitSeoDescription(input.description, 160) : ''
  if (safeTitle) document.title = safeTitle

  const canonical =
    input.canonical ||
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '')

  if (safeDescription) {
    upsertMeta('name', 'description', safeDescription)
    upsertMeta('property', 'og:description', safeDescription)
    upsertMeta('name', 'twitter:description', safeDescription)
  }
  if (input.keywords) {
    upsertMeta('name', 'keywords', input.keywords)
  }
  upsertMeta('name', 'robots', input.robots || 'index, follow, max-image-preview:large, max-snippet:-1')
  upsertMeta('property', 'og:site_name', 'DAKV88 — KiotViet')
  upsertMeta('property', 'og:locale', 'vi_VN')
  upsertMeta('property', 'og:type', input.ogType || 'website')
  if (safeTitle) {
    upsertMeta('property', 'og:title', safeTitle)
    upsertMeta('name', 'twitter:title', safeTitle)
  }
  if (canonical) {
    upsertCanonical(canonical)
    upsertMeta('property', 'og:url', canonical)
  }
  if (input.ogImage) {
    const absImg = /^https?:\/\//i.test(input.ogImage)
      ? input.ogImage
      : typeof window !== 'undefined'
        ? `${window.location.origin}${input.ogImage.startsWith('/') ? input.ogImage : `/${input.ogImage}`}`
        : input.ogImage
    upsertMeta('property', 'og:image', absImg)
    upsertMeta('name', 'twitter:image', absImg)
    upsertMeta('name', 'twitter:card', 'summary_large_image')
  }

  upsertJsonLd(input.jsonLd || null)
}
