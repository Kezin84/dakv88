import {
  DEFAULT_SITE_CONTACT,
  normalizeSiteContact,
  resolveSiteOrigin,
} from '../src/utils/siteDefaults.js'
import {
  escapeHtml,
  buildAutoExcerpt,
  fitSeoTitle,
  fitSeoDescription,
  normalizeBlogCategory,
  normalizeBlogPost,
  compareBlogPosts,
  isPostPubliclyVisible,
  renderBlogArticleHtml,
  resolveEffectiveBlogSidebar,
  resolveSidebarBlogCategories,
  buildHomeJsonLd,
  buildBlogJsonLd,
  buildBlogListJsonLd,
  buildBlogCategoryJsonLd,
  buildWarrantyJsonLd,
  buildContactPageJsonLd,
  buildPricingJsonLd,
  buildIndustriesJsonLd,
  buildFeedJsonLd,
  buildFeedPostJsonLd,
  toRobotsMetaContent,
  toAbsoluteUrl,
} from '../src/utils/blogSeo.js'
import {
  KIOTVIET_INDUSTRIES,
  KIOTVIET_PRICING_TABS,
  PRICING_FAQS,
  INDUSTRIES_FAQS,
} from '../src/utils/kiotvietCatalog.js'
import { handleCloudinarySignRequest } from './cloudinarySign.js'

const FIREBASE_RTDB_BASE =
  'https://dakv88-8fd48-default-rtdb.asia-southeast1.firebasedatabase.app'
const CACHE_TTL_MS = 60 * 1000

let cachedBundle = null
let cachedAt = 0

async function safeFetchFirebase(nodePath) {
  try {
    const res = await fetch(`${FIREBASE_RTDB_BASE}/${nodePath}.json`, {
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

async function getLiveSiteBundle(forceRefresh = false) {
  const now = Date.now()
  if (!forceRefresh && cachedBundle && now - cachedAt < CACHE_TTL_MS) {
    return cachedBundle
  }

  const [rawContact, rawCats, rawPosts, rawFeeds] = await Promise.all([
    safeFetchFirebase('site_contact'),
    safeFetchFirebase('blog_categories'),
    safeFetchFirebase('blog_posts'),
    safeFetchFirebase('feed_posts'),
  ])

  const siteContact = normalizeSiteContact(rawContact || DEFAULT_SITE_CONTACT)
  const categories =
    rawCats && typeof rawCats === 'object'
      ? Object.entries(rawCats)
          .map(([key, val]) => normalizeBlogCategory({ ...val, _key: key }))
          .filter((c) => c.ID || c.Name)
          .sort((a, b) => (a.Order || 999) - (b.Order || 999))
      : []

  const posts =
    rawPosts && typeof rawPosts === 'object'
      ? Object.entries(rawPosts)
          .map(([key, val]) => normalizeBlogPost({ ...val, _key: key }, siteContact))
          .filter(isPostPubliclyVisible)
          .sort(compareBlogPosts)
      : []

  const feedPosts =
    rawFeeds && typeof rawFeeds === 'object'
      ? Object.values(rawFeeds)
          .filter((p) => p && p.Active !== false && String(p.ID || '').trim())
          .sort((a, b) => {
            if (Boolean(a.Pinned) !== Boolean(b.Pinned)) return a.Pinned ? -1 : 1
            return (Number(b.Created_at) || 0) - (Number(a.Created_at) || 0)
          })
      : []

  cachedBundle = { siteContact, categories, posts, feedPosts }
  cachedAt = now
  return cachedBundle
}

function escapeXml(raw = '') {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function formatXmlDate(ts) {
  const d = ts ? new Date(ts) : new Date()
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10)
  return d.toISOString().slice(0, 10)
}

function buildUrlsetXmlResponse(urls = []) {
  const body = urls
    .map((u) => {
      const imgs = (u.images || [])
        .filter((img) => img?.loc && /^https?:\/\//i.test(img.loc))
        .map(
          (img) =>
            `    <image:image>\n` +
            `      <image:loc>${escapeXml(img.loc)}</image:loc>\n` +
            (img.title ? `      <image:title>${escapeXml(img.title)}</image:title>\n` : '') +
            `    </image:image>`,
        )
        .join('\n')

      return (
        `  <url>\n` +
        `    <loc>${escapeXml(u.loc)}</loc>\n` +
        (u.lastmod ? `    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n` : '') +
        (u.changefreq ? `    <changefreq>${escapeXml(u.changefreq)}</changefreq>\n` : '') +
        (u.priority ? `    <priority>${escapeXml(u.priority)}</priority>\n` : '') +
        (imgs ? `${imgs}\n` : '') +
        `  </url>`
      )
    })
    .join('\n')

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    `${body}\n` +
    `</urlset>\n`

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=180, stale-while-revalidate=600',
    },
  })
}

function buildSitemapIndexResponse(origin) {
  const today = formatXmlDate(Date.now())
  const children = [
    `${origin}/page-sitemap.xml`,
    `${origin}/category-sitemap.xml`,
    `${origin}/post-sitemap.xml`,
    `${origin}/feed-sitemap.xml`,
  ]
  const body = children
    .map(
      (loc) =>
        `  <sitemap>\n` +
        `    <loc>${escapeXml(loc)}</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `  </sitemap>`,
    )
    .join('\n')

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${body}\n` +
    `</sitemapindex>\n`

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=180, stale-while-revalidate=600',
    },
  })
}

function buildPageSitemapResponse(siteContact, origin) {
  const today = formatXmlDate(Date.now())
  return buildUrlsetXmlResponse([
    {
      loc: `${origin}/`,
      lastmod: formatXmlDate(siteContact.updatedAt || Date.now()),
      changefreq: 'weekly',
      priority: '1.0',
      images: [
        {
          loc: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
          title: siteContact.seoHomeTitle,
        },
      ],
    },
    {
      loc: `${origin}/nganh-hang`,
      lastmod: formatXmlDate(siteContact.updatedAt || Date.now()),
      changefreq: 'monthly',
      priority: '0.9',
    },
    {
      loc: `${origin}/phi-dich-vu`,
      lastmod: formatXmlDate(siteContact.updatedAt || Date.now()),
      changefreq: 'weekly',
      priority: '0.9',
    },
    {
      loc: `${origin}/bao-hanh`,
      lastmod: formatXmlDate(siteContact.updatedAt || Date.now()),
      changefreq: 'monthly',
      priority: '0.85',
    },
    {
      loc: `${origin}/lien-he`,
      lastmod: formatXmlDate(siteContact.updatedAt || Date.now()),
      changefreq: 'monthly',
      priority: '0.85',
    },
    {
      loc: `${origin}/bang-tin`,
      lastmod: today,
      changefreq: 'daily',
      priority: '0.85',
    },
    {
      loc: `${origin}/blog`,
      lastmod: today,
      changefreq: 'daily',
      priority: '0.9',
    },
  ])
}

function buildCategorySitemapResponse(posts, origin) {
  const today = formatXmlDate(Date.now())
  const usedSlugs = new Set()
  for (const p of posts) {
    if (String(p.Robots || '').toLowerCase().includes('noindex')) continue
    if (p.Category_Slug) usedSlugs.add(p.Category_Slug)
  }
  const urls = [...usedSlugs].map((slug) => ({
    loc: `${origin}/blog/danh-muc/${encodeURIComponent(slug)}`,
    lastmod: today,
    changefreq: 'weekly',
    priority: '0.8',
  }))
  return buildUrlsetXmlResponse(urls)
}

function buildPostSitemapResponse(posts, origin) {
  const urls = posts
    .filter((p) => !String(p.Robots || '').toLowerCase().includes('noindex'))
    .map((p) => ({
      loc: `${origin}/blog/${encodeURIComponent(p.Slug)}`,
      lastmod: formatXmlDate(p.Updated_at || p.Published_at || p.Created_at),
      changefreq: 'weekly',
      priority: '0.8',
      images: p.Featured_Image
        ? [
            {
              loc: toAbsoluteUrl(p.Featured_Image, origin),
              title: p.Featured_Alt || p.Title,
            },
          ]
        : [],
    }))
  return buildUrlsetXmlResponse(urls)
}

function buildFeedSitemapResponse(feedPosts, origin) {
  const today = formatXmlDate(Date.now())
  const urls = [
    {
      loc: `${origin}/bang-tin`,
      lastmod: today,
      changefreq: 'daily',
      priority: '0.85',
    },
  ]
  for (const item of (feedPosts || []).slice(0, 200)) {
    const id = String(item.ID || '').trim()
    if (!id) continue
    const imgs = Array.isArray(item.Images)
      ? item.Images.filter((u) => /^https?:\/\//i.test(String(u || '').trim())).slice(0, 3)
      : []
    urls.push({
      loc: `${origin}/bang-tin/${encodeURIComponent(id)}`,
      lastmod: formatXmlDate(item.Updated_at || item.Created_at),
      changefreq: 'weekly',
      priority: '0.7',
      images: imgs.map((loc) => ({
        loc,
        title: String(item.Title || item.Customer_Name || 'Ảnh hỗ trợ khách hàng KiotViet'),
      })),
    })
  }
  return buildUrlsetXmlResponse(urls)
}

function buildRobotsTxtResponse(origin) {
  const aiBots = [
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'PerplexityBot',
    'Perplexity-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'anthropic-ai',
    'Google-Extended',
    'Applebot-Extended',
    'Meta-ExternalAgent',
    'Amazonbot',
  ]
  const commonDisallow = [
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /login',
    'Disallow: /api/',
    'Disallow: /blog?q=*',
    'Disallow: /blog?cat=*',
  ]
  const lines = [
    `# DAKV88 — KiotViet (${origin}) — SEO, GEO & AEO Crawling Rules`,
    `# AI Knowledge Bases: ${origin}/llms.txt & ${origin}/llms-full.txt`,
    '',
  ]
  for (const bot of aiBots) {
    lines.push(`User-agent: ${bot}`, ...commonDisallow, '')
  }
  lines.push('User-agent: *', ...commonDisallow, '', `Sitemap: ${origin}/sitemap_index.xml`, '')

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
    },
  })
}

function buildDynamicLlmsTxtResponse(siteContact, categories, posts, origin, { full = false } = {}) {
  const updatedIso = new Date().toISOString().slice(0, 10)
  const indexablePosts = posts.filter(
    (p) => !String(p.Robots || '').toLowerCase().includes('noindex'),
  )
  const activeSocials = (siteContact.socialLinks || []).filter((s) => s.enabled !== false)
  const activeComms = (siteContact.communities || []).filter((c) => c.enabled !== false)

  const lines = []
  lines.push(
    `# ${siteContact.brandName} — ${siteContact.fullName}${full ? ' (Full AI Knowledge Base)' : ''}`,
  )
  lines.push('')
  lines.push(
    `> ${siteContact.fullName} (${siteContact.brandName}, website chính thức: ${origin}) là ${siteContact.roleTitle} tại ${siteContact.companyName}. Hỗ trợ tư vấn, đăng ký dùng thử miễn phí và lắp đặt phần mềm quản lý bán hàng KiotViet cho hộ kinh doanh bán lẻ, F&B, làm đẹp và lưu trú (${siteContact.supportScope}, hỗ trợ ${siteContact.workHours}). ${siteContact.priceNote}.`,
  )
  lines.push('>')
  lines.push(
    `> English summary: ${siteContact.fullName} (${siteContact.brandName}) is an official KiotViet POS & Retail Management Software consultant (${siteContact.companyName}) based in Ho Chi Minh City, Vietnam, providing 24/7 consultation, free trial onboarding, omnichannel e-commerce sync (Shopee, Lazada, TikTok Shop), and e-invoice / digital signature setup nationwide and internationally.`,
  )
  lines.push('')
  lines.push('## Hồ sơ định danh chính thức (Official Entity Profile / NAP)')
  lines.push('')
  lines.push(`- **Thương hiệu / Brand:** ${siteContact.brandName} — ${siteContact.fullName}`)
  lines.push(`- **Chức danh / Role:** ${siteContact.roleTitle} (${siteContact.companyName})`)
  lines.push(`- **Website chính thức:** ${origin}`)
  lines.push(`- **Hotline / Zalo:** ${siteContact.phoneDisplay}`)
  lines.push(`- **Email:** ${siteContact.email}`)
  lines.push(`- **Địa chỉ văn phòng:** ${siteContact.address}`)
  lines.push(`- **Thời gian hỗ trợ:** ${siteContact.workHours} (${siteContact.supportScope})`)
  lines.push(`- **Link đăng ký dùng thử KiotViet miễn phí:** ${siteContact.trialLink}`)
  lines.push(`- **Ưu đãi nổi bật:** ${siteContact.priceNote}`)
  lines.push(`- **Cập nhật tự động:** ${updatedIso}`)
  lines.push('')

  if (activeSocials.length) {
    lines.push('## Kênh liên hệ & Mạng xã hội chính chủ (Verified Channels)')
    lines.push('')
    for (const s of activeSocials) {
      lines.push(
        s.link ? `- **${s.name}:** ${s.info} (${s.link})` : `- **${s.name}:** ${s.info}`,
      )
    }
    lines.push('')
  }

  lines.push('## Trang cốt lõi (Core Pages)')
  lines.push('')
  lines.push(`- [Trang chủ & Tư vấn KiotViet](${origin}/): ${siteContact.seoHomeDescription}`)
  lines.push(`- [Ngành hàng KiotViet (4 nhóm / 32 lĩnh vực)](${origin}/nganh-hang): Giải pháp chuyên biệt cho Bán lẻ, Ăn uống F&B, Sức khỏe – Làm đẹp và Khách sạn – Lưu trú.`)
  lines.push(`- [Bảng Phí dịch vụ KiotViet chính thức](${origin}/phi-dich-vu): Gói Hỗ trợ từ 220.000đ – 270.000đ/tháng, Chuyên nghiệp 330.000đ – 490.000đ/tháng, Cao cấp 490.000đ – 990.000đ/tháng (miễn phí 5.000–50.000 HĐĐT/năm, Chữ ký số & Kế toán).`)
  lines.push(`- [Chính sách Bảo hành & Hỗ trợ kỹ thuật 24/24](${origin}/bao-hanh): ${siteContact.warrantyDescription}`)
  lines.push(`- [Bảng tin, Ảnh hỗ trợ & Feedback khách hàng](${origin}/bang-tin): Hình ảnh bàn giao, lắp đặt thực tế và đánh giá khách hàng sử dụng KiotViet.`)
  lines.push(`- [Liên hệ chính chủ & 14 kênh xác minh](${origin}/lien-he): ${siteContact.contactPageDescription}`)
  lines.push(`- [Blog & Cẩm nang KiotViet](${origin}/blog): ${siteContact.blogSectionDescription}`)
  if (!full) {
    lines.push(
      `- [Full AI Knowledge Base (llms-full.txt)](${origin}/llms-full.txt): Bản đầy đủ FAQ, giải pháp theo ngành hàng và tóm tắt toàn bộ bài viết Blog.`,
    )
  }
  lines.push('')

  if (categories.length) {
    lines.push('## Chuyên mục Blog (Silo Categories)')
    lines.push('')
    for (const c of categories) {
      lines.push(
        `- [${c.Name}](${origin}/blog/danh-muc/${encodeURIComponent(c.Slug)}): ${c.Description || ''}`,
      )
    }
    lines.push('')
  }

  if (full) {
    lines.push('## Giải pháp phần mềm KiotViet tư vấn bởi DAKV88')
    lines.push('')
    lines.push(
      '- **Ngành hàng hỗ trợ:** Bán buôn – Bán lẻ, Ăn uống – Giải trí (F&B), Sức khỏe – Làm đẹp (Spa/Salon), Khách sạn – Nhà nghỉ.',
    )
    lines.push(
      '- **Thiết bị tương thích:** Máy POS chuyên dụng, Điện thoại iOS/Android, Máy tính/Laptop đồng bộ thời gian thực.',
    )
    lines.push(
      '- **Đồng bộ đa kênh:** Website bán hàng chuẩn SEO, sàn TMĐT (Shopee, Lazada, TikTok Shop, Tiki), hội thoại mạng xã hội (Facebook, Zalo, Zalo OA, Instagram).',
    )
    lines.push(
      '- **Thuế & Kế toán:** Quản lý doanh thu/lợi nhuận, xuất báo cáo thuế, hỗ trợ tặng kèm Chữ ký số & Hóa đơn điện tử (HDDT) khi đăng ký.',
    )
    lines.push('')

    if (activeComms.length) {
      lines.push('## Cộng đồng hỗ trợ chính thức')
      lines.push('')
      for (const cm of activeComms) {
        lines.push(`- [${cm.title}](${cm.url}): ${cm.desc}`)
      }
      lines.push('')
    }

    lines.push('## Câu hỏi thường gặp (AI Citation FAQ)')
    lines.push('')
    lines.push('### 1. Làm sao đăng ký dùng thử phần mềm quản lý bán hàng KiotViet miễn phí?')
    lines.push(
      `Khách hàng có thể đăng ký trực tiếp qua liên kết chính thức ${siteContact.trialLink} hoặc liên hệ hotline/Zalo ${siteContact.phoneDisplay} gặp ${siteContact.fullName} (${siteContact.brandName}) để được hỗ trợ khởi tạo và hướng dẫn miễn phí 24/24.`,
    )
    lines.push('')
    lines.push('### 2. Chi phí phần mềm KiotViet khoảng bao nhiêu mỗi ngày?')
    lines.push(
      `KiotViet có các gói linh hoạt phù hợp từ hộ kinh doanh nhỏ đến chuỗi cửa hàng lớn (${siteContact.priceNote}). Liên hệ ${siteContact.phoneDisplay} để nhận báo giá theo đúng ngành hàng.`,
    )
    lines.push('')
    lines.push('### 3. KiotViet có hỗ trợ khách hàng ở nước ngoài và đồng bộ sàn TMĐT không?')
    lines.push(
      `Có. ${siteContact.brandName} hỗ trợ tư vấn, cài đặt từ xa toàn quốc và nước ngoài, đồng bộ tồn kho/đơn hàng Shopee, Lazada, TikTok Shop, Facebook và Zalo về một màn hình duy nhất.`,
    )
    lines.push('')
  }

  if (indexablePosts.length) {
    lines.push(`## Bài viết Blog đã xuất bản (${indexablePosts.length} bài)`)
    lines.push('')
    for (const p of indexablePosts.slice(0, full ? 200 : 100)) {
      const href = `${origin}/blog/${encodeURIComponent(p.Slug)}`
      const desc = full
        ? p.Excerpt || p.SEO_Description || buildAutoExcerpt(p.Content_HTML, 160)
        : ''
      lines.push(desc ? `- [${p.Title}](${href}): ${desc}` : `- [${p.Title}](${href})`)
    }
    lines.push('')
  }

  lines.push('## Tài nguyên kỹ thuật cho công cụ tìm kiếm & AI')
  lines.push('')
  lines.push(`- [LLMs.txt](${origin}/llms.txt)`)
  lines.push(`- [LLMs-full.txt](${origin}/llms-full.txt)`)
  lines.push(`- [Sitemap Index](${origin}/sitemap_index.xml)`)
  lines.push(`- [Robots.txt](${origin}/robots.txt)`)

  return new Response(lines.join('\n') + '\n', {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

function buildFeedSsrBody(siteContact, feedPosts, origin, focused = null) {
  const list = focused ? [focused] : (feedPosts || []).slice(0, 40)
  const items = list
    .map((p) => {
      const title = p.Title || p.Customer_Name || 'Cập nhật hỗ trợ & Feedback khách hàng'
      const img = Array.isArray(p.Images) && p.Images[0]
        ? `<img src="${escapeHtml(toAbsoluteUrl(p.Images[0], origin))}" alt="${escapeHtml(title)}" />`
        : ''
      return (
        `<article>` +
        `<h2><a href="${escapeHtml(`${origin}/bang-tin/${encodeURIComponent(p.ID)}`)}">${escapeHtml(title)}</a></h2>` +
        (p.Content ? `<p>${escapeHtml(p.Content)}</p>` : '') +
        img +
        `</article>`
      )
    })
    .join('')

  return (
    `<div class="seo-ssr-shell"><main>` +
    `<nav><a href="${escapeHtml(`${origin}/`)}">${escapeHtml(siteContact.brandName)}</a> / <a href="${escapeHtml(`${origin}/bang-tin`)}">Bảng tin &amp; Feedback</a></nav>` +
    `<h1>${escapeHtml(focused?.Title || `Bảng Tin, Ảnh Hỗ Trợ & Feedback Khách Hàng ${siteContact.brandName}`)}</h1>` +
    `<p>Cập nhật hình ảnh lắp đặt KiotViet thực tế, feedback từ chủ shop và thông báo ưu đãi mới nhất từ ${escapeHtml(siteContact.fullName)}.</p>` +
    items +
    `</main></div>`
  )
}

function buildPricingSsrBody(siteContact, origin) {
  const sections = KIOTVIET_PRICING_TABS.map((tab) => {
    const planItems = tab.plans
      .map(
        (p) =>
          `<li><strong>${escapeHtml(p.name)} — ${escapeHtml(p.price)}/tháng</strong> (${escapeHtml(p.unit)}): ${escapeHtml(p.desc)}</li>`,
      )
      .join('')
    return `<section><h2>${escapeHtml(tab.heading)}</h2><p>${escapeHtml(tab.note)}</p><ul>${planItems}</ul></section>`
  }).join('')

  const faqHtml = PRICING_FAQS.map(
    (f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`,
  ).join('')

  return (
    `<div class="seo-ssr-shell"><main>` +
    `<nav><a href="${escapeHtml(`${origin}/`)}">${escapeHtml(siteContact.brandName)}</a> / <span>Phí dịch vụ KiotViet</span></nav>` +
    `<h1>Bảng Phí Dịch Vụ Phần Mềm Quản Lý Bán Hàng KiotViet Chính Thức</h1>` +
    `<p>Chỉ từ 8.000đ/ngày — Tặng kèm miễn phí 5.000 – 50.000 Hóa đơn điện tử/năm, Chữ ký số và Phần mềm kế toán hộ kinh doanh cho tất cả các gói.</p>` +
    sections +
    `<p><a href="${escapeHtml(siteContact.trialLink)}">Đăng ký dùng thử KiotViet miễn phí</a> | Hotline tư vấn: <strong>${escapeHtml(siteContact.phoneDisplay)}</strong></p>` +
    `<section><h2>Câu hỏi thường gặp về phí dịch vụ KiotViet</h2>${faqHtml}</section>` +
    `</main></div>`
  )
}

function buildIndustriesSsrBody(siteContact, origin) {
  const sections = KIOTVIET_INDUSTRIES.map((g) => {
    const subs = g.subIndustries.map((s) => escapeHtml(s.name)).join(', ')
    const hls = g.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')
    return `<section><h2>${escapeHtml(g.title)}</h2><p>${escapeHtml(g.summary)}</p><p><strong>Các lĩnh vực hỗ trợ:</strong> ${subs}.</p><ul>${hls}</ul></section>`
  }).join('')

  const faqHtml = INDUSTRIES_FAQS.map(
    (f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`,
  ).join('')

  return (
    `<div class="seo-ssr-shell"><main>` +
    `<nav><a href="${escapeHtml(`${origin}/`)}">${escapeHtml(siteContact.brandName)}</a> / <span>Ngành hàng KiotViet</span></nav>` +
    `<h1>Giải Pháp Phần Mềm Quản Lý Bán Hàng KiotViet Theo Ngành Hàng</h1>` +
    `<p>Hệ thống 4 nhóm ngành hàng lớn gồm 32 lĩnh vực chuyên sâu, tư vấn &amp; hỗ trợ lắp đặt 24/24 bởi ${escapeHtml(siteContact.fullName)} (${escapeHtml(siteContact.brandName)}).</p>` +
    sections +
    `<p><a href="${escapeHtml(`${origin}/phi-dich-vu`)}">Xem bảng phí dịch vụ KiotViet</a> | <a href="${escapeHtml(siteContact.trialLink)}">Đăng ký dùng thử miễn phí</a></p>` +
    `<section><h2>Câu hỏi thường gặp về ngành hàng KiotViet</h2>${faqHtml}</section>` +
    `</main></div>`
  )
}

function buildWarrantySsrBody(siteContact, faqs, origin) {
  const faqHtml = faqs
    .map((f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`)
    .join('')

  return (
    `<div class="seo-ssr-shell"><main>` +
    `<nav><a href="${escapeHtml(`${origin}/`)}">${escapeHtml(siteContact.brandName)}</a> / <span>Bảo hành &amp; Hỗ trợ</span></nav>` +
    `<h1>Chính Sách Bảo Hành &amp; Hỗ Trợ Kỹ Thuật KiotViet Tại ${escapeHtml(siteContact.brandName)}</h1>` +
    `<p>${escapeHtml(siteContact.warrantyPolicyNote)}</p>` +
    `<h2>Phạm vi bảo hành &amp; hỗ trợ chính thức</h2>` +
    `<ul>` +
    `<li><strong>Phần mềm &amp; dữ liệu đám mây KiotViet:</strong> Cập nhật tính năng miễn phí suốt quá trình sử dụng, sao lưu dữ liệu đám mây an toàn, hỗ trợ từ xa ${escapeHtml(siteContact.workHours)}.</li>` +
    `<li><strong>Thiết bị phần cứng POS chính hãng:</strong> Máy POS, máy in hóa đơn nhiệt, máy in tem mã vạch, máy quét, két đựng tiền bảo hành theo tiêu chuẩn nhà sản xuất.</li>` +
    `<li><strong>Hóa đơn điện tử &amp; Chữ ký số:</strong> Hỗ trợ khởi tạo, kết nối cơ quan thuế và xử lý sự cố kỹ thuật.</li>` +
    `<li><strong>Đồng bộ đa kênh:</strong> Hỗ trợ xử lý kết nối Shopee, Lazada, TikTok Shop, Facebook, Zalo từ xa toàn quốc và nước ngoài.</li>` +
    `</ul>` +
    `<p>Hotline kỹ thuật: <strong>${escapeHtml(siteContact.phoneDisplay)}</strong> | <a href="${escapeHtml(`${origin}/lien-he`)}">Xem tất cả kênh liên hệ chính chủ</a></p>` +
    `<section><h2>Câu hỏi thường gặp về bảo hành</h2>${faqHtml}</section>` +
    `</main></div>`
  )
}

function buildContactSsrBody(siteContact, faqs, origin) {
  const socials = (siteContact.socialLinks || [])
    .filter((s) => s.enabled !== false)
    .map((s) =>
      s.link
        ? `<li><a href="${escapeHtml(s.link)}">${escapeHtml(s.name)}: ${escapeHtml(s.info)}</a></li>`
        : `<li>${escapeHtml(s.name)}: ${escapeHtml(s.info)}</li>`,
    )
    .join('')

  const faqHtml = faqs
    .map((f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`)
    .join('')

  return (
    `<div class="seo-ssr-shell"><main>` +
    `<nav><a href="${escapeHtml(`${origin}/`)}">${escapeHtml(siteContact.brandName)}</a> / <span>Liên hệ chính chủ</span></nav>` +
    `<h1>Liên Hệ ${escapeHtml(siteContact.fullName)} (${escapeHtml(siteContact.brandName)}) — Tư Vấn KiotViet ${escapeHtml(siteContact.workHours)}</h1>` +
    `<p>${escapeHtml(siteContact.contactPageDescription)}</p>` +
    `<h2>Thông tin liên hệ chính thức (Entity NAP)</h2>` +
    `<ul>` +
    `<li><strong>Chuyên viên:</strong> ${escapeHtml(siteContact.fullName)} (${escapeHtml(siteContact.brandName)}) — ${escapeHtml(siteContact.roleTitle)} (${escapeHtml(siteContact.companyName)})</li>` +
    `<li><strong>Hotline / Zalo:</strong> ${escapeHtml(siteContact.phoneDisplay)}</li>` +
    `<li><strong>Email:</strong> ${escapeHtml(siteContact.email)}</li>` +
    `<li><strong>Địa chỉ:</strong> ${escapeHtml(siteContact.address)}</li>` +
    `<li><strong>Thời gian làm việc:</strong> ${escapeHtml(siteContact.workHours)} (${escapeHtml(siteContact.supportScope)})</li>` +
    `<li><strong>Link dùng thử KiotViet miễn phí:</strong> <a href="${escapeHtml(siteContact.trialLink)}">${escapeHtml(siteContact.trialLink)}</a></li>` +
    `</ul>` +
    (socials ? `<h2>Kênh Mạng xã hội chính chủ</h2><ul>${socials}</ul>` : '') +
    `<section><h2>Câu hỏi thường gặp khi liên hệ</h2>${faqHtml}</section>` +
    `</main></div>`
  )
}

function buildHomeSsrBody(siteContact, posts, origin) {
  const socials = (siteContact.socialLinks || [])
    .filter((s) => s.enabled !== false)
    .map((s) =>
      s.link
        ? `<li><a href="${escapeHtml(s.link)}">${escapeHtml(s.name)}: ${escapeHtml(s.info)}</a></li>`
        : `<li>${escapeHtml(s.name)}: ${escapeHtml(s.info)}</li>`,
    )
    .join('')

  const recentBlog = posts
    .slice(0, 6)
    .map(
      (p) =>
        `<li><a href="${escapeHtml(`${origin}/blog/${encodeURIComponent(p.Slug)}`)}"><strong>${escapeHtml(p.Title)}</strong></a></li>`,
    )
    .join('')

  return (
    `<div class="seo-ssr-shell"><main>` +
    `<h1>${escapeHtml(siteContact.fullName)} — ${escapeHtml(siteContact.roleTitle)}</h1>` +
    `<p>${escapeHtml(siteContact.seoHomeDescription)}</p>` +
    `<h2>Giải pháp phần mềm quản lý bán hàng KiotViet</h2>` +
    `<ul>` +
    `<li>Bán buôn, Bán lẻ · Ăn uống, Giải trí · Sức khỏe, Làm đẹp · Khách sạn, Nhà nghỉ.</li>` +
    `<li>Hoạt động trên Máy POS, Điện thoại iOS/Android, Máy tính/Laptop đồng bộ thời gian thực.</li>` +
    `<li>Đồng bộ Website chuẩn SEO, sàn TMĐT (Shopee, Lazada, TikTok Shop, Tiki) và Mạng xã hội (Facebook, Zalo).</li>` +
    `<li>Hỗ trợ Thuế &amp; Kế toán — ${escapeHtml(siteContact.priceNote)}.</li>` +
    `</ul>` +
    `<p><a href="${escapeHtml(siteContact.trialLink)}">Đăng ký dùng thử KiotViet miễn phí</a> | <a href="${escapeHtml(`${origin}/blog`)}">Xem Blog &amp; Cẩm nang KiotViet</a></p>` +
    `<h2>Thông tin liên hệ chính thức (${escapeHtml(siteContact.brandName)})</h2>` +
    `<ul>` +
    `<li><strong>Địa chỉ:</strong> ${escapeHtml(siteContact.address)}</li>` +
    `<li><strong>Hotline / Zalo:</strong> ${escapeHtml(siteContact.phoneDisplay)}</li>` +
    `<li><strong>Email:</strong> ${escapeHtml(siteContact.email)}</li>` +
    `<li><strong>Thời gian làm việc:</strong> ${escapeHtml(siteContact.workHours)} (${escapeHtml(siteContact.supportScope)})</li>` +
    `</ul>` +
    (socials ? `<h3>Kênh kết nối chính chủ</h3><ul>${socials}</ul>` : '') +
    (recentBlog ? `<h2>Bài viết Blog mới nhất</h2><ul>${recentBlog}</ul>` : '') +
    `</main></div>`
  )
}

function buildBlogListSsrBody(siteContact, categories, posts, origin, activeCat = null) {
  const catNav = categories
    .map(
      (c) =>
        `<a href="${escapeHtml(`${origin}/blog/danh-muc/${encodeURIComponent(c.Slug)}`)}">${escapeHtml(c.Name)}</a>`,
    )
    .join(' | ')

  const listHtml = posts
    .slice(0, 120)
    .map((p) => {
      const href = `${origin}/blog/${encodeURIComponent(p.Slug)}`
      const desc = p.Excerpt || p.SEO_Description || buildAutoExcerpt(p.Content_HTML, 150)
      return `<li><a href="${escapeHtml(href)}"><strong>${escapeHtml(p.Title)}</strong></a>${desc ? `<p>${escapeHtml(desc)}</p>` : ''}</li>`
    })
    .join('')

  return (
    `<div class="seo-ssr-shell"><main>` +
    `<nav><a href="${escapeHtml(`${origin}/`)}">${escapeHtml(siteContact.brandName)}</a> / <a href="${escapeHtml(`${origin}/blog`)}">Blog</a>${activeCat ? ` / <span>${escapeHtml(activeCat.Name)}</span>` : ''}</nav>` +
    `<h1>${escapeHtml(activeCat ? `${activeCat.Name} — Blog ${siteContact.brandName}` : siteContact.blogSectionTitle)}</h1>` +
    `<p>${escapeHtml(activeCat?.Description || siteContact.blogSectionDescription)}</p>` +
    (catNav ? `<nav aria-label="Chuyên mục Blog">${catNav}</nav>` : '') +
    `<ul>${listHtml}</ul>` +
    `</main></div>`
  )
}

function buildBlogDetailSsrBody(post, siteContact, origin, allPosts = [], allCategories = []) {
  const { html, tocItems } = renderBlogArticleHtml(post.Content_HTML || '', {
    maxLevel: post.TOC_Max_Level,
    customLabels: post.TOC_Custom_Labels,
    hiddenIds: post.TOC_Hidden_Ids,
  })
  const tocHtml =
    post.TOC_Enabled && tocItems.length > 0
      ? `<nav aria-label="${escapeHtml(post.TOC_Title)}"><h2>${escapeHtml(post.TOC_Title)}</h2><ol>${tocItems
          .map(
            (i) =>
              `<li><a href="#${escapeHtml(i.id)}">${escapeHtml(i.number)}. ${escapeHtml(i.text)}</a></li>`,
          )
          .join('')}</ol></nav>`
      : ''

  const faqHtml =
    post.FAQ_Items.length > 0
      ? `<section><h2>Câu hỏi thường gặp</h2>${post.FAQ_Items.map(
          (f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`,
        ).join('')}</section>`
      : ''

  const refsHtml =
    post.referencesList.length > 0
      ? `<section><h2>Nguồn tham khảo</h2><ol>${post.referencesList
          .map((r) =>
            r.url
              ? `<li><a href="${escapeHtml(r.url)}" rel="noopener noreferrer">${escapeHtml(r.label)}</a></li>`
              : `<li>${escapeHtml(r.label)}</li>`,
          )
          .join('')}</ol></section>`
      : ''

  const effectiveSb = resolveEffectiveBlogSidebar(post, allPosts, siteContact?.blogSidebarConfig)
  const featuredAsideHtml = effectiveSb.featured.visible
    ? `<section><h2>${escapeHtml(effectiveSb.featured.title)}</h2><ul>${effectiveSb.featured.items
        .map(
          (fp) =>
            `<li><a href="${escapeHtml(`${origin}/blog/${encodeURIComponent(fp.Slug)}`)}">${escapeHtml(fp.Title)}</a></li>`,
        )
        .join('')}</ul></section>`
    : ''
  const resolvedBlogCats = resolveSidebarBlogCategories(
    effectiveSb.categories,
    allCategories,
    allPosts,
  )
  const catsAsideHtml =
    effectiveSb.categories.visible && resolvedBlogCats.length
      ? `<section><h2>${escapeHtml(effectiveSb.categories.title)}</h2><ul>${resolvedBlogCats
          .map(
            (c) =>
              `<li><a href="${escapeHtml(`${origin}/blog/danh-muc/${encodeURIComponent(c.Slug)}`)}">${escapeHtml(c.Name)}</a></li>`,
          )
          .join('')}</ul></section>`
      : ''
  const asideHtml =
    effectiveSb.enabled && (featuredAsideHtml || catsAsideHtml)
      ? `<aside aria-label="Bài viết nổi bật và chuyên mục">${featuredAsideHtml}${catsAsideHtml}</aside>`
      : ''

  return (
    `<div class="seo-ssr-shell"><article>` +
    `<nav><a href="${escapeHtml(`${origin}/`)}">${escapeHtml(siteContact.brandName)}</a> / <a href="${escapeHtml(`${origin}/blog`)}">Blog</a>` +
    (post.Category_Slug && post.Category_Name
      ? ` / <a href="${escapeHtml(`${origin}/blog/danh-muc/${encodeURIComponent(post.Category_Slug)}`)}">${escapeHtml(post.Category_Name)}</a>`
      : '') +
    `</nav>` +
    `<h1 class="article-h1">${escapeHtml(post.Title)}</h1>` +
    (post.Excerpt ? `<p>${escapeHtml(post.Excerpt)}</p>` : '') +
    (post.Featured_Image
      ? `<img src="${escapeHtml(toAbsoluteUrl(post.Featured_Image, origin))}" alt="${escapeHtml(post.Featured_Alt || post.Title)}" />`
      : '') +
    tocHtml +
    `<div class="article-content">${html}</div>` +
    faqHtml +
    refsHtml +
    `<section><h2>Tác giả: ${escapeHtml(post.Author)}</h2>` +
    (post.Author_Role ? `<p>${escapeHtml(post.Author_Role)}</p>` : '') +
    (post.Author_Bio ? `<p>${escapeHtml(post.Author_Bio)}</p>` : '') +
    `</section>` +
    `</article>${asideHtml}</div>`
  )
}

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|png|jpe?g|webp|gif|svg|ico|avif|woff2?|ttf|eot|otf|json|xml|txt|pdf|xlsx?|csv|mp4|webm|mp3|wav|webmanifest)$/i

async function fetchSpaIndexHtml(origin, env) {
  const indexUrl = new URL('/index.html', origin)
  return env.ASSETS.fetch(new Request(indexUrl.toString(), { method: 'GET' }))
}

function withSecurityHeaders(response, extraHeaders = {}, overrideStatus = null) {
  const headers = new Headers(response.headers)
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
  for (const [k, v] of Object.entries(extraHeaders)) {
    if (v !== undefined && v !== null && v !== '') headers.set(k, String(v))
  }
  return new Response(response.body, {
    status: overrideStatus || response.status,
    statusText: response.statusText,
    headers,
  })
}

async function rewriteHtmlPage(response, seo, overrideStatus = null, extraHeaders = {}) {
  const effectiveRobots = seo.robots || 'index, follow, max-image-preview:large, max-snippet:-1'
  const mergedHeaders = { ...extraHeaders }
  if (overrideStatus === 404 || String(effectiveRobots).toLowerCase().includes('noindex')) {
    mergedHeaders['X-Robots-Tag'] = 'noindex, nofollow'
  }
  const jsonLdScript = seo.jsonLd
    ? `<script id="dakv88-seo-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c')}</script>`
    : ''
  const articleMetaTags = [
    seo.articlePublishedTime
      ? `<meta property="article:published_time" content="${escapeHtml(seo.articlePublishedTime)}" />`
      : '',
    seo.articleModifiedTime
      ? `<meta property="article:modified_time" content="${escapeHtml(seo.articleModifiedTime)}" />`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ')

  if (typeof HTMLRewriter !== 'undefined') {
    let rewriter = new HTMLRewriter()
      .on('html', { element(el) { el.setAttribute('lang', 'vi') } })
      .on('title#page-title', { element(el) { el.setInnerContent(seo.title) } })
      .on('meta[name="description"]', { element(el) { el.setAttribute('content', seo.description) } })
      .on('meta[name="keywords"]', {
        element(el) { if (seo.keywords) el.setAttribute('content', seo.keywords) },
      })
      .on('meta[name="robots"]', {
        element(el) {
          el.setAttribute('content', effectiveRobots)
        },
      })
      .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', seo.canonical) } })
      .on('link[rel="alternate"][type="text/plain"]', {
        element(el) {
          if (seo.origin) el.setAttribute('href', `${seo.origin}/llms.txt`)
        },
      })
      .on('meta[property="og:type"]', {
        element(el) {
          el.setAttribute('content', seo.ogType || 'website')
          if (articleMetaTags) el.after(`\n    ${articleMetaTags}`, { html: true })
        },
      })
      .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', seo.title) } })
      .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', seo.description) } })
      .on('meta[property="og:url"]', { element(el) { el.setAttribute('content', seo.canonical) } })
      .on('meta[property="og:image"]', {
        element(el) { if (seo.image) el.setAttribute('content', seo.image) },
      })
      .on('meta[name="twitter:title"]', { element(el) { el.setAttribute('content', seo.title) } })
      .on('meta[name="twitter:description"]', { element(el) { el.setAttribute('content', seo.description) } })
      .on('meta[name="twitter:image"]', {
        element(el) { if (seo.image) el.setAttribute('content', seo.image) },
      })

    if (jsonLdScript) {
      rewriter = rewriter.on('head', {
        element(el) {
          el.append(jsonLdScript, { html: true })
        },
      })
    }

    if (seo.ssrHtml) {
      rewriter = rewriter.on('div#app', {
        element(el) {
          el.setInnerContent(seo.ssrHtml, { html: true })
        },
      })
    }

    return withSecurityHeaders(rewriter.transform(response), mergedHeaders, overrideStatus)
  }

  // Fallback for Node test environments where global HTMLRewriter is absent
  let html = await response.text()
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, `<title id="page-title">${escapeHtml(seo.title)}</title>`)
  html = html.replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${escapeHtml(seo.description)}" />`)
  html = html.replace(/<meta\s+name="robots"[^>]*>/i, `<meta name="robots" content="${escapeHtml(effectiveRobots)}" />`)
  html = html.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`)
  if (articleMetaTags) {
    html = html.replace(/<\/head>/i, `    ${articleMetaTags}\n  </head>`)
  }
  if (jsonLdScript) {
    html = html.replace(/<\/head>/i, `  ${jsonLdScript}\n</head>`)
  }
  if (seo.ssrHtml) {
    html = html.replace(/<div\s+id="app"\s*><\/div>/i, `<div id="app">${seo.ssrHtml}</div>`)
  }
  return withSecurityHeaders(
    new Response(html, {
      status: overrideStatus || response.status,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }),
    mergedHeaders,
  )
}

async function handleRequest(request, env) {
  const url = new URL(request.url)
  const isLocalHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
  const isStagingHost = /\.(?:workers\.dev|pages\.dev)$/i.test(url.hostname)

  // Enforce HTTPS + root domain (remove www.) on custom domains
  if (
    !isLocalHost &&
    !isStagingHost &&
    (url.protocol === 'http:' || url.hostname.startsWith('www.'))
  ) {
    const cleanHost = url.hostname.replace(/^www\./i, '')
    const target = new URL(url.pathname + url.search, `https://${cleanHost}`)
    return Response.redirect(target.toString(), 301)
  }

  const pathname = url.pathname.replace(/\/+$/, '') || '/'
  const forceRefresh = url.searchParams.has('refresh')

  // Signed Cloudinary Upload API (/api/cloudinary-sign)
  if (pathname === '/api/cloudinary-sign') {
    return handleCloudinarySignRequest(request, env)
  }

  // Permanent redirect /bang-gia -> /phi-dich-vu
  if (pathname === '/bang-gia') {
    return Response.redirect(`${url.origin}/phi-dich-vu${url.search}`, 301)
  }

  // Dynamic Robots.txt
  if (pathname === '/robots.txt') {
    const { siteContact } = await getLiveSiteBundle(forceRefresh)
    const origin = resolveSiteOrigin(siteContact, url.origin)
    return buildRobotsTxtResponse(origin)
  }

  // Dynamic Sitemaps
  if (pathname === '/sitemap.xml' || pathname === '/sitemap_index.xml') {
    const { siteContact } = await getLiveSiteBundle(forceRefresh)
    const origin = resolveSiteOrigin(siteContact, url.origin)
    return buildSitemapIndexResponse(origin)
  }
  if (pathname === '/page-sitemap.xml') {
    const { siteContact } = await getLiveSiteBundle(forceRefresh)
    const origin = resolveSiteOrigin(siteContact, url.origin)
    return buildPageSitemapResponse(siteContact, origin)
  }
  if (pathname === '/category-sitemap.xml') {
    const { siteContact, posts } = await getLiveSiteBundle(forceRefresh)
    const origin = resolveSiteOrigin(siteContact, url.origin)
    return buildCategorySitemapResponse(posts, origin)
  }
  if (pathname === '/post-sitemap.xml') {
    const { siteContact, posts } = await getLiveSiteBundle(forceRefresh)
    const origin = resolveSiteOrigin(siteContact, url.origin)
    return buildPostSitemapResponse(posts, origin)
  }
  if (pathname === '/feed-sitemap.xml') {
    const { siteContact, feedPosts } = await getLiveSiteBundle(forceRefresh)
    const origin = resolveSiteOrigin(siteContact, url.origin)
    return buildFeedSitemapResponse(feedPosts, origin)
  }

  // Dynamic GEO /llms.txt & /llms-full.txt
  if (pathname === '/llms.txt' || pathname === '/llms-full.txt') {
    const { siteContact, categories, posts } = await getLiveSiteBundle(forceRefresh)
    const origin = resolveSiteOrigin(siteContact, url.origin)
    return buildDynamicLlmsTxtResponse(siteContact, categories, posts, origin, {
      full: pathname === '/llms-full.txt',
    })
  }

  if (!env?.ASSETS) {
    return new Response('Assets binding unavailable', { status: 500 })
  }

  // Serve real static files directly (except root '/' which always receives dynamic SSR)
  if (pathname !== '/') {
    const directAsset = await env.ASSETS.fetch(request)
    const directCt = String(directAsset.headers.get('Content-Type') || '').toLowerCase()
    if (directAsset.ok && !directCt.includes('text/html')) {
      return withSecurityHeaders(directAsset)
    }
    if (STATIC_ASSET_EXT_RE.test(pathname)) {
      return new Response('Not Found', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      })
    }
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  const assetRes = await fetchSpaIndexHtml(url.origin, env)
  const contentType = String(assetRes.headers.get('Content-Type') || '')
  if (!assetRes.ok || !contentType.includes('text/html')) {
    return withSecurityHeaders(assetRes)
  }

  const { siteContact, categories, posts, feedPosts } = await getLiveSiteBundle(forceRefresh)
  const origin = resolveSiteOrigin(siteContact, url.origin)
  const stagingHeaders =
    isStagingHost && siteContact.siteUrl && !STAGING_URL_IS_SAME(url.origin, siteContact.siteUrl)
      ? { 'X-Robots-Tag': 'noindex, nofollow' }
      : {}

  // Admin & Login routes: serve SPA with BOTH meta robots noindex AND X-Robots-Tag noindex
  if (pathname === '/login' || pathname === '/admin' || pathname.startsWith('/admin/')) {
    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: `Quản trị hệ thống | ${siteContact.brandName}`,
        description: `Khu vực quản trị nội bộ ${siteContact.brandName}.`,
        canonical: `${origin}${pathname}`,
        robots: 'noindex, nofollow',
        ogType: 'website',
      },
      200,
      { 'X-Robots-Tag': 'noindex, nofollow' },
    )
  }

  // Homepage SSR SEO + Entity Graph
  if (pathname === '/') {
    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: fitSeoTitle(siteContact.seoHomeTitle, 60),
        description: fitSeoDescription(siteContact.seoHomeDescription, 160),
        keywords: siteContact.seoHomeKeywords,
        canonical: `${origin}/`,
        ogType: 'website',
        image: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
        jsonLd: buildHomeJsonLd(siteContact, origin),
        ssrHtml: buildHomeSsrBody(siteContact, posts, origin),
      },
      null,
      stagingHeaders,
    )
  }

  // Industries Page SSR SEO (/nganh-hang)
  if (pathname === '/nganh-hang') {
    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: fitSeoTitle(`Giải Pháp Phần Mềm KiotViet Theo Ngành Hàng | ${siteContact.brandName}`, 60),
        description: fitSeoDescription(
          'Giải pháp phần mềm quản lý bán hàng KiotViet chuyên biệt cho 4 nhóm ngành (32 lĩnh vực): Bán lẻ, F&B, Làm đẹp và Khách sạn – Lưu trú.',
          160,
        ),
        keywords:
          'ngành hàng kiotviet, phần mềm kiotviet bán lẻ, kiotviet fnb nhà hàng cafe, kiotviet spa salon, kiotviet khách sạn homestay',
        canonical: `${origin}/nganh-hang`,
        ogType: 'website',
        image: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
        jsonLd: buildIndustriesJsonLd(siteContact, INDUSTRIES_FAQS, origin),
        ssrHtml: buildIndustriesSsrBody(siteContact, origin),
      },
      null,
      stagingHeaders,
    )
  }

  // Pricing Page SSR SEO (/phi-dich-vu)
  if (pathname === '/phi-dich-vu') {
    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: fitSeoTitle(`Bảng Phí Dịch Vụ Phần Mềm KiotViet Mới Nhất | ${siteContact.brandName}`, 60),
        description: fitSeoDescription(
          'Bảng phí dịch vụ KiotViet chính thức cho Bán lẻ, F&B, Làm đẹp và Lưu trú từ 220.000đ/tháng. Tặng Hóa đơn điện tử, Chữ ký số & Kế toán.',
          160,
        ),
        keywords:
          'phí dịch vụ kiotviet, bảng giá kiotviet, giá phần mềm kiotviet, gói hỗ trợ kiotviet, gói chuyên nghiệp kiotviet, hóa đơn điện tử kiotviet miễn phí',
        canonical: `${origin}/phi-dich-vu`,
        ogType: 'website',
        image: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
        jsonLd: buildPricingJsonLd(siteContact, PRICING_FAQS, origin),
        ssrHtml: buildPricingSsrBody(siteContact, origin),
      },
      null,
      stagingHeaders,
    )
  }

  // Warranty Page SSR SEO (/bao-hanh)
  if (pathname === '/bao-hanh') {
    const warrantyFaqs = [
      {
        q: 'Phần mềm KiotViet có được bảo hành và cập nhật tính năng mới miễn phí không?',
        a: `Có. Trong suốt thời gian sử dụng KiotViet, khách hàng được cập nhật tính năng mới, sao lưu cloud an toàn và hỗ trợ kỹ thuật ${siteContact.workHours} qua hotline ${siteContact.phoneDisplay}.`,
      },
      {
        q: 'Thiết bị phần cứng POS bảo hành như thế nào?',
        a: 'Thiết bị phần cứng chính hãng được bảo hành theo tiêu chuẩn nhà sản xuất (thường 12 tháng lỗi kỹ thuật), hỗ trợ cài driver và kiểm tra lỗi từ xa ngay trong ngày.',
      },
      {
        q: 'Khách hàng ở tỉnh hoặc nước ngoài có được hỗ trợ kỹ thuật không?',
        a: `Có. ${siteContact.brandName} hỗ trợ từ xa 24/24 qua UltraViewer, AnyDesk, TeamViewer, Zalo và Telegram toàn quốc và nước ngoài.`,
      },
    ]
    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: fitSeoTitle(siteContact.warrantyTitle, 60),
        description: fitSeoDescription(siteContact.warrantyDescription, 160),
        keywords: 'bảo hành kiotviet, hỗ trợ kỹ thuật kiotviet, bảo hành máy pos kiotviet, dakv88 bảo hành',
        canonical: `${origin}/bao-hanh`,
        ogType: 'website',
        image: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
        jsonLd: buildWarrantyJsonLd(siteContact, warrantyFaqs, origin),
        ssrHtml: buildWarrantySsrBody(siteContact, warrantyFaqs, origin),
      },
      null,
      stagingHeaders,
    )
  }

  // Contact Entity Page SSR SEO (/lien-he)
  if (pathname === '/lien-he') {
    const contactFaqs = [
      {
        q: `Làm sao liên hệ nhanh nhất với ${siteContact.fullName} (${siteContact.brandName})?`,
        a: `Gọi trực tiếp hoặc nhắn Zalo ${siteContact.phoneDisplay}, nhắn Telegram chính chủ hoặc chọn các kênh mạng xã hội chính thức trên trang Liên hệ để được hỗ trợ ${siteContact.workHours}.`,
      },
      {
        q: 'Khách hàng ở tỉnh xa hoặc nước ngoài có được tư vấn cài đặt không?',
        a: `Có. ${siteContact.brandName} hỗ trợ ${siteContact.supportScope}, tư vấn gói phù hợp và cài đặt trực tuyến 1-1.`,
      },
    ]
    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: fitSeoTitle(siteContact.contactPageTitle, 60),
        description: fitSeoDescription(siteContact.contactPageDescription, 160),
        keywords: 'liên hệ dakv88, liên hệ kiotviet, nguyễn võ đình anh kiotviet, hotline tư vấn kiotviet',
        canonical: `${origin}/lien-he`,
        ogType: 'website',
        image: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
        jsonLd: buildContactPageJsonLd(siteContact, contactFaqs, origin),
        ssrHtml: buildContactSsrBody(siteContact, contactFaqs, origin),
      },
      null,
      stagingHeaders,
    )
  }

  // News Feed / Feedback SSR SEO (/bang-tin & /bang-tin/:postId)
  if (pathname === '/bang-tin' || pathname.startsWith('/bang-tin/')) {
    const postId = pathname.startsWith('/bang-tin/')
      ? decodeURIComponent(pathname.slice('/bang-tin/'.length)).split('/')[0].trim()
      : ''
    if (postId) {
      const focused = (feedPosts || []).find((p) => p.ID === postId)
      if (focused) {
        const firstImg = Array.isArray(focused.Images) && focused.Images[0] ? focused.Images[0] : ''
        const desc = fitSeoDescription(
          focused.Content || focused.Title || `Hình ảnh hỗ trợ & feedback khách hàng KiotViet từ ${siteContact.brandName}.`,
          160,
        )
        const publishedIso = new Date(focused.Created_at || Date.now()).toISOString()
        const modifiedIso = new Date(focused.Updated_at || focused.Created_at || Date.now()).toISOString()
        return rewriteHtmlPage(
          assetRes,
          {
            origin,
            title: fitSeoTitle(
              `${focused.Title || 'Feedback & Hỗ trợ khách hàng'} | ${siteContact.brandName}`,
              60,
            ),
            description: desc,
            canonical: `${origin}/bang-tin/${encodeURIComponent(focused.ID)}`,
            ogType: 'article',
            articlePublishedTime: publishedIso,
            articleModifiedTime: modifiedIso,
            image: toAbsoluteUrl(firstImg || siteContact.shareImage || '/sections/sec-1.jpg', origin),
            jsonLd: buildFeedPostJsonLd(focused, siteContact, origin),
            ssrHtml: buildFeedSsrBody(siteContact, feedPosts, origin, focused),
          },
          null,
          stagingHeaders,
        )
      }
      return rewriteHtmlPage(
        assetRes,
        {
          origin,
          title: `Không tìm thấy bài bảng tin | ${siteContact.brandName}`,
          description: `Bài viết bảng tin không tồn tại trên ${siteContact.brandName}.`,
          canonical: `${origin}/bang-tin`,
          robots: 'noindex, nofollow',
          ssrHtml: `<div class="seo-ssr-shell"><main><h1>Không tìm thấy bài bảng tin</h1><p><a href="${escapeHtml(`${origin}/bang-tin`)}">Quay lại Bảng tin &amp; Feedback</a></p></main></div>`,
        },
        404,
      )
    }
    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: fitSeoTitle(`Bảng Tin, Ảnh Hỗ Trợ & Feedback Khách Hàng | ${siteContact.brandName}`, 60),
        description: fitSeoDescription(
          `Hình ảnh lắp đặt KiotViet thực tế, feedback từ chủ shop và tin tức ưu đãi mới nhất từ ${siteContact.fullName} (${siteContact.brandName}).`,
          160,
        ),
        keywords: 'feedback kiotviet, ảnh lắp đặt kiotviet, hỗ trợ khách hàng kiotviet, bảng tin dakv88',
        canonical: `${origin}/bang-tin`,
        ogType: 'website',
        image: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
        jsonLd: buildFeedJsonLd(siteContact, origin),
        ssrHtml: buildFeedSsrBody(siteContact, feedPosts, origin),
      },
      null,
      stagingHeaders,
    )
  }

  // Blog List SSR SEO
  if (pathname === '/blog') {
    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: fitSeoTitle(`${siteContact.blogSectionTitle} | ${siteContact.brandName}`, 60),
        description: fitSeoDescription(siteContact.blogSectionDescription, 160),
        canonical: `${origin}/blog`,
        ogType: 'website',
        image: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
        jsonLd: buildBlogListJsonLd(siteContact, origin),
        ssrHtml: buildBlogListSsrBody(siteContact, categories, posts, origin),
      },
      null,
      stagingHeaders,
    )
  }

  // Blog Category Silo SSR SEO (returns true HTTP 404 when category does not exist!)
  if (pathname.startsWith('/blog/danh-muc/')) {
    const catSlug = decodeURIComponent(pathname.slice('/blog/danh-muc/'.length))
      .split('/')[0]
      .trim()
    const catPosts = posts.filter((p) => p.Category_Slug === catSlug)
    const matchedCat =
      categories.find((c) => c.Slug === catSlug) ||
      (catPosts.length > 0
        ? {
            Name: catPosts[0].Category_Name || catSlug,
            Slug: catSlug,
            Description: siteContact.blogSectionDescription,
          }
        : null)

    if (matchedCat) {
      return rewriteHtmlPage(
        assetRes,
        {
          origin,
          title: fitSeoTitle(`${matchedCat.Name} — Blog ${siteContact.brandName}`, 60),
          description: fitSeoDescription(
            matchedCat.Description || siteContact.blogSectionDescription,
            160,
          ),
          canonical: `${origin}/blog/danh-muc/${encodeURIComponent(matchedCat.Slug)}`,
          ogType: 'website',
          image: toAbsoluteUrl(siteContact.shareImage || '/sections/sec-1.jpg', origin),
          jsonLd: buildBlogCategoryJsonLd(matchedCat, siteContact, origin),
          ssrHtml: buildBlogListSsrBody(siteContact, categories, catPosts, origin, matchedCat),
        },
        null,
        stagingHeaders,
      )
    }

    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: `Không tìm thấy chuyên mục | ${siteContact.brandName}`,
        description: `Chuyên mục bài viết không tồn tại trên ${siteContact.brandName}.`,
        canonical: `${origin}/blog`,
        robots: 'noindex, nofollow',
        ssrHtml: `<div class="seo-ssr-shell"><main><h1>Không tìm thấy chuyên mục</h1><p><a href="${escapeHtml(`${origin}/blog`)}">Quay lại trang Blog</a></p></main></div>`,
      },
      404,
    )
  }

  // Blog Article Detail SSR SEO (3-Node JSON-LD + Speakable + Timestamps + Visible Semantic HTML)
  if (pathname.startsWith('/blog/')) {
    const slug = decodeURIComponent(pathname.slice('/blog/'.length)).split('/')[0].trim()
    const post = posts.find((p) => p.Slug === slug)
    if (post) {
      const publishedIso = new Date(post.Published_at || post.Created_at || Date.now()).toISOString()
      const modifiedIso = new Date(post.Updated_at || post.Published_at || post.Created_at || Date.now()).toISOString()
      return rewriteHtmlPage(
        assetRes,
        {
          origin,
          title: fitSeoTitle(post.SEO_Title || `${post.Title} | ${siteContact.brandName}`, 60),
          description: fitSeoDescription(
            post.SEO_Description || post.Excerpt || buildAutoExcerpt(post.Content_HTML, 160),
            160,
          ),
          keywords: post.Tags || post.Focus_Keyword,
          canonical: post.Canonical_URL || `${origin}/blog/${encodeURIComponent(post.Slug)}`,
          robots: toRobotsMetaContent(post.Robots),
          ogType: 'article',
          articlePublishedTime: publishedIso,
          articleModifiedTime: modifiedIso,
          image: toAbsoluteUrl(
            post.Featured_Image || siteContact.shareImage || '/sections/sec-1.jpg',
            origin,
          ),
          jsonLd: buildBlogJsonLd(post, siteContact, origin),
          ssrHtml: buildBlogDetailSsrBody(post, siteContact, origin, posts, categories),
        },
        null,
        stagingHeaders,
      )
    }

    return rewriteHtmlPage(
      assetRes,
      {
        origin,
        title: `Không tìm thấy bài viết | ${siteContact.brandName}`,
        description: siteContact.blogSectionDescription,
        canonical: `${origin}/blog`,
        robots: 'noindex, nofollow',
        ssrHtml: `<div class="seo-ssr-shell"><main><h1>Không tìm thấy bài viết</h1><p><a href="${escapeHtml(`${origin}/blog`)}">Quay lại trang Blog</a></p></main></div>`,
      },
      404,
    )
  }

  // Unknown top-level HTML paths -> true HTTP 404 + noindex (eliminates Soft 404)
  return rewriteHtmlPage(
    assetRes,
    {
      origin,
      title: `Không tìm thấy trang | ${siteContact.brandName}`,
      description: `Trang bạn đang tìm không tồn tại trên ${siteContact.brandName}.`,
      canonical: `${origin}/`,
      robots: 'noindex, nofollow',
      ssrHtml: `<div class="seo-ssr-shell"><main><h1>Không tìm thấy trang</h1><p><a href="${escapeHtml(`${origin}/`)}">Quay lại trang chủ ${escapeHtml(siteContact.brandName)}</a></p></main></div>`,
    },
    404,
  )
}

function STAGING_URL_IS_SAME(originA, originB) {
  return String(originA || '').replace(/\/+$/, '').toLowerCase() === String(originB || '').replace(/\/+$/, '').toLowerCase()
}

export default {
  async fetch(request, env) {
    const res = await handleRequest(request, env)
    if (request.method === 'HEAD' && res?.body) {
      return new Response(null, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
      })
    }
    return res
  },
}
