import { ref as dbRef, get, set, remove } from 'firebase/database'
import { db } from '@/config/firebase'
import { createRowKey } from './blogApi'

export type FeedPostType = 'feedback' | 'support' | 'news'

export interface FeedPostRecord {
  _key: string
  ID: string
  Post_type: FeedPostType
  Title: string
  Customer_Name: string
  Customer_Tag: string
  Content: string
  Images: string[]
  Pinned: boolean
  Active: boolean
  Sort_order: number
  Created_at: number
  Updated_at: number
}

export const FEED_TYPE_META: Record<
  FeedPostType,
  { label: string; icon: string; color: string; bg: string }
> = {
  feedback: {
    label: 'Feedback khách hàng',
    icon: 'fas fa-star',
    color: '#b45309',
    bg: '#fef3c7',
  },
  support: {
    label: 'Hỗ trợ & Lắp đặt',
    icon: 'fas fa-tools',
    color: '#0050b3',
    bg: '#e0f2fe',
  },
  news: {
    label: 'Tin tức & Ưu đãi',
    icon: 'fas fa-bullhorn',
    color: '#047857',
    bg: '#dcfce7',
  },
}

export function normalizeFeedPost(raw: Record<string, unknown> = {}, key = ''): FeedPostRecord {
  const rawType = String(raw.Post_type || 'feedback').toLowerCase()
  const postType: FeedPostType =
    rawType === 'support' || rawType === 'news' ? rawType : 'feedback'
  const rawImgs = Array.isArray(raw.Images)
    ? raw.Images
    : typeof raw.Images === 'string' && raw.Images.trim()
      ? raw.Images.split(/\r?\n|,/)
      : []
  const images = rawImgs
    .map((u) => String(u || '').trim())
    .filter((u) => /^https?:\/\//i.test(u) || u.startsWith('/'))

  const createdAt = Number(raw.Created_at || 0) || 0
  const updatedAt = Number(raw.Updated_at || createdAt || 0) || 0

  return {
    _key: key || String(raw._key || ''),
    ID: String(raw.ID || '').trim(),
    Post_type: postType,
    Title: String(raw.Title || '').trim(),
    Customer_Name: String(raw.Customer_Name || '').trim(),
    Customer_Tag: String(raw.Customer_Tag || '').trim(),
    Content: String(raw.Content || '').trim(),
    Images: images,
    Pinned: Boolean(raw.Pinned),
    Active: raw.Active !== false,
    Sort_order: Number.isFinite(Number(raw.Sort_order)) ? Number(raw.Sort_order) : 0,
    Created_at: createdAt,
    Updated_at: updatedAt,
  }
}

export function compareFeedPosts(a: FeedPostRecord, b: FeedPostRecord): number {
  if (a.Pinned !== b.Pinned) return a.Pinned ? -1 : 1
  if (a.Sort_order > 0 && b.Sort_order > 0 && a.Sort_order !== b.Sort_order) {
    return a.Sort_order - b.Sort_order
  }
  return (b.Created_at || 0) - (a.Created_at || 0)
}

const FEED_CACHE_TTL_MS = 60 * 1000
let cachedFeedPosts: FeedPostRecord[] | null = null
let cachedFeedAt = 0
let inflightFeed: Promise<FeedPostRecord[]> | null = null

export function getCachedFeedPosts(): FeedPostRecord[] {
  return cachedFeedPosts ? [...cachedFeedPosts] : []
}

export function invalidateFeedCache() {
  cachedFeedPosts = null
  cachedFeedAt = 0
}

export async function fetchFeedPosts(forceRefresh = false): Promise<FeedPostRecord[]> {
  const now = Date.now()
  if (!forceRefresh && cachedFeedPosts && now - cachedFeedAt < FEED_CACHE_TTL_MS) {
    return [...cachedFeedPosts]
  }
  if (!forceRefresh && inflightFeed) {
    return inflightFeed
  }
  inflightFeed = get(dbRef(db, 'feed_posts'))
    .then((snap) => {
      const raw = snap.val()
      const list =
        !raw || typeof raw !== 'object'
          ? []
          : Object.entries(raw)
              .map(([key, val]) => normalizeFeedPost(val as Record<string, unknown>, key))
              .filter((p) => p.ID || p.Content || p.Images.length > 0)
              .sort(compareFeedPosts)
      cachedFeedPosts = list
      cachedFeedAt = Date.now()
      return [...list]
    })
    .finally(() => {
      inflightFeed = null
    })
  return inflightFeed
}

export async function saveFeedPost(
  input: Partial<FeedPostRecord>,
  existingKey = '',
): Promise<FeedPostRecord> {
  const now = Date.now()
  const content = String(input.Content || '').trim()
  const images = Array.isArray(input.Images)
    ? input.Images.map((u) => String(u || '').trim()).filter(Boolean)
    : []
  if (!content && images.length === 0) {
    throw new Error('Vui lòng nhập nội dung hoặc thêm ít nhất 1 hình ảnh.')
  }

  const id = String(input.ID || '').trim() || `FEED-${Date.now().toString(36).toUpperCase()}`
  const key = existingKey || createRowKey()
  const createdAt = Number(input.Created_at || 0) || now

  const record = {
    ID: id,
    Post_type: input.Post_type === 'support' || input.Post_type === 'news' ? input.Post_type : 'feedback',
    Title: String(input.Title || '').trim(),
    Customer_Name: String(input.Customer_Name || '').trim(),
    Customer_Tag: String(input.Customer_Tag || '').trim(),
    Content: content,
    Images: images,
    Pinned: Boolean(input.Pinned),
    Active: input.Active !== false,
    Sort_order: Number.isFinite(Number(input.Sort_order)) ? Number(input.Sort_order) : 0,
    Created_at: createdAt,
    Updated_at: now,
  }

  await set(dbRef(db, `feed_posts/${key}`), record)
  invalidateFeedCache()
  return normalizeFeedPost(record, key)
}

export async function deleteFeedPost(rowKey: string): Promise<void> {
  if (!rowKey) return
  await remove(dbRef(db, `feed_posts/${rowKey}`))
  invalidateFeedCache()
}
