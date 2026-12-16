import { Platform } from 'react-native'
import ImageResizer from '@bam.tech/react-native-image-resizer'
import { auth } from '../firebase'
import { API_URL, UPLOAD_URL } from '../config'

const call = (name) => async (data = {}) => {
  const token = await auth.currentUser?.getIdToken()
  let res
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ name, data }),
    })
  } catch {
    throw Object.assign(new Error('No internet connection.'), { code: 'functions/unavailable' })
  }
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.error || !('result' in json)) {
    const err = json.error || {}
    throw Object.assign(new Error(err.message || 'Something went wrong. Try again.'), { code: `functions/${String(err.status || 'internal').toLowerCase()}` })
  }
  return json.result
}

export const api = {
  onboard: call('onboard'),
  productCreated: call('productCreated'),
  unlockContact: call('unlockContact'),
  verifyPayment: call('verifyPayment'),
  verifyPlayPurchase: call('verifyPlayPurchase'),
  deleteMyAccount: call('deleteMyAccount'),
  getReferral: call('getReferral'),
  sendSupportMessage: call('sendSupportMessage'),
  replyThread: call('replyThread'),
  reportViolation: call('reportViolation'),
  subscribePush: call('subscribePush'),
  adminUpsertUser: call('adminUpsertUser'),
  adminDeleteUser: call('adminDeleteUser'),
  adminAdjustTokens: call('adminAdjustTokens'),
  adminBroadcast: call('adminBroadcast'),
  adminReplySupport: call('adminReplySupport'),
  adminSetSuspended: call('adminSetSuspended'),
}

export const MAX_IMAGE_BYTES = 40 * 1024

async function fileSize(uri) {
  const b = await (await fetch(uri)).blob()
  return b.size
}

/** Shrinks a picked photo to a WebP of at most 40 KB (starts large, lowers size and quality until it fits). */
export async function compressImage(asset) {
  let side = 1280
  let quality = 85
  let best = null
  for (let i = 0; i < 14; i++) {
    const r = await ImageResizer.createResizedImage(asset.uri, side, side, 'WEBP', quality, 0, undefined, false, { mode: 'contain', onlyScaleDown: true })
    const size = r.size || (await fileSize(r.uri))
    best = { uri: r.uri, size }
    if (size <= MAX_IMAGE_BYTES) break
    if (quality > 40 && side > 600) quality -= 9
    else side = Math.round(side * 0.88)
    if (side < 240) break
  }
  return best
}

/** Uploads photos to the web server's uploads folder. Accepts picker assets; returns public URLs. */
export async function uploadImages(assets, onProgress) {
  const token = await auth.currentUser.getIdToken()
  const urls = []
  let i = 0
  for (const a of assets) {
    const small = await compressImage(a)
    const body = new FormData()
    body.append('file', { uri: Platform.OS === 'android' ? small.uri : small.uri.replace('file://', ''), type: 'image/webp', name: 'photo.webp' })
    const res = await fetch(UPLOAD_URL, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body })
    const json = await res.json().catch(() => ({}))
    if (!res.ok || !json.url) throw new Error(json.error || 'Upload failed')
    urls.push(json.url)
    onProgress?.(++i / assets.length)
  }
  return urls
}

export async function deleteUploadedImage(url) {
  try {
    const token = await auth.currentUser.getIdToken()
    await fetch(UPLOAD_URL, { method: 'DELETE', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) })
  } catch {}
}

export function errMsg(e) {
  const code = e?.code || ''
  const map = {
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/user-not-found': 'No account with that email.',
    'auth/email-already-in-use': 'That email already has an account.',
    'auth/weak-password': 'Use at least 6 characters for your password.',
    'auth/too-many-requests': 'Too many attempts. Try again in a few minutes.',
    'auth/user-disabled': 'This account has been suspended. Contact support.',
    'auth/network-request-failed': 'No internet connection.',
    'auth/invalid-email': 'Enter a valid email address.',
  }
  return map[code] || e?.message?.replace(/^Firebase: /, '') || 'Something went wrong.'
}
