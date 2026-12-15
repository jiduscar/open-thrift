import React, { useMemo, useState } from 'react'
import { FlatList, Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { collection, deleteDoc, doc, limit, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { Coins, Eye, EyeOff, Heart, HeartOff, MessageCircle, PackageOpen, Pencil, Phone, Plus, Trash2, Unlock } from 'lucide-react-native'
import { db } from '../firebase'
import { deleteUploadedImage, errMsg } from '../lib/api'
import { naira, timeAgo, tokensLeft } from '../lib/format'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useFavorites } from '../hooks/useFavorites'
import { useLiveQuery } from '../hooks/useLive'
import { Badge, Btn, Card, Chip, Confirm, Empty, Header, Loader } from '../components/ui'
import { c } from '../theme'

const waLink = (phone) => {
  let p = String(phone || '').replace(/\D/g, '')
  if (p.startsWith('0')) p = '234' + p.slice(1)
  return `https://wa.me/${p}`
}

function Thumb({ uri, size = 56 }) {
  return uri ? <Image source={{ uri }} style={{ width: size, height: size, borderRadius: 12, backgroundColor: c.navy50 }} /> : <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: c.navy50 }} />
}

export function Favorites({ navigation }) {
  const { favorites, loading, remove } = useFavorites()
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('saved')
  const [del, setDel] = useState(null)
  const unlockQ = useMemo(() => (user ? query(collection(db, 'users', user.uid, 'unlocks'), orderBy('createdAt', 'desc')) : null), [user?.uid])
  const { data: unlocks, loading: ul } = useLiveQuery(unlockQ, [unlockQ])
  const sorted = [...favorites].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
  const open = (id) => navigation.navigate('Item', { id })
  const confirmDelete = async () => {
    try { await deleteDoc(doc(db, 'users', user.uid, 'unlocks', del.id)); toast('Removed from your unlocked items.', 'success') } catch { toast('Could not remove it. Try again.', 'error') }
    setDel(null)
  }
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title="Favorites" sub={tab === 'saved' ? `${favorites.length} saved` : `${unlocks.length} unlocked`} />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 }}>
        <Chip label={`Saved ${favorites.length}`} active={tab === 'saved'} onPress={() => setTab('saved')} icon={<Heart size={14} color={c.navy700} />} />
        <Chip label={`Unlocked ${unlocks.length}`} active={tab === 'unlocked'} onPress={() => setTab('unlocked')} icon={<Unlock size={14} color={c.navy700} />} />
      </View>
      {tab === 'saved' ? (
        loading ? <Loader /> : !favorites.length ? <Empty icon={<Heart size={28} color={c.navy400} />} title="No favorites yet" text="Swipe right on items you love and they'll show up here." /> : (
          <FlatList data={sorted} keyExtractor={(f) => f.id} contentContainerStyle={{ padding: 16, gap: 10 }} renderItem={({ item: f }) => (
            <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 }}>
              <Pressable onPress={() => open(f.id)} style={{ flexDirection: 'row', flex: 1, gap: 12, alignItems: 'center' }}>
                <Thumb uri={f.image} size={64} />
                <View style={{ flex: 1 }}><Text style={{ fontWeight: '600', color: c.navy900 }} numberOfLines={2}>{f.title}</Text><Text style={{ fontWeight: '800', color: c.royal700 }}>{naira(f.price)}</Text></View>
              </Pressable>
              <Pressable onPress={() => remove(f.id)} hitSlop={8} style={{ padding: 8 }}><HeartOff size={20} color={c.royal700} /></Pressable>
            </Card>
          )} />
        )
      ) : ul ? <Loader /> : !unlocks.length ? <Empty icon={<Unlock size={28} color={c.navy400} />} title="Nothing unlocked yet" text="Items whose seller contact you unlock appear here." /> : (
        <FlatList data={unlocks} keyExtractor={(u) => u.id} contentContainerStyle={{ padding: 16, gap: 10 }} renderItem={({ item: u }) => (
          <Card style={{ padding: 12 }}>
            <Pressable onPress={() => open(u.productId || u.id)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Thumb uri={u.productImage} size={60} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600', color: c.navy900 }} numberOfLines={2}>{u.productTitle}</Text>
                <Text style={{ color: c.navy500, fontSize: 13 }}>{u.sellerName} · {u.sellerPhone}</Text>
              </View>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {u.sellerPhone ? <Btn small variant="dark" title="Call" icon={<Phone size={14} color="#fff" />} onPress={() => Linking.openURL(`tel:${u.sellerPhone}`)} /> : null}
              {u.sellerPhone ? <Btn small title="WhatsApp" icon={<MessageCircle size={14} color="#fff" />} style={{ backgroundColor: '#059669' }} onPress={() => Linking.openURL(waLink(u.sellerPhone))} /> : null}
              <Btn small variant="ghost" title="Remove" icon={<Trash2 size={14} color={c.navy800} />} onPress={() => setDel(u)} />
            </View>
          </Card>
        )} />
      )}
      <Confirm open={!!del} title={del?.productTitle || 'Remove?'} confirmLabel="Delete" onCancel={() => setDel(null)} onConfirm={confirmDelete} />
    </SafeAreaView>
  )
}

export function MyItems({ navigation }) {
  const { user } = useAuth()
  const toast = useToast()
  const q = useMemo(() => query(collection(db, 'products'), where('sellerId', '==', user.uid), orderBy('createdAt', 'desc')), [user.uid])
  const { data: items, loading } = useLiveQuery(q, [q])
  const [confirm, setConfirm] = useState(null)
  const toggle = async (p) => {
    const status = p.status === 'online' ? 'offline' : 'online'
    try { await updateDoc(doc(db, 'products', p.id), { status, updatedAt: serverTimestamp() }); toast(status === 'online' ? 'Item is now visible to buyers.' : 'Item taken offline.', 'success') } catch (e) { toast(errMsg(e), 'error') }
  }
  const remove = async () => {
    const p = confirm
    setConfirm(null)
    try { await deleteDoc(doc(db, 'products', p.id)); (p.images || []).forEach(deleteUploadedImage); toast('Item deleted.', 'success') } catch (e) { toast(errMsg(e), 'error') }
  }
  const online = items.filter((i) => i.status === 'online').length
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title="My items" sub={`${items.length} listed · ${online} online`} onBack={() => navigation.goBack()} right={<Btn small title="New" icon={<Plus size={15} color="#fff" />} onPress={() => navigation.navigate('Tabs', { screen: 'Sell' })} />} />
      {loading ? <Loader /> : !items.length ? <Empty icon={<PackageOpen size={28} color={c.navy400} />} title="No items yet" text="Turn your pre-loved items into cash." action={<Btn title="Sell an item" onPress={() => navigation.navigate('Tabs', { screen: 'Sell' })} />} /> : (
        <FlatList data={items} keyExtractor={(p) => p.id} contentContainerStyle={{ padding: 16, gap: 10 }} renderItem={({ item: p }) => (
          <Card style={{ padding: 12 }}>
            <Pressable onPress={() => navigation.navigate('Item', { id: p.id, product: p })} style={{ flexDirection: 'row', gap: 12 }}>
              <Thumb uri={p.images?.[0]} size={72} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: c.navy900 }} numberOfLines={2}>{p.title}</Text>
                <Text style={{ fontWeight: '800', color: c.navy900 }}>{naira(p.price)}</Text>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 }}>
                  <Badge text={p.status === 'online' ? 'Online' : 'Offline'} tone={p.status === 'online' ? 'green' : 'navy'} />
                  <Text style={{ color: c.navy400, fontSize: 12 }}>{p.unlockCount || 0} unlock{p.unlockCount === 1 ? '' : 's'} · {timeAgo(p.createdAt)}</Text>
                </View>
              </View>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <Btn small variant="ghost" title="Edit" icon={<Pencil size={14} color={c.navy800} />} onPress={() => navigation.navigate('EditItem', { id: p.id })} style={{ flex: 1 }} />
              <Btn small variant="ghost" title={p.status === 'online' ? 'Take offline' : 'Go online'} icon={p.status === 'online' ? <EyeOff size={14} color={c.navy800} /> : <Eye size={14} color={c.navy800} />} onPress={() => toggle(p)} style={{ flex: 1 }} />
              <Btn small variant="ghost" title="" icon={<Trash2 size={15} color={c.royal700} />} onPress={() => setConfirm(p)} style={{ paddingHorizontal: 12 }} />
            </View>
          </Card>
        )} />
      )}
      <Confirm open={!!confirm} title={confirm?.title || 'Delete item?'} confirmLabel="Delete" onCancel={() => setConfirm(null)} onConfirm={remove} />
    </SafeAreaView>
  )
}

const TABS = [['all', 'All'], ['purchase', 'Purchases'], ['unlock', 'Unlocks'], ['unlock_received', 'Received'], ['contacts', 'Contacts']]
export function Transactions({ navigation, route }) {
  const { user, profile } = useAuth()
  const [tab, setTab] = useState('all')
  const txQ = useMemo(() => query(collection(db, 'transactions'), where('uid', '==', user.uid), orderBy('createdAt', 'desc'), limit(200)), [user.uid])
  const { data: txs, loading } = useLiveQuery(txQ, [txQ])
  const unlockQ = useMemo(() => query(collection(db, 'users', user.uid, 'unlocks'), orderBy('createdAt', 'desc')), [user.uid])
  const { data: unlocks } = useLiveQuery(unlockQ, [unlockQ])
  const list = tab === 'all' ? txs : txs.filter((t) => t.type === tab)
  const spent = txs.filter((t) => t.type === 'purchase').reduce((n, t) => n + (t.amount || 0), 0)
  const label = (t) => (t.type === 'purchase' ? `Bought ${t.tokens} tokens` : t.type === 'unlock' ? `Unlocked: ${t.productTitle}` : t.type === 'expired' ? `${t.tokens} tokens expired` : t.type === 'unlock_received' ? `${t.buyerName || 'A buyer'} unlocked: ${t.productTitle}` : t.note || 'Adjustment')
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title="Transactions" sub="Token purchases and contact unlocks" onBack={route?.params?.tab ? undefined : () => navigation.goBack()} />
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 10 }}>
        {[['Balance', tokensLeft(profile)], ['Unlocked', unlocks.length], ['Spent', naira(spent)]].map(([k, v]) => <Card key={k} style={{ flex: 1, padding: 12 }}><Text style={{ fontSize: 12, color: c.navy400 }}>{k}</Text><Text style={{ fontSize: 20, fontWeight: '800', color: c.navy900 }}>{v}</Text></Card>)}
      </View>
      <View style={{ height: 46 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>{TABS.map(([k, l]) => <Chip key={k} label={l} active={tab === k} onPress={() => setTab(k)} />)}</ScrollView></View>
      {loading ? <Loader /> : tab === 'contacts' ? (
        <FlatList data={unlocks} keyExtractor={(u) => u.id} contentContainerStyle={{ padding: 16, gap: 10 }} ListEmptyComponent={<Empty title="No unlocked contacts" text="Contacts you unlock appear here." />} renderItem={({ item: u }) => (
          <Card style={{ padding: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}><Thumb uri={u.productImage} size={52} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }} numberOfLines={2}>{u.productTitle}</Text><Text style={{ color: c.navy500, fontSize: 13 }}>{u.sellerName} · {u.sellerPhone}</Text><Text style={{ color: c.navy400, fontSize: 12 }}>{u.sellerEmail}</Text></View></View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {u.sellerPhone ? <Btn small variant="dark" title="Call" icon={<Phone size={14} color="#fff" />} onPress={() => Linking.openURL(`tel:${u.sellerPhone}`)} /> : null}
              {u.sellerPhone ? <Btn small title="WhatsApp" icon={<MessageCircle size={14} color="#fff" />} style={{ backgroundColor: '#059669' }} onPress={() => Linking.openURL(waLink(u.sellerPhone))} /> : null}
            </View>
          </Card>
        )} />
      ) : (
        <FlatList data={list} keyExtractor={(t) => t.id} contentContainerStyle={{ padding: 16, gap: 8 }} ListEmptyComponent={<Empty icon={<Coins size={28} color={c.navy400} />} title="No transactions yet" />} renderItem={({ item: t }) => (
          <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '600', color: c.navy900 }} numberOfLines={2}>{label(t)}</Text><Text style={{ color: c.navy400, fontSize: 12 }}>{timeAgo(t.createdAt)}</Text></View>
            <View style={{ alignItems: 'flex-end' }}>
              {t.type === 'purchase' ? <Text style={{ fontWeight: '800', color: c.green }}>+{t.tokens}</Text> : (t.type === 'unlock' || t.type === 'expired') ? <Text style={{ fontWeight: '800', color: c.royal700 }}>-{t.tokens}</Text> : null}
              {t.amount ? <Text style={{ fontSize: 12, color: c.navy400 }}>{naira(t.amount)}</Text> : null}
            </View>
          </Card>
        )} />
      )}
    </SafeAreaView>
  )
}
