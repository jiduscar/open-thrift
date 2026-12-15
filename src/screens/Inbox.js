import React, { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text, TextInput } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { launchImageLibrary } from 'react-native-image-picker'
import { doc, updateDoc, writeBatch } from 'firebase/firestore'
import { Archive, Bell, Inbox as InboxIcon, ImagePlus, MailOpen, Search, Send, Star, Trash2, X } from 'lucide-react-native'
import { db } from '../firebase'
import { api, errMsg, uploadImages } from '../lib/api'
import { fullTime, listTime } from '../lib/format'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useInbox } from '../hooks/useInbox'
import { Avatar, Chip, Confirm, Empty, Header, Loader, Spinner } from '../components/ui'
import { c, radius } from '../theme'

const FILTERS = [['all', 'All'], ['unread', 'Unread'], ['starred', 'Starred'], ['archived', 'Archived']]

export default function Inbox({ navigation }) {
  const { user } = useAuth()
  const toast = useToast()
  const { alerts, threads, loading } = useInbox()
  const [tab, setTab] = useState('alerts')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [askDelete, setAskDelete] = useState(null)
  const alertsUnread = alerts.filter((n) => !n.read)
  const inboxUnread = threads.filter((t) => !t.archived).reduce((n, t) => n + t.unread, 0)

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return threads.filter((t) => {
      if (filter === 'archived' ? !t.archived : t.archived) return false
      if (filter === 'unread' && !t.unread) return false
      if (filter === 'starred' && !t.starred) return false
      return !q || t.subject.toLowerCase().includes(q) || t.messages.some((m) => (m.body || '').toLowerCase().includes(q))
    })
  }, [threads, filter, search])

  const batch = async (thread, fn) => {
    try { const b = writeBatch(db); thread.messages.forEach((m) => fn(b, doc(db, 'users', user.uid, 'notifications', m.id), m)); await b.commit() } catch { toast('Could not update. Please try again.', 'error') }
  }
  const markAll = async () => {
    const b = writeBatch(db)
    alertsUnread.forEach((n) => b.update(doc(db, 'users', user.uid, 'notifications', n.id), { read: true }))
    await b.commit().catch(() => {})
  }
  const openAlert = (n) => {
    if (!n.read) updateDoc(doc(db, 'users', user.uid, 'notifications', n.id), { read: true }).catch(() => {})
    const l = n.link || ''
    if (l.startsWith('/item/')) navigation.navigate('Item', { id: l.replace('/item/', '') })
    else if (l.startsWith('/transactions')) navigation.navigate('Transactions')
    else if (l.startsWith('/tokens')) navigation.navigate('Tokens')
    else if (l.startsWith('/my-items')) navigation.navigate('MyItems')
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title="Notifications" onBack={() => navigation.goBack()} right={tab === 'alerts' && alertsUnread.length ? <Pressable onPress={markAll}><Text style={{ color: c.royal700, fontWeight: '700' }}>Mark all read</Text></Pressable> : null} />
      <View style={s.seg}>
        {[['alerts', 'Notifications', Bell, alertsUnread.length], ['inbox', 'Inbox', InboxIcon, inboxUnread]].map(([k, l, Icon, n]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[s.segBtn, tab === k && { backgroundColor: c.royal600 }]}>
            <Icon size={16} color={tab === k ? '#fff' : c.navy600} />
            <Text style={{ fontWeight: '700', color: tab === k ? '#fff' : c.navy600 }}>{l}</Text>
            {n ? <View style={s.count}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{n}</Text></View> : null}
          </Pressable>
        ))}
      </View>
      {loading ? <Loader /> : tab === 'alerts' ? (
        <FlatList data={alerts} keyExtractor={(n) => n.id} contentContainerStyle={{ padding: 16, gap: 8 }} ListEmptyComponent={<Empty icon={<Bell size={28} color={c.navy400} />} title="No notifications" text="Alerts about your items and tokens show up here." />}
          renderItem={({ item: n }) => (
            <Pressable onPress={() => openAlert(n)} style={[s.alert, !n.read && { borderColor: c.royal300 || c.navy300, backgroundColor: c.royal50 }]}>
              {!n.read ? <View style={s.dot} /> : null}
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: c.navy900 }}>{n.title}</Text>{n.body ? <Text style={{ color: c.navy600, marginTop: 2 }}>{n.body}</Text> : null}<Text style={{ color: c.navy400, fontSize: 12, marginTop: 4 }}>{listTime(n.createdAt)}</Text></View>
            </Pressable>
          )} />
      ) : (
        <>
          <View style={s.search}><Search size={17} color={c.navy300} /><TextInput value={search} onChangeText={setSearch} placeholder="Search messages" placeholderTextColor={c.navy300} style={{ flex: 1, fontSize: 15, paddingVertical: 8, color: c.navy900 }} />{search ? <Pressable onPress={() => setSearch('')}><X size={17} color={c.navy400} /></Pressable> : null}</View>
          <View style={{ height: 46 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>{FILTERS.map(([k, l]) => <Chip key={k} label={l} active={filter === k} onPress={() => setFilter(k)} />)}</ScrollView></View>
          <FlatList data={visible} keyExtractor={(t) => t.id} contentContainerStyle={{ paddingBottom: 20 }} ListEmptyComponent={<Empty icon={<InboxIcon size={28} color={c.navy400} />} title="Nothing here" text="Replies from our team appear in your Inbox." />}
            renderItem={({ item: t }) => {
              const admin = t.last?.from !== 'user'
              return (
                <Pressable onPress={() => navigation.navigate('Thread', { threadId: t.id })} style={[s.thread, t.unread ? { backgroundColor: '#fff' } : null]}>
                  <Avatar name={admin ? 'Open Thrift' : 'You'} size={42} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontWeight: t.unread ? '800' : '600', color: c.navy900, flex: 1 }} numberOfLines={1}>{t.subject}</Text>
                      <Text style={{ color: c.navy400, fontSize: 12 }}>{listTime(t.last?.createdAt)}</Text>
                    </View>
                    <Text style={{ color: c.navy500, marginTop: 2 }} numberOfLines={1}>{admin ? '' : 'You: '}{t.last?.body}</Text>
                  </View>
                  <Pressable hitSlop={8} onPress={() => batch(t, (b, ref) => b.update(ref, { starred: !t.starred }))}><Star size={20} color={t.starred ? c.gold500 : c.navy200} fill={t.starred ? c.gold400 : 'transparent'} /></Pressable>
                </Pressable>
              )
            }} />
        </>
      )}
      <Confirm open={!!askDelete} title="Delete conversation?" onCancel={() => setAskDelete(null)} onConfirm={() => { const t = askDelete; setAskDelete(null); batch(t, (b, ref) => b.delete(ref)) }} />
    </SafeAreaView>
  )
}

export function Thread({ route, navigation }) {
  const { threadId } = route.params
  const { user, profile } = useAuth()
  const toast = useToast()
  const { threads, loading } = useInbox()
  const thread = threads.find((t) => t.id === threadId)
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [askDelete, setAskDelete] = useState(false)
  const scroll = useRef(null)
  const myName = profile?.name || user.displayName || 'You'

  useEffect(() => {
    if (!thread || !thread.unread) return
    const b = writeBatch(db)
    thread.messages.filter((m) => !m.read).forEach((m) => b.update(doc(db, 'users', user.uid, 'notifications', m.id), { read: true }))
    b.commit().catch(() => {})
  }, [thread?.id, thread?.unread]) // eslint-disable-line react-hooks/exhaustive-deps

  const batch = async (fn) => {
    try { const b = writeBatch(db); thread.messages.forEach((m) => fn(b, doc(db, 'users', user.uid, 'notifications', m.id), m)); await b.commit() } catch { toast('Could not update. Please try again.', 'error') }
  }
  const send = async () => {
    setBusy(true)
    try {
      const images = files.length ? await uploadImages(files) : []
      await api.replyThread({ threadId, message: text.trim(), images })
      setText(''); setFiles([])
    } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  const attach = async () => {
    const r = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 3 - files.length })
    if (r.assets) setFiles((f) => [...f, ...r.assets].slice(0, 3))
  }

  if (loading) return <Loader />
  if (!thread) return <SafeAreaView style={{ flex: 1, backgroundColor: c.cream }}><Header title="Conversation" onBack={() => navigation.goBack()} /><Empty title="Conversation not found" text="It may have been deleted." /></SafeAreaView>
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title={thread.subject} sub={`${thread.messages.length} message${thread.messages.length === 1 ? '' : 's'}`} onBack={() => navigation.goBack()} right={
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <Pressable style={s.ic} onPress={() => batch((b, ref) => b.update(ref, { starred: !thread.starred }))}><Star size={19} color={thread.starred ? c.gold500 : c.navy500} fill={thread.starred ? c.gold400 : 'transparent'} /></Pressable>
          <Pressable style={s.ic} onPress={() => { batch((b, ref) => b.update(ref, { archived: !thread.archived })); navigation.goBack() }}><Archive size={19} color={c.navy500} /></Pressable>
          <Pressable style={s.ic} onPress={() => batch((b, ref, m) => { if (m.id === thread.last.id) b.update(ref, { read: false }) }).then(() => navigation.goBack())}><MailOpen size={19} color={c.navy500} /></Pressable>
          <Pressable style={s.ic} onPress={() => setAskDelete(true)}><Trash2 size={19} color={c.royal700} /></Pressable>
        </View>} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView ref={scroll} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ padding: 16, gap: 12 }}>
          {thread.messages.map((m) => {
            const mine = m.from === 'user'
            return (
              <View key={m.id} style={[s.msg, mine && { alignSelf: 'flex-end', backgroundColor: c.royal600 }]}>
                <Text style={{ fontSize: 11, color: mine ? 'rgba(255,255,255,0.8)' : c.navy400, marginBottom: 3 }}>{mine ? myName : 'Open Thrift'} · {fullTime(m.createdAt)}</Text>
                <Text style={{ color: mine ? '#fff' : c.navy800, fontSize: 15, lineHeight: 21 }}>{m.body}</Text>
                {(m.images || []).map((u) => <Image key={u} source={{ uri: u }} style={{ width: 200, height: 150, borderRadius: 10, marginTop: 8 }} />)}
              </View>
            )
          })}
        </ScrollView>
        {thread.replyable ? (
          <View style={s.composer}>
            {files.length ? <ScrollView horizontal style={{ marginBottom: 6 }}>{files.map((f, k) => <View key={f.uri} style={{ marginRight: 8 }}><Image source={{ uri: f.uri }} style={{ width: 56, height: 56, borderRadius: 10 }} /><Pressable onPress={() => setFiles(files.filter((_, i) => i !== k))} style={s.rm}><X size={12} color="#fff" /></Pressable></View>)}</ScrollView> : null}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              <Pressable onPress={attach} disabled={files.length >= 3} style={s.ic}><ImagePlus size={22} color={c.navy500} /></Pressable>
              <TextInput value={text} onChangeText={setText} multiline placeholder="Write a reply…" placeholderTextColor={c.navy300} style={s.reply} />
              <Pressable onPress={send} disabled={busy || text.trim().length < 2} style={[s.send, (busy || text.trim().length < 2) && { opacity: 0.5 }]}>{busy ? <Spinner size="small" /> : <Send size={20} color="#fff" />}</Pressable>
            </View>
          </View>
        ) : <Text style={{ textAlign: 'center', color: c.navy400, padding: 12 }}>This is a one-way message.</Text>}
      </KeyboardAvoidingView>
      <Confirm open={askDelete} title="Delete conversation?" onCancel={() => setAskDelete(false)} onConfirm={async () => { setAskDelete(false); await batch((b, ref) => b.delete(ref)); navigation.goBack() }} />
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 999, padding: 4, marginHorizontal: 16, marginBottom: 10, borderWidth: 1, borderColor: c.navy100 },
  segBtn: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 999 },
  count: { backgroundColor: c.royal700, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  alert: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: c.navy100 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: c.royal600, marginTop: 5 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 14, marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: c.navy100 },
  thread: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: c.navy50 },
  ic: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  msg: { maxWidth: '86%', backgroundColor: '#fff', borderRadius: 18, padding: 12, alignSelf: 'flex-start', borderWidth: 1, borderColor: c.navy100 },
  composer: { padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: c.navy100 },
  reply: { flex: 1, maxHeight: 120, minHeight: 42, backgroundColor: c.navy50, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: c.navy900 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.royal600, alignItems: 'center', justifyContent: 'center' },
  rm: { position: 'absolute', top: -4, right: -4, width: 18, height: 18, borderRadius: 9, backgroundColor: c.navy900, alignItems: 'center', justifyContent: 'center' },
})
