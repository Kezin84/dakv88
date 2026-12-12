// Shared default contact, branding, social channels & community cards for DAKV88 (KiotViet)
// Pure ESM — zero browser-only dependencies so both Vue app and Vercel API/SSR can import it!

export const DEFAULT_SOCIAL_LINKS = [
  { id: 'zalo', name: 'Zalo', info: '0933.511.334', link: 'https://zalo.me/0933511334', color: '#0068FF', iconUrl: '/social/zalo-icon.png', qrUrl: '/social/zalo-qr.png', extraRound: true, enabled: true },
  { id: 'facebook', name: 'Facebook', info: 'Dinh Anh Kiot V', link: 'https://www.facebook.com/dinhanhkiotviet8888/', color: '#1877F2', iconUrl: '/social/facebook-icon.png', qrUrl: '/social/facebook-qr.png', extraRound: true, enabled: true },
  { id: 'telegram', name: 'Telegram', info: '@dakv88', link: 'https://t.me/dakv88', color: '#0088cc', iconUrl: '/social/telegram-icon.png', qrUrl: '/social/telegram-qr.png', extraRound: true, enabled: true },
  { id: 'instagram', name: 'Instagram', info: '@dakv88', link: 'https://instagram.com/dakv88', color: '#E1306C', iconUrl: '/social/instagram-icon.png', qrUrl: '/social/instagram-qr.png', extraRound: false, enabled: true },
  { id: 'threads', name: 'Threads', info: '@dakv88', link: 'https://www.threads.net/@dakv88', color: '#000000', iconUrl: '/social/threads-icon.png', qrUrl: '/social/threads-qr.png', extraRound: false, enabled: true },
  { id: 'x', name: 'X', info: '@dakv88', link: 'https://x.com/dakv88', color: '#000000', iconUrl: '/social/x-icon.png', qrUrl: '/social/x-qr.png', extraRound: false, enabled: true },
  { id: 'signal', name: 'Signal', info: '@dakv.88', link: 'https://signal.me/#p/+84933511334', color: '#3A76F0', iconUrl: '/social/signal-icon.png', qrUrl: '/social/signal-qr.png', extraRound: false, enabled: true },
  { id: 'tiktok', name: 'TikTok', info: '@dakv88', link: 'https://www.tiktok.com/@dakv88', color: '#010101', iconUrl: '/social/tiktok-icon.png', qrUrl: '/social/tiktok-qr.png', extraRound: false, enabled: true },
  { id: 'wechat', name: 'WeChat', info: '@dinhanh_kiotviet8888', link: '', color: '#07C160', iconUrl: '/social/wechat-icon.png', qrUrl: '/social/wechat-qr.png', extraRound: false, enabled: true },
  { id: 'line', name: 'LINE', info: '@dinhanh_kiotviet8888', link: 'https://line.me/R/ti/p/~dinhanh_kiotviet8888', color: '#00C300', iconUrl: '/social/line-icon.png', qrUrl: '/social/line-qr.png', extraRound: false, enabled: true },
  { id: 'kakaotalk', name: 'KakaoTalk', info: '@dakv88', link: '', color: '#FEE500', iconUrl: '/social/kakaotalk-icon.png', qrUrl: '/social/kakaotalk-qr.png', extraRound: false, enabled: true },
  { id: 'whatsapp', name: 'WhatsApp', info: '0933.511.334', link: 'https://wa.me/84933511334', color: '#25D366', iconUrl: '/social/whatsapp-icon.png', qrUrl: '/social/whatsapp-qr.png', extraRound: false, enabled: true },
  { id: 'viber', name: 'Viber', info: '0933.511.334', link: 'viber://add?number=84933511334', color: '#7360F2', iconUrl: '/social/viber-icon.png', qrUrl: '/social/viber-qr.png', extraRound: false, enabled: true },
  { id: 'lotus', name: 'Lotus', info: '@dakv88', link: '', color: '#00A65A', iconUrl: '/social/lotus-icon.png', qrUrl: '/social/lotus-qr.png', extraRound: false, enabled: true },
]

export const DEFAULT_COMMUNITIES = [
  {
    id: 'share',
    title: 'Chia sẻ kiến thức kinh doanh',
    desc: 'Cộng đồng giao lưu, học hỏi',
    url: 'https://www.facebook.com/groups/176698276219215',
    imageUrl: '/community/share.jpg',
    enabled: true,
    includeInSameAs: true,
  },
  {
    id: 'review',
    title: 'Review & Chuyển nhượng',
    desc: 'Trao đổi phần mềm KiotViet',
    url: 'https://www.facebook.com/groups/417686529506552',
    imageUrl: '/community/review.jpg',
    enabled: true,
    includeInSameAs: true,
  },
  {
    id: 'fanpage',
    title: 'Fanpage KiotViet',
    desc: 'Cập nhật tin tức mới nhất',
    url: 'https://www.facebook.com/profile.php?id=61593199430200',
    imageUrl: '/community/fanpage.jpg',
    enabled: true,
    includeInSameAs: true,
  },
  {
    id: 'telegram',
    title: 'Tư Vấn Lắp Đặt Phần Mềm KiotViet',
    desc: 'Kênh Telegram hỗ trợ trực tiếp',
    url: 'https://t.me/dakv88',
    imageUrl: '/community/telegram.jpg',
    enabled: true,
    includeInSameAs: true,
  },
]

export const DEFAULT_BLOG_SIDEBAR_CONFIG = {
  enabled: true,
  showFeatured: true,
  featuredTitle: 'Bài viết nổi bật',
  featuredMode: 'auto', // 'auto' (pinned first, then newest) | 'manual'
  featuredPostIds: [],
  featuredMaxCount: 5,
  showShowcase: true,
  showcaseTitle: 'Giải pháp & Dịch vụ KiotViet',
  showcaseMaxCount: 5,
  showcaseCtaText: 'Đăng ký dùng thử miễn phí',
  showcaseCtaSub: 'Chỉ từ 8K/ngày — Tặng Chữ ký số & HĐĐT',
  showCategories: true,
  categoriesTitle: 'Chuyên mục Blog',
  categoriesMode: 'auto', // 'auto' (all non-empty categories) | 'manual'
  categorySlugs: [],
  categoryLabels: {},
  showMiniToc: true,
  miniTocTitle: 'Trong bài viết này',
  showStickyCta: true,
  stickyCtaTitle: 'Trải nghiệm KiotViet miễn phí',
  stickyCtaDesc: 'Chỉ từ 8K/ngày — Tặng Chữ ký số & Hóa đơn điện tử',
  stickyCtaBtnText: 'Đăng ký dùng thử miễn phí',
  stickyCtaBtnUrl: '',
  stickyCtaSecondaryText: 'Liên hệ tư vấn 24/24',
  stickyCtaSecondaryUrl: '/lien-he',
}

export const DEFAULT_SIDEBAR_SOLUTIONS = [
  {
    key: 'ind-ban-le',
    label: 'Phần mềm Bán lẻ & Tạp hóa',
    sub: 'Quản lý kho, mã vạch, đồng bộ sàn TMĐT',
    path: '/nganh-hang#ban-le',
    thumb: '/sections/sec-1.jpg',
    kind: 'Ngành hàng',
  },
  {
    key: 'ind-an-uong',
    label: 'Phần mềm F&B, Quán ăn & Cafe',
    sub: 'Order tại bàn, in bếp/bar, trừ kho định lượng',
    path: '/nganh-hang#an-uong',
    thumb: '/sections/sec-2.jpg',
    kind: 'Ngành hàng',
  },
  {
    key: 'ind-lam-dep',
    label: 'Phần mềm Spa, Salon & Làm đẹp',
    sub: 'Lịch hẹn, thẻ liệu trình & tính hoa hồng',
    path: '/nganh-hang#lam-dep',
    thumb: '/sections/sec-3.jpg',
    kind: 'Ngành hàng',
  },
  {
    key: 'ind-luu-tru',
    label: 'Phần mềm Khách sạn & Homestay',
    sub: 'Sơ đồ phòng, quét CCCD & kết nối OTA',
    path: '/nganh-hang#luu-tru',
    thumb: '/sections/sec-7.jpg',
    kind: 'Ngành hàng',
  },
  {
    key: 'page-pricing',
    label: 'Bảng phí dịch vụ KiotViet (Từ 8K/ngày)',
    sub: 'So sánh gói Hỗ trợ, Chuyên nghiệp & Cao cấp',
    path: '/phi-dich-vu',
    thumb: '/sections/sec-4.jpg',
    kind: 'Bảng giá',
  },
  {
    key: 'page-warranty',
    label: 'Bảo hành & Hỗ trợ kỹ thuật 24/24',
    sub: 'Cài đặt từ xa & bảo hành thiết bị POS chính hãng',
    path: '/bao-hanh',
    thumb: '/sections/sec-5.jpg',
    kind: 'Dịch vụ',
  },
  {
    key: 'page-contact',
    label: 'Liên hệ tư vấn & lắp đặt trực tiếp',
    sub: 'Hotline/Zalo 0933.511.334 — hỗ trợ toàn quốc',
    path: '/lien-he',
    thumb: '/sections/sec-6.jpg',
    kind: 'Liên hệ',
  },
  {
    key: 'page-feed',
    label: 'Bảng tin bàn giao & khách hàng thật',
    sub: 'Hình ảnh triển khai thực tế từ DAKV88',
    path: '/bang-tin',
    thumb: '/community/share.jpg',
    kind: 'Thực tế',
  },
]

function toBoolFlag(val, fallback = true) {
  if (val === undefined || val === null || val === '') return fallback
  if (typeof val === 'boolean') return val
  const s = String(val).trim().toLowerCase()
  if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false
  if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true
  return fallback
}

export function normalizeIdList(raw) {
  let list = raw
  if (typeof raw === 'string' && raw.trim()) {
    try {
      list = JSON.parse(raw)
    } catch {
      list = raw.split(',').map((x) => x.trim())
    }
  } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    list = Object.values(raw)
  }
  if (!Array.isArray(list)) return []
  const seen = new Set()
  const clean = []
  for (const item of list) {
    const id = String(item || '').trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    clean.push(id)
  }
  return clean
}

export function normalizeSlugLabelMap(raw) {
  let obj = raw
  if (typeof raw === 'string' && raw.trim()) {
    try {
      obj = JSON.parse(raw)
    } catch {
      obj = {}
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {}
  const clean = {}
  for (const [k, v] of Object.entries(obj)) {
    const key = String(k || '').trim()
    const val = String(v ?? '').trim()
    if (!key || /[.$#[\]/]/.test(key) || !val) continue
    clean[key] = val
  }
  return clean
}

export function normalizeSidebarFeaturedMode(val) {
  const s = String(val || '').trim().toLowerCase()
  if (s === 'auto' || s === 'manual' || s === 'hidden') return s
  return 'global'
}

export function normalizeSidebarBlockMode(val) {
  const s = String(val || '').trim().toLowerCase()
  if (s === 'custom' || s === 'hidden') return s
  return 'global'
}

export function normalizeBlogSidebarConfig(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const modeRaw = String(src.featuredMode || '').trim().toLowerCase()
  const featuredMode = modeRaw === 'manual' ? 'manual' : 'auto'
  const rawMax = Number(src.featuredMaxCount)
  const featuredMaxCount =
    Number.isFinite(rawMax) && rawMax >= 1 && rawMax <= 10 ? Math.round(rawMax) : 5
  const rawShowMax = Number(src.showcaseMaxCount)
  const showcaseMaxCount =
    Number.isFinite(rawShowMax) && rawShowMax >= 2 && rawShowMax <= 10 ? Math.round(rawShowMax) : 5

  return {
    enabled: toBoolFlag(src.enabled, true),
    showFeatured: toBoolFlag(src.showFeatured, true),
    featuredTitle: String(src.featuredTitle || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.featuredTitle,
    featuredMode,
    featuredPostIds: normalizeIdList(src.featuredPostIds),
    featuredMaxCount,
    showShowcase: toBoolFlag(src.showShowcase, true),
    showcaseTitle: String(src.showcaseTitle || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.showcaseTitle,
    showcaseMaxCount,
    showcaseCtaText:
      String(src.showcaseCtaText || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.showcaseCtaText,
    showcaseCtaSub:
      String(src.showcaseCtaSub || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.showcaseCtaSub,
    showCategories: toBoolFlag(src.showCategories, true),
    categoriesTitle:
      String(src.categoriesTitle || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.categoriesTitle,
    categoriesMode:
      String(src.categoriesMode || '').trim().toLowerCase() === 'manual' ? 'manual' : 'auto',
    categorySlugs: normalizeIdList(src.categorySlugs),
    categoryLabels: normalizeSlugLabelMap(src.categoryLabels),
    showMiniToc: toBoolFlag(src.showMiniToc, true),
    miniTocTitle: String(src.miniTocTitle || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.miniTocTitle,
    showStickyCta: toBoolFlag(src.showStickyCta, true),
    stickyCtaTitle:
      String(src.stickyCtaTitle || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.stickyCtaTitle,
    stickyCtaDesc:
      String(src.stickyCtaDesc || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.stickyCtaDesc,
    stickyCtaBtnText:
      String(src.stickyCtaBtnText || '').trim() || DEFAULT_BLOG_SIDEBAR_CONFIG.stickyCtaBtnText,
    stickyCtaBtnUrl: String(src.stickyCtaBtnUrl || '').trim(),
    stickyCtaSecondaryText:
      src.stickyCtaSecondaryText !== undefined
        ? String(src.stickyCtaSecondaryText || '').trim()
        : DEFAULT_BLOG_SIDEBAR_CONFIG.stickyCtaSecondaryText,
    stickyCtaSecondaryUrl:
      src.stickyCtaSecondaryUrl !== undefined
        ? String(src.stickyCtaSecondaryUrl || '').trim()
        : DEFAULT_BLOG_SIDEBAR_CONFIG.stickyCtaSecondaryUrl,
  }
}

export function normalizePostSidebarOverride(post = {}) {
  const raw =
    post?.Sidebar_Override && typeof post.Sidebar_Override === 'object' ? post.Sidebar_Override : {}

  const layoutRaw = String(raw.layout || '').trim().toLowerCase()
  const layout = layoutRaw === 'show' || layoutRaw === 'hide' ? layoutRaw : 'global'

  const rawFeat = raw.featured && typeof raw.featured === 'object' ? raw.featured : {}
  const legacyFeatMode = normalizeSidebarFeaturedMode(post?.Sidebar_Featured_Mode)
  let featMode = normalizeSidebarBlockMode(rawFeat.mode)
  let featSource = String(rawFeat.source || '').trim().toLowerCase() === 'manual' ? 'manual' : 'auto'
  let featTitle = String(rawFeat.title || '').trim()
  let featPostIds = normalizeIdList(rawFeat.postIds)
  if (!rawFeat.mode && legacyFeatMode !== 'global') {
    if (legacyFeatMode === 'hidden') {
      featMode = 'hidden'
    } else {
      featMode = 'custom'
      featSource = legacyFeatMode === 'manual' ? 'manual' : 'auto'
      featTitle = featTitle || String(post?.Sidebar_Featured_Title || '').trim()
      if (!featPostIds.length) featPostIds = normalizeIdList(post?.Sidebar_Featured_Ids)
    }
  }
  const rawFeatMax = Number(rawFeat.maxCount)
  const featMaxCount =
    Number.isFinite(rawFeatMax) && rawFeatMax >= 1 && rawFeatMax <= 10 ? Math.round(rawFeatMax) : 0

  const rawShow = raw.showcase && typeof raw.showcase === 'object' ? raw.showcase : {}
  const showMode = normalizeSidebarBlockMode(rawShow.mode)
  const showSource =
    String(rawShow.source || '').trim().toLowerCase() === 'manual' ? 'manual' : 'auto'
  const rawShowMax = Number(rawShow.maxCount)
  const showMaxCount =
    Number.isFinite(rawShowMax) && rawShowMax >= 2 && rawShowMax <= 10 ? Math.round(rawShowMax) : 0

  const rawCat = raw.categories && typeof raw.categories === 'object' ? raw.categories : {}
  const rawToc = raw.miniToc && typeof raw.miniToc === 'object' ? raw.miniToc : {}
  const rawCta = raw.stickyCta && typeof raw.stickyCta === 'object' ? raw.stickyCta : {}

  return {
    layout,
    featured: {
      mode: featMode,
      title: featTitle,
      source: featSource,
      maxCount: featMaxCount,
      postIds: featPostIds,
    },
    showcase: {
      mode: showMode,
      title: String(rawShow.title || '').trim(),
      source: showSource,
      maxCount: showMaxCount,
      itemKeys: normalizeIdList(rawShow.itemKeys),
      ctaText: String(rawShow.ctaText || '').trim(),
      ctaSub: String(rawShow.ctaSub || '').trim(),
    },
    categories: {
      mode: normalizeSidebarBlockMode(rawCat.mode),
      title: String(rawCat.title || '').trim(),
      source: String(rawCat.source || '').trim().toLowerCase() === 'manual' ? 'manual' : 'auto',
      categorySlugs: normalizeIdList(rawCat.categorySlugs),
      customLabels: normalizeSlugLabelMap(rawCat.customLabels),
    },
    miniToc: {
      mode: normalizeSidebarBlockMode(rawToc.mode),
      title: String(rawToc.title || '').trim(),
    },
    stickyCta: {
      mode: normalizeSidebarBlockMode(rawCta.mode),
      title: String(rawCta.title || '').trim(),
      desc: String(rawCta.desc || '').trim(),
      btnText: String(rawCta.btnText || '').trim(),
      btnUrl: String(rawCta.btnUrl || '').trim(),
      secondaryText: String(rawCta.secondaryText || '').trim(),
      secondaryUrl: String(rawCta.secondaryUrl || '').trim(),
    },
  }
}

export function compactPostSidebarOverride(rawOverride = {}) {
  const norm = normalizePostSidebarOverride({ Sidebar_Override: rawOverride })
  const out = {}
  if (norm.layout !== 'global') out.layout = norm.layout
  if (norm.featured.mode !== 'global') {
    out.featured =
      norm.featured.mode === 'hidden'
        ? { mode: 'hidden' }
        : {
            mode: 'custom',
            ...(norm.featured.title ? { title: norm.featured.title } : {}),
            source: norm.featured.source,
            ...(norm.featured.maxCount ? { maxCount: norm.featured.maxCount } : {}),
            ...(norm.featured.source === 'manual' && norm.featured.postIds.length
              ? { postIds: norm.featured.postIds }
              : {}),
          }
  }
  if (norm.showcase.mode !== 'global') {
    out.showcase =
      norm.showcase.mode === 'hidden'
        ? { mode: 'hidden' }
        : {
            mode: 'custom',
            ...(norm.showcase.title ? { title: norm.showcase.title } : {}),
            source: norm.showcase.source,
            ...(norm.showcase.maxCount ? { maxCount: norm.showcase.maxCount } : {}),
            ...(norm.showcase.source === 'manual' && norm.showcase.itemKeys.length
              ? { itemKeys: norm.showcase.itemKeys }
              : {}),
            ...(norm.showcase.ctaText ? { ctaText: norm.showcase.ctaText } : {}),
            ...(norm.showcase.ctaSub ? { ctaSub: norm.showcase.ctaSub } : {}),
          }
  }
  if (norm.categories.mode !== 'global') {
    const hasCustomCatLabels = Object.keys(norm.categories.customLabels).length > 0
    out.categories =
      norm.categories.mode === 'hidden'
        ? { mode: 'hidden' }
        : {
            mode: 'custom',
            ...(norm.categories.title ? { title: norm.categories.title } : {}),
            ...(norm.categories.source === 'manual'
              ? { source: 'manual', categorySlugs: norm.categories.categorySlugs }
              : {}),
            ...(hasCustomCatLabels ? { customLabels: norm.categories.customLabels } : {}),
          }
  }
  if (norm.miniToc.mode !== 'global') {
    out.miniToc =
      norm.miniToc.mode === 'hidden'
        ? { mode: 'hidden' }
        : {
            mode: 'custom',
            ...(norm.miniToc.title ? { title: norm.miniToc.title } : {}),
          }
  }
  if (norm.stickyCta.mode !== 'global') {
    out.stickyCta =
      norm.stickyCta.mode === 'hidden'
        ? { mode: 'hidden' }
        : {
            mode: 'custom',
            ...(norm.stickyCta.title ? { title: norm.stickyCta.title } : {}),
            ...(norm.stickyCta.desc ? { desc: norm.stickyCta.desc } : {}),
            ...(norm.stickyCta.btnText ? { btnText: norm.stickyCta.btnText } : {}),
            ...(norm.stickyCta.btnUrl ? { btnUrl: norm.stickyCta.btnUrl } : {}),
            ...(norm.stickyCta.secondaryText ? { secondaryText: norm.stickyCta.secondaryText } : {}),
            ...(norm.stickyCta.secondaryUrl ? { secondaryUrl: norm.stickyCta.secondaryUrl } : {}),
          }
  }
  return out
}

export const DEFAULT_SITE_CONTACT = {
  brandName: 'DAKV88',
  fullName: 'Nguyễn Võ Đình Anh',
  roleTitle: 'Chuyên viên kinh doanh phần mềm KiotViet',
  companyName: 'CTCP KIOTVIET',
  siteUrl: '',
  phoneDisplay: '0933.511.334',
  phoneRaw: '0933511334',
  email: 'anh.nvd@gmail.com',
  address: 'Tòa nhà WASECO, số 10 Phổ Quang, phường 2, quận Tân Bình, TP.Hồ Chí Minh',
  workHours: '24/24',
  supportScope: 'Tư vấn lắp đặt toàn quốc - nước ngoài',
  trialLink: 'https://www.kiotviet.vn/?refcode=13563',
  priceNote: 'Chỉ từ 8K / ngày — Tặng Chữ ký số & Hóa đơn điện tử',
  mapEmbedUrl:
    'https://maps.google.com/maps?q=WASECO%20Building,%2010%20Ph%E1%BB%95%20Quang,%20T%C3%A2n%20B%C3%ACnh,%20TP.HCM&t=&z=16&ie=UTF8&iwloc=&output=embed',
  copyrightText: '© 2026 Nguyễn Võ Đình Anh - Chuyên viên kinh doanh KiotViet',
  disclaimerText: 'Sự thành công của bạn là mục tiêu của tôi.',
  logoPrimary: '/logo-dakv88.png',
  logoSecondary: '/logo-kiotviet.png',
  shareImage: '/sections/sec-1.jpg',
  seoHomeTitle: 'Phần Mềm Bán Hàng KiotViet – Tư Vấn & Dùng Thử | DAKV88',
  seoHomeDescription:
    'Nguyễn Võ Đình Anh (DAKV88) – Chuyên viên KiotViet hỗ trợ lắp đặt toàn quốc & nước ngoài, tặng Chữ ký số, Hóa đơn điện tử 24/24.',
  seoHomeKeywords:
    'kiotviet, phần mềm quản lý bán hàng kiotviet, dakv88, nguyễn võ đình anh kiotviet, dùng thử kiotviet, bảng giá kiotviet, hóa đơn điện tử kiotviet',
  blogSectionTitle: 'Blog & Cẩm Nang Kinh Doanh KiotViet',
  blogSectionDescription:
    'Chia sẻ kinh nghiệm vận hành cửa hàng, hướng dẫn sử dụng phần mềm KiotViet, đồng bộ sàn TMĐT, xuất hóa đơn điện tử và tối ưu doanh thu thực chiến từ DAKV88.',
  defaultAuthor: 'Nguyễn Võ Đình Anh (DAKV88)',
  defaultAuthorRole: 'Chuyên viên kinh doanh phần mềm quản lý bán hàng KiotViet',
  defaultAuthorBio:
    'Chuyên viên tư vấn và triển khai giải pháp quản lý bán hàng KiotViet cho hàng ngàn hộ kinh doanh bán lẻ, F&B, làm đẹp và lưu trú trong nước lẫn nước ngoài, hỗ trợ đồng bộ đa kênh, thuế và hóa đơn điện tử 24/24.',
  warrantyTitle: 'Bảo Hành & Hỗ Trợ Kỹ Thuật KiotViet 24/24 | DAKV88',
  warrantyDescription:
    'Chính sách bảo hành phần cứng POS chính hãng, bảo trì phần mềm KiotViet, hỗ trợ cài đặt từ xa 24/24, Chữ ký số & HĐĐT bởi DAKV88.',
  warrantyPolicyNote:
    'Cam kết hỗ trợ kỹ thuật phần mềm miễn phí 24/24 suốt quá trình sử dụng, bảo hành thiết bị phần cứng POS chính hãng theo tiêu chuẩn nhà sản xuất và hỗ trợ cài đặt từ xa qua UltraViewer/AnyDesk.',
  contactPageTitle: 'Liên Hệ Nguyễn Võ Đình Anh (DAKV88) – KiotViet 24/24',
  contactPageDescription:
    'Liên hệ chính chủ Nguyễn Võ Đình Anh (DAKV88) – Chuyên viên KiotViet. Hotline/Zalo 0933.511.334, WASECO Tân Bình TP.HCM, hỗ trợ 24/24.',
  socialLinks: DEFAULT_SOCIAL_LINKS,
  communities: DEFAULT_COMMUNITIES,
  blogSidebarConfig: DEFAULT_BLOG_SIDEBAR_CONFIG,
  updatedAt: 0,
}

export function cleanPhoneDigits(raw = '') {
  return String(raw || '').replace(/[^\d+]/g, '')
}

export function normalizeSocialList(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_SOCIAL_LINKS.map((x) => ({ ...x }))
  }
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const id = String(item.id || `social-${idx + 1}`).trim()
      const fallback = DEFAULT_SOCIAL_LINKS.find((d) => d.id === id)
      return {
        id,
        name: String(item.name || fallback?.name || 'Kênh liên hệ').trim(),
        info: String(item.info || '').trim(),
        link: String(item.link || '').trim(),
        color: String(item.color || fallback?.color || '#0050B3').trim(),
        iconUrl: String(item.iconUrl || fallback?.iconUrl || `/social/${id}-icon.png`).trim(),
        qrUrl: String(item.qrUrl || fallback?.qrUrl || `/social/${id}-qr.png`).trim(),
        extraRound: Boolean(item.extraRound ?? fallback?.extraRound ?? false),
        enabled: item.enabled !== false,
      }
    })
}

export function normalizeCommunityUrl(raw = '') {
  const clean = String(raw || '').trim()
  if (!clean) return ''
  return clean.replace(/^https?:\/\/(?:web|m)\.facebook\.com\b/i, 'https://www.facebook.com')
}

export function normalizeCommunityList(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_COMMUNITIES.map((x) => ({ ...x }))
  }
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const id = String(item.id || `comm-${idx + 1}`).trim()
      const fallback = DEFAULT_COMMUNITIES.find((d) => d.id === id)
      const rawUrl = normalizeCommunityUrl(item.url || '')
      const normalizedUrl =
        /^https?:\/\/demo\.nguyentrungba\.com\b/i.test(rawUrl) && fallback?.url
          ? fallback.url
          : rawUrl
      return {
        id,
        title: String(item.title || fallback?.title || 'Cộng đồng').trim(),
        desc: String(item.desc || '').trim(),
        url: normalizedUrl,
        imageUrl: String(item.imageUrl || fallback?.imageUrl || `/community/${id}.jpg`).trim(),
        enabled: item.enabled !== false,
        includeInSameAs:
          item.includeInSameAs !== undefined
            ? Boolean(item.includeInSameAs)
            : !/demo\.|localhost/i.test(normalizedUrl),
      }
    })
}

export function normalizeSiteContact(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const phoneDisplay = String(src.phoneDisplay || DEFAULT_SITE_CONTACT.phoneDisplay).trim()
  const phoneRaw =
    cleanPhoneDigits(src.phoneRaw || phoneDisplay) || DEFAULT_SITE_CONTACT.phoneRaw
  const siteUrl = String(src.siteUrl || '')
    .trim()
    .replace(/\/+$/, '')

  return {
    brandName: String(src.brandName || DEFAULT_SITE_CONTACT.brandName).trim(),
    fullName: String(src.fullName || DEFAULT_SITE_CONTACT.fullName).trim(),
    roleTitle: String(src.roleTitle || DEFAULT_SITE_CONTACT.roleTitle).trim(),
    companyName: String(src.companyName || DEFAULT_SITE_CONTACT.companyName).trim(),
    siteUrl,
    phoneDisplay,
    phoneRaw,
    email: String(src.email || DEFAULT_SITE_CONTACT.email).trim(),
    address: String(src.address || DEFAULT_SITE_CONTACT.address).trim(),
    workHours: String(src.workHours || DEFAULT_SITE_CONTACT.workHours).trim(),
    supportScope: String(src.supportScope || DEFAULT_SITE_CONTACT.supportScope).trim(),
    trialLink: String(src.trialLink || DEFAULT_SITE_CONTACT.trialLink).trim(),
    priceNote: String(src.priceNote || DEFAULT_SITE_CONTACT.priceNote).trim(),
    mapEmbedUrl: String(src.mapEmbedUrl || DEFAULT_SITE_CONTACT.mapEmbedUrl).trim(),
    copyrightText: String(src.copyrightText || DEFAULT_SITE_CONTACT.copyrightText).trim(),
    disclaimerText: String(src.disclaimerText || DEFAULT_SITE_CONTACT.disclaimerText).trim(),
    logoPrimary: String(src.logoPrimary || DEFAULT_SITE_CONTACT.logoPrimary).trim(),
    logoSecondary: String(src.logoSecondary || DEFAULT_SITE_CONTACT.logoSecondary).trim(),
    shareImage: String(src.shareImage || DEFAULT_SITE_CONTACT.shareImage).trim(),
    seoHomeTitle: String(src.seoHomeTitle || DEFAULT_SITE_CONTACT.seoHomeTitle).trim(),
    seoHomeDescription: String(
      src.seoHomeDescription || DEFAULT_SITE_CONTACT.seoHomeDescription,
    ).trim(),
    seoHomeKeywords: String(src.seoHomeKeywords || DEFAULT_SITE_CONTACT.seoHomeKeywords).trim(),
    blogSectionTitle: String(src.blogSectionTitle || DEFAULT_SITE_CONTACT.blogSectionTitle).trim(),
    blogSectionDescription: String(
      src.blogSectionDescription || DEFAULT_SITE_CONTACT.blogSectionDescription,
    ).trim(),
    defaultAuthor: String(src.defaultAuthor || DEFAULT_SITE_CONTACT.defaultAuthor).trim(),
    defaultAuthorRole: String(src.defaultAuthorRole || DEFAULT_SITE_CONTACT.defaultAuthorRole).trim(),
    defaultAuthorBio: String(src.defaultAuthorBio || DEFAULT_SITE_CONTACT.defaultAuthorBio).trim(),
    warrantyTitle: String(src.warrantyTitle || DEFAULT_SITE_CONTACT.warrantyTitle).trim(),
    warrantyDescription: String(src.warrantyDescription || DEFAULT_SITE_CONTACT.warrantyDescription).trim(),
    warrantyPolicyNote: String(src.warrantyPolicyNote || DEFAULT_SITE_CONTACT.warrantyPolicyNote).trim(),
    contactPageTitle: String(src.contactPageTitle || DEFAULT_SITE_CONTACT.contactPageTitle).trim(),
    contactPageDescription: String(
      src.contactPageDescription || DEFAULT_SITE_CONTACT.contactPageDescription,
    ).trim(),
    socialLinks: normalizeSocialList(src.socialLinks),
    communities: normalizeCommunityList(src.communities),
    blogSidebarConfig: normalizeBlogSidebarConfig(src.blogSidebarConfig),
    updatedAt: Number(src.updatedAt || 0) || 0,
  }
}

export function resolveSiteOrigin(siteContact, fallbackOrigin = 'https://dakv88.site') {
  const configured = String(siteContact?.siteUrl || '')
    .trim()
    .replace(/\/+$/, '')
  if (/^https?:\/\//i.test(configured)) return configured
  return String(fallbackOrigin || 'https://dakv88.site').replace(/\/+$/, '')
}
