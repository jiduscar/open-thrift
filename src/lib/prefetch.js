import { Image } from 'react-native'
import { imgUri } from './format'

const done = new Set()
/** Warms the on-disk image cache so cards and the details screen open with their photos already there. */
export function prefetchImages(urls) {
  for (const u of urls) {
    const uri = imgUri(u)
    if (!uri || done.has(uri)) continue
    done.add(uri)
    Image.prefetch(uri).catch(() => done.delete(uri))
  }
}

/** Cover photos for the next cards, plus the first few photos of the top two (people tap those to open details). */
export function prefetchDeck(deck) {
  prefetchImages(deck.slice(0, 5).map((p) => p.images?.[0]))
  prefetchImages(deck.slice(0, 2).flatMap((p) => (p.images || []).slice(1, 4)))
}
