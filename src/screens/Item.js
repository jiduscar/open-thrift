import React, { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Image, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Text } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { doc, onSnapshot } from 'firebase/firestore'
import { Coins, Heart, Lock, Mail, MapPin, MessageCircle, Pencil, Phone, Share2, Truck, User, X } from 'lucide-react-native'
import { db } from '../firebase'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { useToast } from '../contexts/ToastContext'
import { useFavorites } from '../hooks/useFavorites'
import { useLiveDoc } from '../hooks/useLive'
import { imgUri, isAsIs, naira, normCategory, normCondition, timeAgo, tokenCost, tokensLeft } from '../lib/format'
import { formatDistance } from '../lib/geo'
import { SITE } from '../config'
import { Badge, Btn, Header, Loader } from '../components/ui'
import { Photo } from '../components/Product'
import Gradient from '../components/Gradient'
import { c, radius } from '../theme'

const waLink = (phone) => {
  let p = String(phone || '').replace(/\D/g, '')
  if (p.startsWith('0')) p = '234' + p.slice(1)
  return `https://wa.me/${p}`
}

function Gallery({ images = [] }) {
  const { width } = useWindowDimensions()
  const [sel, setSel] = useState(0)
  const [zoom, setZoom] = useState(null)
  const side = width - 32
  const thumb = (side - 24) / 4
  const list = images.map(imgUri)
  return (
    <View>
      <Pressable onPress={() => list.length && setZoom(sel)} style={{ width: side, height: side, borderRadius: 24, overflow: 'hidden', backgroundColor: c.navy50 }}>
        {list[sel] ? <Photo uri={images[sel]} w={1080} style={{ width: '100%', height: '100%' }} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.navy300 }}>No photo</Text></View>}
        {list.length ? <View style={s.zoomPill}><Text style={{ color: '#fff', fontSize: 12 }}>Tap to zoom</Text></View> : null}
      </Pressable>
      {list.length > 1 ? (
        <FlatList style={{ marginTop: 12 }} horizontal data={list} showsHorizontalScrollIndicator={false} keyExtractor={(u, k) => u + k} ItemSeparatorComponent={() => <View style={{ width: 8 }} />}
          renderItem={({ item, index }) => (
            <Pressable onPress={() => setSel(index)} style={[{ width: thumb, height: thumb, borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent', backgroundColor: c.navy50 }, index === sel ? { borderColor: c.gold400 } : { opacity: 0.8 }]}>
              <Image source={{ uri: item }} style={{ width: '100%', height: '100%' }} />
            </Pressable>
          )} />
      ) : null}
      <Modal visible={zoom != null} transparent animationType="fade" onRequestClose={() => setZoom(null)} statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: 'rgba(12,19,48,0.96)', justifyContent: 'center' }}>
          {zoom != null ? <FlatList data={list} horizontal pagingEnabled initialScrollIndex={zoom} getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })} keyExtractor={(u, k) => u + k} showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => <View style={{ width, justifyContent: 'center' }}><Image source={{ uri: item }} style={{ width, height: width * 1.2 }} resizeMode="contain" /></View>} /> : null}
          <Pressable onPress={() => setZoom(null)} style={s.close} hitSlop={10}><X size={24} color="#fff" /></Pressable>
        </View>
      </Modal>
    </View>
  )
}

export default function Item({ route, navigation }) {
  const { id } = route.params
  const { user, profile } = useAuth()
  const toast = useToast()
  const { tokenTiers } = useSettings()
  const { ids: favIds, toggle } = useFavorites()
  const [product, setProduct] = useState(route.params.product || null)
  const [missing, setMissing] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => onSnapshot(doc(db, 'products', id), (s) => (s.exists() ? setProduct({ id: s.id, ...s.data() }) : setMissing(true)), () => setMissing(true)), [id])
  const { data: unlock, loading: ul } = useLiveDoc(user && product ? ['users', user.uid, 'unlocks', id] : null, [user?.uid, id, !!product])
  const owner = !!user && product?.sellerId === user.uid
  const reveal = !!user && (!!unlock || owner)
  const { data: pub } = useLiveDoc(reveal && product ? ['publicProfiles', product.sellerId] : null, [reveal, product?.sellerId])

  if (missing && !product) return <SafeAreaView style={{ flex: 1, backgroundColor: c.cream }}><Header title="Item" onBack={() => navigation.goBack()} /><View style={{ padding: 30 }}><Text style={{ textAlign: 'center', color: c.navy500 }}>This item is no longer available.</Text></View></SafeAreaView>
  if (!product) return <Loader />

  const cost = tokenCost(product.price, tokenTiers)
  const sellerName = unlock?.sellerName || product.sellerName || 'Seller'
  const unlockNow = async () => {
    setBusy(true)
    try { await api.unlockContact({ productId: id }); toast('Contact unlocked!', 'success') } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  const share = () => Share.share({ message: `${product.title} for ${naira(product.price)} on Open Thrift: ${SITE}/item/${id}` }).catch(() => {})

  const fav = favIds.has(id)
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title="Item details" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}>
        <Gallery images={product.images} />
        <View style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{product.title}</Text>
              <Text style={s.price}>{naira(product.price)}</Text>
              {product.condition ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <Text style={{ color: c.navy500, fontSize: 14 }}>Condition: <Text style={{ fontWeight: '600', color: c.navy800 }}>{normCondition(product.condition)}</Text></Text>
                  {isAsIs(product.condition) ? <Badge text="Sold as is" /> : null}
                </View>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'flex-start' }}>
              <Pressable onPress={share} style={s.round} accessibilityLabel="Share"><Share2 size={20} color={c.navy700} /></Pressable>
              {!owner ? <Pressable onPress={() => toggle(product)} style={[s.round, fav && { backgroundColor: c.gold200, borderColor: c.gold200 }]} accessibilityLabel="Favorite"><Heart size={20} color={c.royal700} fill={fav ? c.royal700 : 'transparent'} /></Pressable> : null}
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {product.category ? <View style={s.chip}><Text style={s.chipTxt}>{normCategory(product.category)}</Text></View> : null}
            <View style={s.chip}><MapPin size={14} color={c.navy800} /><Text style={s.chipTxt}>{product.lga}, {product.state}{product._km != null ? ` · ${formatDistance(product._km, product.geo?.precision)}` : ''}</Text></View>
            {product.delivery ? <View style={s.chip}><Truck size={14} color={c.navy800} /><Text style={s.chipTxt}>{product.delivery}</Text></View> : null}
          </View>

          {product.description ? <Text style={{ color: c.navy700, lineHeight: 24, fontSize: 16 }}>{product.description}</Text> : null}

          <Pressable disabled={!reveal} onPress={() => navigation.navigate('Seller', { id: product.sellerId, name: sellerName })} style={s.seller}>
            <View style={s.lock}>
              {reveal ? (pub?.photoURL ? <Image source={{ uri: imgUri(pub.photoURL) }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontWeight: '700', color: c.mint700, fontSize: 16 }}>{sellerName[0]?.toUpperCase()}</Text>) : <Lock size={16} color={c.mint700} />}
            </View>
            <Text style={{ flex: 1, color: c.navy600, fontSize: 14, lineHeight: 20 }}>
              {reveal ? <>Listed by <Text style={{ fontWeight: '700', color: c.navy900 }}>{sellerName}</Text>{'\n'}</> : <>Seller name shown after you unlock{'\n'}</>}
              {timeAgo(product.createdAt)}
            </Text>
          </Pressable>

          {owner ? (
            <View style={{ backgroundColor: c.navy50, borderRadius: 16, padding: 16 }}><Text style={{ fontWeight: '500', color: c.navy900 }}>This is your listing.</Text><Btn small variant="ghost" title="Edit item" icon={<Pencil size={16} color={c.navy900} />} style={{ backgroundColor: c.navy200, borderColor: c.navy200, alignSelf: 'flex-start', marginTop: 12 }} onPress={() => navigation.navigate('EditItem', { id })} /></View>
          ) : !user ? (
            <View style={s.gbox}>
              <Gradient from={{ x: 0, y: 0 }} to={{ x: 1, y: 1 }} stops={[[0, c.navy50], [0.5, '#ffffff'], [1, c.gold50]]} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Lock size={18} color={c.royal700} /><Text style={{ fontWeight: '600', color: c.navy900, fontSize: 16 }}>Log in to contact the seller</Text></View>
              <Text style={{ color: c.navy500, marginTop: 4, fontSize: 14 }}>Create a free account to save items and unlock seller contacts.</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}><Btn small title="Log in" onPress={() => navigation.navigate('Login')} style={{ flex: 1 }} /><Btn small variant="ghost" title="Create account" onPress={() => navigation.navigate('Register')} style={{ flex: 1 }} /></View>
            </View>
          ) : ul ? <Loader /> : unlock ? (
            <View style={[s.box, { backgroundColor: '#ecfdf5', borderColor: '#d1fae5', borderRadius: 16 }]}>
              <Text style={{ fontWeight: '600', color: '#065f46', marginBottom: 10, fontSize: 14 }}>Seller contact unlocked</Text>
              <View style={{ gap: 8 }}>
                <View style={s.line}><User size={16} color={c.navy700} /><Text style={s.lineTxt}>{unlock.sellerName}</Text></View>
                {unlock.sellerPhone ? <View style={s.line}><Phone size={16} color={c.navy700} /><Text style={s.lineTxt} selectable>{unlock.sellerPhone}</Text></View> : null}
                {unlock.sellerEmail ? <View style={s.line}><Mail size={16} color={c.navy700} /><Text style={s.lineTxt} selectable>{unlock.sellerEmail}</Text></View> : null}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                {unlock.sellerPhone ? <Btn small variant="dark" title="Call" icon={<Phone size={15} color="#fff" />} onPress={() => Linking.openURL(`tel:${unlock.sellerPhone}`)} /> : null}
                {unlock.sellerPhone ? <Btn small title="WhatsApp" icon={<MessageCircle size={15} color="#fff" />} style={{ backgroundColor: '#059669' }} onPress={() => Linking.openURL(waLink(unlock.sellerPhone))} /> : null}
                {unlock.sellerEmail ? <Btn small variant="ghost" title="Email" icon={<Mail size={15} color={c.navy800} />} onPress={() => Linking.openURL(`mailto:${unlock.sellerEmail}?subject=${encodeURIComponent('Open Thrift: ' + product.title)}`)} /> : null}
              </View>
            </View>
          ) : (
            <View style={s.gbox}>
              <Gradient from={{ x: 0, y: 0 }} to={{ x: 1, y: 1 }} stops={[[0, c.navy50], [0.5, '#ffffff'], [1, c.gold50]]} />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ backgroundColor: c.gold100, borderRadius: 12, padding: 8, alignSelf: 'flex-start' }}><Lock size={20} color={c.royal700} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600', color: c.navy900, fontSize: 16 }}>Seller's phone & email are locked</Text>
                  <Text style={{ color: c.navy500, fontSize: 14 }}>Unlock for <Text style={{ fontWeight: '700' }}>{cost} token{cost > 1 ? 's' : ''}</Text>. You have {tokensLeft(profile)}.</Text>
                </View>
              </View>
              {tokensLeft(profile) >= cost ? (
                <Btn title={`Unlock contact (${cost})`} icon={<Coins size={18} color={c.gold500} />} loading={busy} style={{ marginTop: 16 }} onPress={() => unlockNow()} />
              ) : (
                <Btn title="Buy tokens to unlock" icon={<Coins size={18} color={c.gold500} />} style={{ marginTop: 16 }} onPress={() => navigation.navigate('Tokens')} />
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  floating: { position: 'absolute', top: 0, left: 0, right: 0 },
  round: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.navy100 },
  dots: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  title: { fontSize: 24, fontWeight: '700', color: c.navy900, lineHeight: 29 },
  price: { fontSize: 30, fontWeight: '700', color: c.navy900, marginTop: 8 },
  gbox: { borderRadius: 16, padding: 20, borderWidth: 1, borderColor: c.navy100, overflow: 'hidden' },
  zoomPill: { position: 'absolute', right: 12, bottom: 12, backgroundColor: 'rgba(12,19,48,0.6)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: c.navy100 },
  chipTxt: { color: c.navy800, fontSize: 14, fontWeight: '500' },
  close: { position: 'absolute', top: 48, right: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  factTxt: { color: c.navy600, fontSize: 14 },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.navy50, borderRadius: radius.md, padding: 12 },
  lock: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.mint100, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  box: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: c.navy100 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineTxt: { color: c.navy800, fontSize: 15, flex: 1 },
})
