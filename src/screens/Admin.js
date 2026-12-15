import React, { useEffect, useMemo, useState } from 'react'
import { FlatList, Pressable, ScrollView, View } from 'react-native'
import { Text, TextInput } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { collection, deleteDoc, doc, getCountFromServer, getDocs, limit, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { BarChart3, Ban, Megaphone, MessageSquare, Package, Search, Users } from 'lucide-react-native'
import { db } from '../firebase'
import { api, errMsg } from '../lib/api'
import { naira, listTime } from '../lib/format'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useLiveQuery } from '../hooks/useLive'
import { Avatar, Badge, Btn, Card, Chip, Confirm, Empty, Field, Header, Loader, Row } from '../components/ui'
import Picker from '../components/Picker'
import { c } from '../theme'

const Guard = ({ children, navigation, title, sub }) => {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <SafeAreaView style={{ flex: 1 }}><Header title="Admin" onBack={() => navigation.goBack()} /><Empty title="Admins only" /></SafeAreaView>
  return <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}><Header title={title} sub={sub} onBack={() => navigation.goBack()} />{children}</SafeAreaView>
}

export function Admin({ navigation }) {
  const [s, setS] = useState({})
  const openQ = useMemo(() => query(collection(db, 'supportMessages'), where('resolved', '==', false)), [])
  const { data: open } = useLiveQuery(openQ, [openQ])
  useEffect(() => {
    const count = async (q) => { try { return (await getCountFromServer(q)).data().count } catch { return (await getDocs(q)).size } }
    const put = (k, p) => p.then((v) => setS((x) => ({ ...x, [k]: v }))).catch(() => {})
    put('users', count(collection(db, 'users')))
    put('products', count(collection(db, 'products')))
    put('online', count(query(collection(db, 'products'), where('status', '==', 'online'))))
    put('unlocks', count(query(collection(db, 'transactions'), where('type', '==', 'unlock'))))
    put('revenue', getDocs(query(collection(db, 'transactions'), where('type', '==', 'purchase'))).then((q) => q.docs.reduce((n, d) => n + (Number(d.data().amount) || 0), 0)))
  }, [])
  const stat = (k, v) => <Card key={k} style={{ width: '48%', padding: 14 }}><Text style={{ color: c.navy400, fontSize: 12 }}>{k}</Text><Text style={{ fontSize: 22, fontWeight: '800', color: c.navy900 }}>{v ?? '…'}</Text></Card>
  return (
    <Guard navigation={navigation} title="Admin" sub="Open Thrift control panel">
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
          {stat('Users', s.users)}{stat('Listings', s.products)}{stat('Online now', s.online)}{stat('Unlocks', s.unlocks)}{stat('Token revenue', s.revenue != null ? naira(s.revenue) : null)}{stat('Open support', open.length)}
        </View>
        <Card>
          <Row icon={<Users size={18} color={c.navy700} />} label="Users" onPress={() => navigation.navigate('AdminUsers')} />
          <Row icon={<Package size={18} color={c.navy700} />} label="Listings" onPress={() => navigation.navigate('AdminListings')} />
          <Row icon={<MessageSquare size={18} color={c.navy700} />} label="Support messages" hint={open.length ? `${open.length} open` : ''} onPress={() => navigation.navigate('AdminSupport')} />
          <Row icon={<Megaphone size={18} color={c.navy700} />} label="Send notification" onPress={() => navigation.navigate('AdminBroadcast')} last />
        </Card>
      </ScrollView>
    </Guard>
  )
}

export function AdminUsers({ navigation }) {
  const toast = useToast()
  const { user: me } = useAuth()
  const q = useMemo(() => query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(2000)), [])
  const { data: users, loading } = useLiveQuery(q, [q])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [sel, setSel] = useState(new Set())
  const [bulk, setBulk] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [tokUser, setTokUser] = useState(null)
  const [delta, setDelta] = useState('')
  const list = useMemo(() => {
    const t = search.trim().toLowerCase()
    return users.filter((u) => {
      if (filter === 'warned' && !(u.warnings > 0)) return false
      if (filter === 'suspended' && !u.disabled) return false
      return !t || `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(t)
    })
  }, [users, search, filter])
  const flip = (id) => setSel((s0) => { const n = new Set(s0); n.has(id) ? n.delete(id) : n.add(id); return n })
  const runBulk = async () => {
    setBusy(true)
    try {
      const r = await api.adminSetSuspended({ uids: [...sel], suspended: bulk === 'suspend', reason: reason.trim() })
      toast(`${bulk === 'suspend' ? 'Suspended' : 'Reinstated'} ${r?.count ?? sel.size} user(s).`, 'success')
      setSel(new Set()); setBulk(null); setReason('')
    } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  const adjust = async () => {
    const d = Number(delta)
    if (!d) return toast('Enter a number, e.g. 5 or -2.', 'error')
    try { await api.adminAdjustTokens({ uid: tokUser.id, delta: d, note: 'Admin adjustment' }); toast('Tokens updated.', 'success'); setTokUser(null); setDelta('') } catch (e) { toast(errMsg(e), 'error') }
  }
  return (
    <Guard navigation={navigation} title="Users" sub={`${users.length} total`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 14, marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: c.navy100 }}><Search size={17} color={c.navy300} /><TextInput value={search} onChangeText={setSearch} placeholder="Search name, email, phone" placeholderTextColor={c.navy300} style={{ flex: 1, paddingVertical: 8, fontSize: 15, color: c.navy900 }} /></View>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 }}>{[['all', 'All'], ['warned', 'Warned'], ['suspended', 'Suspended']].map(([k, l]) => <Chip key={k} label={l} active={filter === k} onPress={() => setFilter(k)} />)}</View>
      {sel.size ? <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8, alignItems: 'center' }}><Text style={{ fontWeight: '700', color: c.navy800, flex: 1 }}>{sel.size} selected</Text><Btn small title="Suspend" onPress={() => setBulk('suspend')} /><Btn small variant="ghost" title="Unsuspend" onPress={() => setBulk('unsuspend')} /></View> : null}
      {loading ? <Loader /> : (
        <FlatList data={list} keyExtractor={(u) => u.id} contentContainerStyle={{ padding: 16, gap: 8 }} renderItem={({ item: u }) => (
          <Pressable onPress={() => flip(u.id)} onLongPress={() => setTokUser(u)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: sel.has(u.id) ? c.royal50 : '#fff', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: sel.has(u.id) ? c.royal600 : c.navy100 }}>
            <Avatar name={u.name || '?'} photo={u.photoURL} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: c.navy900 }} numberOfLines={1}>{u.name} {u.role === 'admin' ? '· admin' : ''}</Text>
              <Text style={{ color: c.navy500, fontSize: 12 }} numberOfLines={1}>{u.email}{u.phone ? ' · ' + u.phone : ''}</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>{u.disabled ? <Badge text="Suspended" tone="red" /> : null}{u.warnings > 0 ? <Badge text={`${u.warnings} warning${u.warnings === 1 ? '' : 's'}`} /> : null}<Badge text={`${u.tokens ?? 0} tokens`} tone="navy" /></View>
            </View>
          </Pressable>
        )} />
      )}
      <Text style={{ textAlign: 'center', color: c.navy400, fontSize: 12, padding: 6 }}>Tap to select · long-press to adjust tokens</Text>
      <Confirm open={!!bulk} title={bulk === 'suspend' ? `Suspend ${sel.size} user(s)?` : `Reinstate ${sel.size} user(s)?`} confirmLabel={bulk === 'suspend' ? 'Suspend' : 'Reinstate'} onCancel={() => setBulk(null)} onConfirm={runBulk} busy={busy}>
        {bulk === 'suspend' ? <Field label="Reason (shown to the user)" value={reason} onChangeText={setReason} /> : null}
      </Confirm>
      <Confirm open={!!tokUser} title={`Adjust tokens: ${tokUser?.name || ''}`} confirmLabel="Apply" danger={false} onCancel={() => setTokUser(null)} onConfirm={adjust}>
        <Field label="Add or remove (e.g. 5 or -2)" value={delta} onChangeText={setDelta} keyboardType="numbers-and-punctuation" />
      </Confirm>
    </Guard>
  )
}

export function AdminListings({ navigation }) {
  const toast = useToast()
  const q = useMemo(() => query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(500)), [])
  const { data: items, loading } = useLiveQuery(q, [q])
  const [search, setSearch] = useState('')
  const [del, setDel] = useState(null)
  const list = items.filter((p) => !search.trim() || `${p.title} ${p.sellerName}`.toLowerCase().includes(search.trim().toLowerCase()))
  return (
    <Guard navigation={navigation} title="Listings" sub={`${items.length} items`}>
      <View style={{ marginHorizontal: 16, marginBottom: 8, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: c.navy100 }}><TextInput value={search} onChangeText={setSearch} placeholder="Search title or seller" placeholderTextColor={c.navy300} style={{ paddingVertical: 9, fontSize: 15, color: c.navy900 }} /></View>
      {loading ? <Loader /> : (
        <FlatList data={list} keyExtractor={(p) => p.id} contentContainerStyle={{ padding: 16, gap: 8 }} renderItem={({ item: p }) => (
          <Card style={{ padding: 12 }}>
            <Pressable onPress={() => navigation.navigate('Item', { id: p.id, product: p })}><Text style={{ fontWeight: '700', color: c.navy900 }} numberOfLines={1}>{p.title}</Text><Text style={{ color: c.navy500, fontSize: 12 }}>{p.sellerName} · {naira(p.price)} · {p.status}</Text></Pressable>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Btn small variant="ghost" title={p.status === 'online' ? 'Take offline' : 'Go online'} onPress={() => updateDoc(doc(db, 'products', p.id), { status: p.status === 'online' ? 'offline' : 'online', updatedAt: serverTimestamp() }).catch((e) => toast(errMsg(e), 'error'))} style={{ flex: 1 }} />
              <Btn small variant="ghost" title="Delete" onPress={() => setDel(p)} style={{ flex: 1 }} />
            </View>
          </Card>
        )} />
      )}
      <Confirm open={!!del} title={del?.title || 'Delete?'} onCancel={() => setDel(null)} onConfirm={async () => { const p = del; setDel(null); try { await deleteDoc(doc(db, 'products', p.id)); toast('Deleted.', 'success') } catch (e) { toast(errMsg(e), 'error') } }} />
    </Guard>
  )
}

export function AdminSupport({ navigation }) {
  const toast = useToast()
  const q = useMemo(() => query(collection(db, 'supportMessages'), orderBy('createdAt', 'desc'), limit(300)), [])
  const { data: msgs, loading } = useLiveQuery(q, [q])
  const [openId, setOpenId] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const m = msgs.find((x) => x.id === openId)
  const thread = (x) => {
    if (Array.isArray(x.messages) && x.messages.length) return x.messages
    const out = []
    if (x.message) out.push({ from: 'user', text: x.message, at: x.createdAt })
    if (x.reply) out.push({ from: 'admin', text: x.reply, at: x.repliedAt })
    return out
  }
  const reply = async () => {
    setBusy(true)
    try { await api.adminReplySupport({ id: m.id, message: text.trim(), images: [] }); toast('Reply sent.', 'success'); setText('') } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  if (m) return (
    <Guard navigation={{ goBack: () => setOpenId(null) }} title={m.subject || 'Support'} sub={`${m.name} · ${m.email}`}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
        {thread(m).map((x, i) => <View key={i} style={{ alignSelf: x.from === 'admin' ? 'flex-end' : 'flex-start', maxWidth: '88%', backgroundColor: x.from === 'admin' ? c.royal600 : '#fff', borderRadius: 16, padding: 12 }}><Text style={{ color: x.from === 'admin' ? '#fff' : c.navy800 }}>{x.text}</Text></View>)}
        <Field multiline value={text} onChangeText={setText} placeholder="Write a reply…" />
        <Btn title="Send reply" onPress={reply} loading={busy} disabled={text.trim().length < 2} />
        <Btn variant="ghost" title={m.resolved ? 'Reopen' : 'Mark resolved'} onPress={() => updateDoc(doc(db, 'supportMessages', m.id), { resolved: !m.resolved })} />
      </ScrollView>
    </Guard>
  )
  return (
    <Guard navigation={navigation} title="Support" sub={`${msgs.filter((x) => !x.resolved).length} open`}>
      {loading ? <Loader /> : <FlatList data={msgs} keyExtractor={(x) => x.id} contentContainerStyle={{ padding: 16, gap: 8 }} ListEmptyComponent={<Empty title="No messages" />} renderItem={({ item: x }) => (
        <Pressable onPress={() => { setOpenId(x.id); if (x.adminUnread) updateDoc(doc(db, 'supportMessages', x.id), { adminUnread: false }).catch(() => {}) }} style={{ backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: x.adminUnread ? c.royal600 : c.navy100 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontWeight: '700', color: c.navy900, flex: 1 }} numberOfLines={1}>{x.subject}</Text>{x.resolved ? <Badge text="Resolved" tone="green" /> : null}</View>
          <Text style={{ color: c.navy500, fontSize: 12 }}>{x.name} · {listTime(x.createdAt)}</Text>
        </Pressable>
      )} />}
    </Guard>
  )
}

export function AdminBroadcast({ navigation }) {
  const toast = useToast()
  const [f, setF] = useState({ title: '', body: '', email: false, audience: 'all', maxTokens: 2, link: '/notifications?tab=inbox', uid: '' })
  const [busy, setBusy] = useState(false)
  const AUD = [['all', 'Everyone'], ['sellers', 'Sellers'], ['buyers', 'Buyers'], ['lowTokens', 'Low on tokens']]
  const send = async () => {
    if (f.title.trim().length < 2 || f.body.trim().length < 2) return toast('Add a title and message.', 'error')
    setBusy(true)
    try { const r = await api.adminBroadcast({ ...f, maxTokens: Number(f.maxTokens || 0) }); toast(`Sent to ${r.count} user(s).`, 'success'); setF({ ...f, title: '', body: '' }) } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  return (
    <Guard navigation={navigation} title="Send notification">
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Card style={{ padding: 16 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: c.navy700, marginBottom: 6 }}>Audience</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>{AUD.map(([k, l]) => <Chip key={k} label={l} active={f.audience === k} onPress={() => setF({ ...f, audience: k })} />)}</View>
          <Field label="Title" value={f.title} onChangeText={(v) => setF({ ...f, title: v })} maxLength={80} />
          <Field label="Message" multiline value={f.body} onChangeText={(v) => setF({ ...f, body: v })} maxLength={500} />
          <Btn title="Send" onPress={send} loading={busy} />
        </Card>
      </ScrollView>
    </Guard>
  )
}
