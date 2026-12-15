import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, FlatList, Image, Linking, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Text } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { doc, onSnapshot } from 'firebase/firestore'
import { Coins, Heart, Lock, Mail, MapPin, MessageCircle, Pencil, Phone, Share2, Truck, User } from 'lucide-react-native'
import { db } from '../firebase'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { useToast } from '../contexts/ToastContext'
import { useFavorites } from '../hooks/useFavorites'
import { useLiveDoc } from '../hooks/useLive'
import { isAsIs, naira, normCondition, timeAgo, tokenCost } from '../lib/format'
import { formatDistance } from '../lib/geo'
import { SITE } from '../config'
import { Badge, Btn, Header, Loader } from '../components/ui'
import { Avatar } from '../components/ui'
import { c, radius } from '../theme'

const waLink = (phone) => {
  let p = String(phone || '').replace(/\D/g, '')
  if (p.startsWith('0')) p = '234' + p.slice(1)
  return `https://wa.me/${p}`
}

function Gallery({ images = [] }) {
  const { width } = useWindowDimensions()
  const [i, setI] = useState(0)
  if (!images.length) return <View style={{ width, height: width * 0.8, backgroundColor: c.navy100, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.navy300 }}>No photo</Text></View>
  return (
    <View>
      <FlatList data={images} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(u, k) => u + k}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => <Image source={{ uri: item }} style={{ width, height: width * 0.9, backgroundColor: c.navy100 }} resizeMode="cover" />} />
      {images.length > 1 ? (
        <View style={s.dots}>{images.map((_, k) => <View key={k} style={[s.dot, k === i && { backgroundColor: '#fff', width: 18 }]} />)}</View>
      ) : null}
    </View>
  )
}

export default function Item({ route, navigation }) {
  const { id } = route.params
  const { user } = useAuth()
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

  return (
    <View style={{ flex: 1, backgroundColor: c.cream }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Gallery images={product.images} />
        <SafeAreaView edges={['top']} style={s.floating} pointerEvents="box-none">
          <Header title="" onBack={() => navigation.goBack()} right={
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={share} style={s.round}><Share2 size={19} color={c.navy800} /></Pressable>
              {!owner ? <Pressable onPress={() => toggle(product)} style={s.round}><Heart size={19} color={c.royal700} fill={favIds.has(id) ? c.royal700 : 'transparent'} /></Pressable> : null}
            </View>} />
        </SafeAreaView>

        <View style={{ padding: 18, gap: 14 }}>
          <View>
            <Text style={s.title}>{product.title}</Text>
            <Text style={s.price}>{naira(product.price)}</Text>
            {product.condition ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <Text style={{ color: c.navy500 }}>Condition: <Text style={{ fontWeight: '700', color: c.navy800 }}>{normCondition(product.condition)}</Text></Text>
                {isAsIs(product.condition) ? <Badge text="Sold as is" /> : null}
              </View>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            <View style={s.fact}><MapPin size={16} color={c.royal700} /><Text style={s.factTxt}>{product.lga}, {product.state}{product._km != null ? ` · ${formatDistance(product._km, product.geo?.precision)}` : ''}</Text></View>
            {product.delivery ? <View style={s.fact}><Truck size={16} color={c.royal700} /><Text style={s.factTxt}>{product.delivery}</Text></View> : null}
          </View>

          {product.description ? <Text style={{ color: c.navy700, lineHeight: 22, fontSize: 15 }}>{product.description}</Text> : null}

          <Pressable disabled={!reveal} onPress={() => navigation.navigate('Seller', { id: product.sellerId })} style={s.seller}>
            {reveal ? <Avatar name={sellerName} photo={pub?.photoURL} size={42} /> : <View style={[s.lock]}><Lock size={17} color={c.mint700} /></View>}
            <Text style={{ flex: 1, color: c.navy600, fontSize: 14 }}>
              {reveal ? <>Listed by <Text style={{ fontWeight: '800', color: c.navy900 }}>{sellerName}</Text>{'\n'}</> : <>Seller name shown after you unlock{'\n'}</>}
              {timeAgo(product.createdAt)}
            </Text>
          </Pressable>

          {owner ? (
            <Btn title="Edit this item" icon={<Pencil size={18} color="#fff" />} onPress={() => navigation.navigate('EditItem', { id })} />
          ) : !user ? (
            <View style={s.box}>
              <Text style={{ fontWeight: '800', color: c.navy900 }}>Log in to contact the seller</Text>
              <Text style={{ color: c.navy500, marginVertical: 6 }}>Create a free account to save items and unlock seller contacts.</Text>
              <Btn title="Log in" onPress={() => navigation.navigate('Login')} />
            </View>
          ) : ul ? <Loader /> : unlock ? (
            <View style={[s.box, { backgroundColor: '#ecfdf5', borderColor: '#d1fae5' }]}>
              <Text style={{ fontWeight: '800', color: '#065f46', marginBottom: 10 }}>Seller contact unlocked</Text>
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
            <View style={s.box}>
              <Text style={{ color: c.navy600, marginBottom: 12 }}>Unlock the seller's phone and email for <Text style={{ fontWeight: '800', color: c.navy900 }}>{cost} token{cost > 1 ? 's' : ''}</Text>.</Text>
              <Btn title={`Unlock for ${cost} token${cost > 1 ? 's' : ''}`} icon={<Coins size={18} color="#fff" />} onPress={() => Alert.alert('Unlock contact?', `This uses ${cost} token${cost > 1 ? 's' : ''}.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Unlock', onPress: unlockNow }])} loading={busy} />
              <Pressable onPress={() => navigation.navigate('Tokens')} style={{ marginTop: 12 }}><Text style={{ textAlign: 'center', color: c.royal700, fontWeight: '700' }}>Buy tokens</Text></Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  floating: { position: 'absolute', top: 0, left: 0, right: 0 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  title: { fontSize: 24, fontWeight: '800', color: c.navy900 },
  price: { fontSize: 28, fontWeight: '800', color: c.navy900, marginTop: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  factTxt: { color: c.navy600, fontSize: 14 },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.navy50, borderRadius: radius.md, padding: 12 },
  lock: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.mint100, alignItems: 'center', justifyContent: 'center' },
  box: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: c.navy100 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineTxt: { color: c.navy800, fontSize: 15, flex: 1 },
})
