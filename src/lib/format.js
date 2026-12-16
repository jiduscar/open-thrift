const group = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
export const naira = (n) => '₦' + group(n)

export const DEFAULT_TIERS = [
  { max: 10000, tokens: 1 },
  { max: 50000, tokens: 2 },
  { max: 150000, tokens: 3 },
  { max: 500000, tokens: 4 },
  { max: null, tokens: 5 },
]

/** Tokens needed to unlock a seller's contact for an item at this price. */
export function tokenCost(price, tiers = DEFAULT_TIERS) {
  const sorted = [...tiers].sort((a, b) => (a.max ?? Infinity) - (b.max ?? Infinity))
  for (const t of sorted) if (t.max == null || Number(price) < Number(t.max)) return Number(t.tokens)
  return Number(sorted[sorted.length - 1]?.tokens ?? 5)
}

export const CATEGORIES = ['Fashion', 'Phones & Gadgets', 'Home & Furniture', 'Books', 'Toys', 'Sports', 'Other']
const CAT_LEGACY = { Shoes: 'Fashion', Bags: 'Fashion', Electronics: 'Phones & Gadgets', Phones: 'Phones & Gadgets', Home: 'Home & Furniture', Furniture: 'Home & Furniture', Beauty: 'Other', Kids: 'Other' }
export const normCategory = (c) => CAT_LEGACY[c] || c || ''
// Only things that can be repaired or stripped for spares may be listed as Faulty or For parts.
const AS_IS_CATEGORIES = ['Phones & Gadgets', 'Home & Furniture', 'Other']
export const conditionsFor = (cat) => (!cat || AS_IS_CATEGORIES.includes(normCategory(cat)) ? CONDITIONS : CONDITIONS.slice(0, 2))
/** Tokens the user can still spend: a balance past its expiry date counts as zero. */
export const tokensLeft = (p) => {
  const n = Number(p?.tokens || 0)
  if (n <= 0) return 0
  const e = toDate(p?.tokensExpireAt)
  return e && e.getTime() < Date.now() ? 0 : n
}
export const tokensExpiry = (p) => (tokensLeft(p) > 0 ? toDate(p?.tokensExpireAt) : null)
export const dayMonth = (d) => d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
export const toDate = (ts) => (ts?.toDate ? ts.toDate() : ts?.seconds ? new Date(ts.seconds * 1000) : ts ? new Date(ts) : null)

export function timeAgo(ts) {
  const d = toDate(ts)
  if (!d || isNaN(d)) return ''
  const s = Math.floor((Date.now() - d.getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`
  return dateShort(d, true)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const clock = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`
const dateShort = (d, year) => `${d.getDate()} ${MONTHS[d.getMonth()]}${year ? ' ' + d.getFullYear() : ''}`

/** Inbox list time: clock time today, "14 Dec" this year, full date otherwise. */
export function listTime(ts) {
  const d = toDate(ts)
  if (!d || isNaN(d)) return ''
  const now = new Date()
  if (d.toDateString() === now.toDateString()) return clock(d)
  return dateShort(d, d.getFullYear() !== now.getFullYear())
}

export function fullTime(ts) {
  const d = toDate(ts)
  if (!d || isNaN(d)) return ''
  return `${DAYS[d.getDay()]}, ${dateShort(d, true)}, ${clock(d)}`
}

export const TITLE_MAX = 50
export const CONDITIONS = ['Like new', 'Used', 'Faulty', 'For parts']
export const CONDITION_HINTS = {
  'Like new': 'Barely used, looks and works like new.',
  Used: 'Works well, with normal signs of use.',
  Faulty: 'Has a fault that can be repaired. Describe it below.',
  'For parts': 'Spares or not working. Describe what is wrong below.',
}
const LEGACY = { 'New with tags': 'Like new', Good: 'Used', Fair: 'Used' }
export const normCondition = (c) => LEGACY[c] || c || ''
export const isAsIs = (c) => c === 'Faulty' || c === 'For parts'
export const DELIVERY = ['Seller pays delivery', 'Buyer pays delivery', 'Pickup only']

import { SITE } from '../config'
/** Photo URLs are normally absolute; relative ones are resolved against the website. */
/** Small cached copy of one of our own photos (much faster on slow connections). Other URLs pass through unchanged. */
export const thumbUri = (u, w = 720) => {
  const full = imgUri(u)
  if (!full || !full.startsWith(SITE + '/')) return full
  const path = full.slice(SITE.length).split('?')[0]
  return /^\/(uploads|sample)\//.test(path) ? `${SITE}/api/thumb.php?u=${encodeURIComponent(path)}&w=${w}` : full
}
export const imgUri = (u) => (!u ? null : /^(https?:|file:|content:|data:)/.test(u) ? u : SITE + (u.startsWith('/') ? '' : '/') + u)
