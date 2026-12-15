import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, FlatList, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { collection, deleteDoc, doc, limit, orderBy, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { Crosshair, Heart, LayoutGrid, Layers, RotateCcw, Search, SearchX, Undo2, X } from 'lucide-react-native'
import { db } from '../firebase'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { useToast } from '../contexts/ToastContext'
import { useFavorites } from '../hooks/useFavorites'
import { useLiveQuery } from '../hooks/useLive'
import { CONDITIONS, normCondition } from '../lib/format'
import { distanceKm, getPosition } from '../lib/geo'
import { Chip, Empty, Loader, Sheet } from '../components/ui'
import { Cover, GridCard } from '../components/Product'
import { c, shadow } from '../theme'

const SWIPE = 110
const RADII = [10, 25, 50, 100, 0]

function SwipeCard({ product, onSwipe, onOpen, depth, top }) {
  const { width } = useWindowDimensions()
  const pos = useRef(new Animated.ValueXY()).current
  const moved = useRef(false)
  const cb = useRef({ onSwipe, onOpen, product })
  cb.current = { onSwipe, onOpen, product }
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => top,
    onMoveShouldSetPanResponder: (_, g) => top && (Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6),
    onPanResponderGrant: () => { moved.current = false },
    onPanResponderMove: (e, g) => { if (Math.abs(g.dx) > 6) moved.current = true; pos.setValue({ x: g.dx, y: g.dy * 0.3 }) },
    onPanResponderRelease: (e, g) => {
      if (!moved.current && Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) { cb.current.onOpen(cb.current.product); return }
      if (Math.abs(g.dx) > SWIPE || Math.abs(g.vx) > 0.9) {
        const dir = g.dx > 0 ? 'right' : 'left'
        Animated.timing(pos, { toValue: { x: (dir === 'right' ? 1 : -1) * width * 1.3, y: g.dy }, duration: 180, useNativeDriver: true }).start(() => cb.current.onSwipe(dir))
      } else Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: true, friction: 6 }).start()
    },
    onPanResponderTerminate: () => Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start(),
  }), [top, width, pos])
  const rotate = pos.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-14deg', '0deg', '14deg'] })
  const likeOp = pos.x.interpolate({ inputRange: [0, SWIPE], outputRange: [0, 1], extrapolate: 'clamp' })
  const passOp = pos.x.interpolate({ inputRange: [-SWIPE, 0], outputRange: [1, 0], extrapolate: 'clamp' })
  const scale = 1 - depth * 0.05
  return (
    <Animated.View {...(top ? pan.panHandlers : {})} style={[StyleSheet.absoluteFill, { transform: top ? [{ translateX: pos.x }, { translateY: pos.y }, { rotate }] : [{ scale }, { translateY: depth * 12 }] }, shadow]}>
      <Cover product={product}>
        {top ? (
          <>
            <Animated.View style={[s.stamp, { right: 24, borderColor: '#34d399', opacity: likeOp }]}><Text style={[s.stampTxt, { color: '#34d399' }]}>SAVE</Text></Animated.View>
            <Animated.View style={[s.stamp, { left: 24, borderColor: '#fb7185', opacity: passOp }]}><Text style={[s.stampTxt, { color: '#fb7185' }]}>PASS</Text></Animated.View>
          </>
        ) : null}
      </Cover>
    </Animated.View>
  )
}

export default function Explore() {
  const nav = useNavigation()
  const { user, profile } = useAuth()
  const uid = user?.uid
  const toast = useToast()
  const { categories } = useSettings()
  const { ids: favIds, add: addFav, remove: removeFav, toggle } = useFavorites()
  const { width } = useWindowDimensions()
  const [view, setView] = useState('swipe')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [cond, setCond] = useState('')
  const [near, setNear] = useState(null)
  const [radius, setRadius] = useState(50)
  const [locOpen, setLocOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [guestPasses, setGuestPasses] = useState([])
  const [history, setHistory] = useState([])

  const productsQ = useMemo(() => query(collection(db, 'products'), where('status', '==', 'online'), orderBy('createdAt', 'desc'), limit(300)), [])
  const { data: raw, loading } = useLiveQuery(productsQ, [productsQ])
  const passQ = useMemo(() => (uid ? collection(db, 'users', uid, 'passes') : null), [uid])
  const { data: passes } = useLiveQuery(passQ, [uid])
  const passedIds = useMemo(() => new Set(uid ? passes.map((p) => p.id) : guestPasses), [passes, guestPasses, uid])

  const products = useMemo(() => {
    if (!near) return raw
    const withKm = raw.map((p) => ({ ...p, _km: p.geo ? distanceKm(near, p.geo) : null }))
    const inRange = radius ? withKm.filter((p) => p._km != null && p._km <= radius) : withKm
    return inRange.sort((a, b) => (a._km ?? 1e9) - (b._km ?? 1e9))
  }, [raw, near, radius])

  const matches = useCallback((p) => (!cat || p.category === cat) && (!cond || normCondition(p.condition) === cond), [cat, cond])
  const deck = useMemo(() => products.filter((p) => p.sellerId !== uid && !passedIds.has(p.id) && !favIds.has(p.id) && matches(p)), [products, uid, passedIds, favIds, matches])
  const grid = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return products.filter((p) => matches(p) && (!words.length || words.every((w) => `${p.title} ${p.description || ''} ${p.category || ''} ${p.lga} ${p.state}`.toLowerCase().includes(w))))
  }, [products, matches, q])

  const open = (p) => nav.navigate('Item', { id: p.id, product: p })
  const onSwipe = async (dir) => {
    const p = deck[0]
    if (!p) return
    if (!uid) {
      if (dir === 'right') return nav.navigate('Login')
      setGuestPasses((g) => [...g, p.id])
      return setHistory((h) => [...h.slice(-19), { dir, product: p }])
    }
    setHistory((h) => [...h.slice(-19), { dir, product: p }])
    try {
      if (dir === 'right') { await addFav(p); toast('Saved to Favorites', 'success') }
      else await setDoc(doc(db, 'users', uid, 'passes', p.id), { createdAt: serverTimestamp() })
    } catch { toast('Could not save that. Check your connection.', 'error') }
  }
  const undo = async () => {
    const last = history[history.length - 1]
    if (!last) return
    setHistory((h) => h.slice(0, -1))
    if (!uid) return setGuestPasses((g) => g.filter((id) => id !== last.product.id))
    try { last.dir === 'right' ? await removeFav(last.product.id) : await deleteDoc(doc(db, 'users', uid, 'passes', last.product.id)) } catch {}
  }
  const resetDeck = async () => {
    setHistory([]); setGuestPasses([])
    if (uid) await Promise.all(passes.map((p) => deleteDoc(doc(db, 'users', uid, 'passes', p.id)).catch(() => {})))
  }
  const goNear = async () => {
    setLocating(true)
    try { setNear(await getPosition()); setLocOpen(true) } catch (e) { toast(e.message, 'error') } finally { setLocating(false) }
  }
  const first = profile?.name?.split(' ')[0]

  const Header = (
    <View>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.hi}>{user ? `Hi ${first || 'there'}` : 'Welcome to Open Thrift'}</Text>
          <Text style={s.h1} numberOfLines={1}>Discover pre-loved finds</Text>
        </View>
        <View style={s.toggle}>
          {[['swipe', Layers], ['grid', LayoutGrid]].map(([v, Icon]) => (
            <Pressable key={v} onPress={() => setView(v)} style={[s.tg, view === v && { backgroundColor: c.navy100 }]}><Icon size={18} color={view === v ? c.navy900 : c.navy500} /></Pressable>
          ))}
        </View>
      </View>
      {view === 'grid' ? (
        <View style={s.search}><Search size={18} color={c.navy300} /><TextInput value={q} onChangeText={setQ} placeholder="Search items, places…" placeholderTextColor={c.navy300} style={{ flex: 1, fontSize: 16, color: c.navy900, paddingVertical: 8 }} />{q ? <Pressable onPress={() => setQ('')}><X size={18} color={c.navy400} /></Pressable> : null}</View>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        <Chip label={near ? (radius ? `Within ${radius} km` : 'Nearest first') : 'Near me'} active={!!near} icon={<Crosshair size={15} color={c.royal700} />} onPress={near ? () => setLocOpen(true) : goNear} />
        {['', ...categories].map((k) => <Chip key={k || 'all'} label={k || 'All'} active={cat === k} onPress={() => setCat(k)} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.chips, { paddingTop: 0 }]}>
        {['', ...CONDITIONS].map((k) => <Chip key={k || 'any'} label={k || 'Any condition'} active={cond === k} onPress={() => setCond(k)} />)}
      </ScrollView>
    </View>
  )

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      {view === 'grid' ? (
        loading ? <><View>{Header}</View><Loader /></> : (
          <FlatList
            data={grid}
            numColumns={2}
            keyExtractor={(p) => p.id}
            ListHeaderComponent={Header}
            columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 16 }}
            contentContainerStyle={{ paddingBottom: 24 }}
            ListEmptyComponent={<Empty icon={<SearchX size={28} color={c.navy400} />} title="No items found" text="Try different words, another category or condition." />}
            renderItem={({ item }) => <GridCard product={item} width={(width - 48) / 2} fav={favIds.has(item.id)} onFav={toggle} onOpen={open} />}
          />
        )
      ) : (
        <View style={{ flex: 1 }}>
          {Header}
          {loading ? <Loader /> : (
            <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: 12 }}>
              <View style={{ flex: 1 }}>
                {deck.length === 0 ? (
                  <Empty icon={<SearchX size={28} color={c.navy400} />} title="You're all caught up" text={near ? 'Nothing within this distance. Widen it.' : 'No more items right now. Reset the deck or check back soon.'} action={<Pressable onPress={resetDeck} style={s.reset}><RotateCcw size={16} color={c.navy800} /><Text style={{ fontWeight: '700', color: c.navy800 }}>Reset deck</Text></Pressable>} />
                ) : (
                  deck.slice(0, 3).map((p, i) => ({ p, i })).reverse().map(({ p, i }) => <SwipeCard key={p.id} product={p} depth={i} top={i === 0} onSwipe={onSwipe} onOpen={open} />)
                )}
              </View>
              <View style={s.actions}>
                <Pressable onPress={undo} disabled={!history.length} style={[s.act, { opacity: history.length ? 1 : 0.4 }]}><Undo2 size={22} color={c.gold500} /></Pressable>
                <Pressable onPress={() => deck[0] && onSwipe('left')} style={[s.act, s.actBig]}><X size={30} color={c.royal700} /></Pressable>
                <Pressable onPress={() => deck[0] && onSwipe('right')} style={[s.act, s.actBig]}><Heart size={28} color="#059669" /></Pressable>
                <Pressable onPress={resetDeck} style={s.act}><RotateCcw size={20} color={c.navy500} /></Pressable>
              </View>
              <Text style={s.hint}>Swipe right to save · left to pass · tap for details</Text>
            </View>
          )}
        </View>
      )}
      <Sheet open={locOpen} onClose={() => setLocOpen(false)} title="Distance">
        <Text style={{ color: c.navy500, marginBottom: 12 }}>Show items within:</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
          {RADII.map((r) => <Chip key={r} label={r ? `${r} km` : 'Anywhere'} active={radius === r} onPress={() => setRadius(r)} />)}
        </View>
        <Pressable onPress={() => { setNear(null); setLocOpen(false) }} style={{ paddingVertical: 12 }}><Text style={{ color: c.royal700, fontWeight: '700', textAlign: 'center' }}>Turn off Near me</Text></Pressable>
      </Sheet>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6 },
  hi: { fontSize: 17, fontWeight: '800', color: c.navy400 },
  h1: { fontSize: 24, fontWeight: '800', color: c.navy900 },
  toggle: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 999, padding: 3, borderWidth: 1, borderColor: c.navy100 },
  tg: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 16, marginHorizontal: 16, marginVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: c.navy100 },
  chips: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  stamp: { position: 'absolute', top: 40, borderWidth: 4, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: 'rgba(0,0,0,0.35)' },
  stampTxt: { fontSize: 28, fontWeight: '900', letterSpacing: 2 },
  actions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18, paddingVertical: 12 },
  act: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', ...shadow, elevation: 2 },
  actBig: { width: 62, height: 62, borderRadius: 31 },
  hint: { textAlign: 'center', color: c.navy400, fontSize: 12 },
  reset: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: c.gold200, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 14 },
})
