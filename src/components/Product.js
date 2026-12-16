import React, { useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { Text } from './T'
import { Heart, MapPin } from 'lucide-react-native'
import { c, radius } from '../theme'
import { formatDistance } from '../lib/geo'
import { imgUri, isAsIs, thumbUri, naira, normCondition } from '../lib/format'
import Gradient from './Gradient'
import { Badge } from './ui'

export function GridCard({ product, fav, onFav, onOpen, width }) {
  return (
    <Pressable onPress={() => onOpen(product)} style={{ width }}>
      <View style={{ width, height: width, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.navy50 }}>
        {product.images?.[0] ? <Photo uri={product.images[0]} w={440} style={{ width: '100%', height: '100%' }} /> : null}
        <Pressable onPress={() => onFav(product)} hitSlop={8} style={s.heart} accessibilityLabel={fav ? 'Remove from favorites' : 'Save to favorites'}>
          <Heart size={18} color={c.royal700} fill={fav ? c.royal700 : 'transparent'} />
        </Pressable>
      </View>
      <Text style={s.title} numberOfLines={2}>{product.title}</Text>
      <Text style={s.price}>{naira(product.price)}</Text>
      <Text style={s.meta} numberOfLines={1}>{product.condition ? `${normCondition(product.condition)} · ` : ''}{product.lga}, {product.state}</Text>
      {isAsIs(product.condition) ? <Badge text="Sold as is" style={{ marginTop: 4 }} /> : null}
      {product._km != null ? <Text style={[s.meta, { color: c.royal700, fontWeight: '600' }]}>{formatDistance(product._km, product.geo?.precision)}</Text> : null}
    </Pressable>
  )
}

/** Shows the small cached copy of a photo and falls back to the original if the small one is unavailable. */
export function Photo({ uri, w, style, resizeMode = 'cover' }) {
  const [bad, setBad] = useState(false)
  return <Image source={{ uri: bad ? imgUri(uri) : thumbUri(uri, w) }} style={style} resizeMode={resizeMode} onError={() => setBad(true)} />
}

export function Cover({ product, children }) {
  return (
    <View style={{ flex: 1, borderRadius: 32, overflow: 'hidden', backgroundColor: c.navy100 }}>
      {product.images?.[0] ? <Photo uri={product.images[0]} w={720} style={StyleSheet.absoluteFill} /> : <View style={s.nophoto}><Text style={{ color: c.navy300 }}>No photo</Text></View>}
      <View style={s.shade}>
        <Gradient stops={[[0, '#0c1330', 0], [0.55, '#0c1330', 0.35], [1, '#0c1330', 0.85]]} />
        {isAsIs(product.condition) ? <View style={s.asis}><Text style={s.asisTxt}>Sold as is · {normCondition(product.condition)}</Text></View> : null}
        <Text style={s.cardTitle} numberOfLines={2}>{product.title}</Text>
        <Text style={s.cardPrice}>{naira(product.price)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
          <MapPin size={14} color={c.navy100} />
          <Text style={{ color: c.navy100, fontSize: 14 }}>{product.lga}, {product.state}{product._km != null ? ` · ${formatDistance(product._km, product.geo?.precision)}` : ''}</Text>
        </View>
      </View>
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  heart: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 8, fontSize: 14, color: c.navy800 },
  price: { fontSize: 17, fontWeight: '800', color: c.navy900, marginTop: 2 },
  meta: { fontSize: 12, color: c.navy500, marginTop: 1 },
  nophoto: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 22, paddingTop: 96 },
  cardTitle: { color: '#fff', fontSize: 22, fontWeight: '700', lineHeight: 27 },
  cardPrice: { color: c.gold200, fontSize: 24, fontWeight: '700', marginTop: 2 },
  asis: { alignSelf: 'flex-start', backgroundColor: c.gold300, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, marginBottom: 6 },
  asisTxt: { color: c.navy900, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
})
