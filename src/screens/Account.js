import React, { useEffect, useMemo, useState } from 'react'
import { FlatList, Image, Linking, useWindowDimensions, Platform, Pressable, ScrollView, Share, Switch, View } from 'react-native'
import { Text } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { launchImageLibrary } from 'react-native-image-picker'
import { collection, doc, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { Camera, ChevronDown, ChevronUp, Coins, Fingerprint, HelpCircle, LogOut, Package, Receipt, Shield, ShieldCheck } from 'lucide-react-native'
import { db } from '../firebase'
import { api, errMsg, uploadImages, deleteUploadedImage } from '../lib/api'
import { blockPhone } from '../lib/guard'
import { biometricAvailable, clearLogin, hasSavedLogin } from '../lib/biometric'
import { naira } from '../lib/format'
import { PLAY_SKUS } from '../config'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { useToast } from '../contexts/ToastContext'
import { useLiveQuery } from '../hooks/useLive'
import { Avatar, Badge, Btn, Card, Chip, Empty, Field, Header, Loader, Row } from '../components/ui'
import { GridCard } from '../components/Product'
import { useFavorites } from '../hooks/useFavorites'
import { c } from '../theme'

let IAP = null
try { IAP = require('react-native-iap') } catch {}

export function Profile({ navigation }) {
  const { user, profile, isAdmin, logout } = useAuth()
  const toast = useToast()
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(profile?.name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [asset, setAsset] = useState(null)
  const [isPublic, setIsPublic] = useState(!!profile?.photoPublic)
  const [busy, setBusy] = useState(false)
  const [bio, setBio] = useState({ can: false, on: false })
  useEffect(() => { (async () => setBio({ can: await biometricAvailable(), on: await hasSavedLogin() }))() }, [])

  const pickPhoto = async () => {
    const r = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 })
    if (r.assets?.[0]) setAsset(r.assets[0])
  }
  const save = async () => {
    if (await blockPhone('name', name, toast, true)) return
    if (name.trim().length < 2) return toast('Enter your name.', 'error')
    setBusy(true)
    try {
      let url = profile?.photoURL || ''
      if (asset) { const [u] = await uploadImages([asset]); if (url) deleteUploadedImage(url); url = u }
      await updateDoc(doc(db, 'users', user.uid), { name: name.trim(), phone: phone.trim(), photoURL: url, photoPublic: !!url && isPublic, updatedAt: serverTimestamp() })
      if (url && isPublic) await setDoc(doc(db, 'publicProfiles', user.uid), { photoURL: url, updatedAt: serverTimestamp() })
      setEdit(false); setAsset(null); toast('Profile updated.', 'success')
    } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  const turnOffBio = async () => { await clearLogin(); setBio({ ...bio, on: false }); toast('Biometric login turned off.', 'success') }
  const photo = asset?.uri || profile?.photoURL

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title="Profile" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        <Card style={{ padding: 18, alignItems: 'center', gap: 6 }}>
          <Avatar name={profile?.name || 'U'} photo={photo} size={84} />
          <Text style={{ fontSize: 20, fontWeight: '800', color: c.navy900 }}>{profile?.name}</Text>
          <Text style={{ color: c.navy500 }}>{user.email}</Text>
          <Pressable onPress={() => navigation.navigate('Tokens')} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: c.gold100, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, marginTop: 6 }}>
            <Coins size={16} color={c.gold700 || c.navy800} /><Text style={{ fontWeight: '800', color: c.navy900 }}>{profile?.tokens ?? 0} tokens</Text><Text style={{ color: c.royal700, fontWeight: '700' }}>Buy</Text>
          </Pressable>
          {isAdmin ? <Badge text="Admin" tone="green" /> : null}
        </Card>

        {edit ? (
          <Card style={{ padding: 16 }}>
            <Pressable onPress={pickPhoto} style={{ alignSelf: 'center', marginBottom: 12 }}><Avatar name={name || 'U'} photo={photo} size={76} /><View style={{ position: 'absolute', right: -2, bottom: -2, backgroundColor: c.royal600, borderRadius: 14, padding: 6 }}><Camera size={14} color="#fff" /></View></Pressable>
            <Field label="Full name" value={name} onChangeText={setName} />
            <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Text style={{ fontSize: 13, fontWeight: '600', color: c.navy700, marginBottom: 6 }}>Who can see your photo</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}><Chip label="Public" active={isPublic} onPress={() => setIsPublic(true)} /><Chip label="Private" active={!isPublic} onPress={() => setIsPublic(false)} /></View>
            <Text style={{ color: c.navy500, fontSize: 12, marginBottom: 14 }}>{isPublic ? 'Shown to buyers who unlock your contact, and on your seller page.' : 'Only Open Thrift admins can see it.'}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}><Btn variant="ghost" title="Cancel" onPress={() => { setEdit(false); setAsset(null) }} style={{ flex: 1 }} /><Btn title="Save" onPress={save} loading={busy} style={{ flex: 1 }} /></View>
          </Card>
        ) : <Btn variant="ghost" title="Edit profile" onPress={() => { setName(profile?.name || ''); setPhone(profile?.phone || ''); setIsPublic(!!profile?.photoPublic); setEdit(true) }} />}

        <Card>
          <Row icon={<Package size={18} color={c.navy700} />} label="My items" onPress={() => navigation.navigate('MyItems')} />
          <Row icon={<Receipt size={18} color={c.navy700} />} label="Transactions" onPress={() => navigation.navigate('Transactions')} />
          <Row icon={<HelpCircle size={18} color={c.navy700} />} label="Help & support" onPress={() => navigation.navigate('Help')} />
          {isAdmin ? <Row icon={<ShieldCheck size={18} color={c.navy700} />} label="Admin dashboard" onPress={() => navigation.navigate('Admin')} /> : null}
          <Row icon={<Shield size={18} color={c.navy700} />} label="Privacy policy" onPress={() => Linking.openURL('https://openthriftapp.com/privacy')} last />
        </Card>

        {bio.can ? (
          <Card style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Fingerprint size={24} color={c.royal600} />
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: c.navy900 }}>Fingerprint / face login</Text><Text style={{ color: c.navy500, fontSize: 12 }}>{bio.on ? 'On. Use it on the login screen.' : 'Turn on from the login screen after you sign in with your password.'}</Text></View>
            {bio.on ? <Switch value onValueChange={turnOffBio} trackColor={{ true: c.royal600 }} /> : null}
          </Card>
        ) : null}
        <Row icon={<LogOut size={18} color={c.royal700} />} label="Log out" danger onPress={logout} last />
      </ScrollView>
    </SafeAreaView>
  )
}

export function Tokens({ navigation }) {
  const { profile } = useAuth()
  const { tokenPacks } = useSettings()
  const toast = useToast()
  const [prices, setPrices] = useState({})
  const [busy, setBusy] = useState('')
  const skus = Object.values(PLAY_SKUS)

  useEffect(() => {
    if (!IAP || Platform.OS !== 'android') return
    let subs = []
    ;(async () => {
      try {
        await IAP.initConnection()
        const products = await IAP.fetchProducts({ skus, type: 'in-app' })
        const m = {}
        ;(products || []).forEach((p) => { m[p.id || p.productId] = p.displayPrice || p.localizedPrice })
        setPrices(m)
      } catch {}
      subs.push(IAP.purchaseUpdatedListener(async (purchase) => {
        try {
          const r = await api.verifyPlayPurchase({ productId: purchase.productId, purchaseToken: purchase.purchaseToken, orderId: purchase.transactionId })
          await IAP.finishTransaction({ purchase, isConsumable: true })
          toast(`${r.tokens} tokens added!`, 'success')
        } catch (e) { toast(errMsg(e), 'error') } finally { setBusy('') }
      }))
      subs.push(IAP.purchaseErrorListener((e) => { setBusy(''); if (e?.code !== 'user-cancelled') toast('Purchase did not complete.', 'error') }))
    })()
    return () => { subs.forEach((x) => x?.remove?.()); try { IAP.endConnection() } catch {} }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const buy = async (pack) => {
    const sku = PLAY_SKUS[pack.id]
    if (!IAP || !sku) return toast('Purchases are not available on this device.', 'error')
    setBusy(pack.id)
    try { await IAP.requestPurchase({ request: { google: { skus: [sku] } }, type: 'in-app' }) } catch (e) { setBusy(''); toast('Could not start the purchase.', 'error') }
  }
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title="Buy tokens" sub={`Balance: ${profile?.tokens ?? 0}`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={{ color: c.navy600, lineHeight: 21 }}>Tokens unlock a seller's phone number and email. Cheaper items cost fewer tokens. Payment is handled securely by Google Play.</Text>
        {tokenPacks.map((p) => (
          <Card key={p.id} style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ fontSize: 18, fontWeight: '800', color: c.navy900 }}>{p.tokens} tokens</Text><Text style={{ color: c.navy500 }}>{p.label}</Text></View>
            <Btn title={prices[PLAY_SKUS[p.id]] || naira(p.price)} onPress={() => buy(p)} loading={busy === p.id} disabled={!!busy} small />
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  )
}

export function Help({ navigation }) {
  const { faqs, supportEmail } = useSettings()
  const { user, profile } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('faq')
  const [open, setOpen] = useState(0)
  const [f, setF] = useState({ name: profile?.name || '', email: user?.email || '', subject: '', message: '' })
  const [busy, setBusy] = useState(false)
  const send = async () => {
    if (f.subject.trim().length < 2 || f.message.trim().length < 5) return toast('Fill in the subject and message.', 'error')
    setBusy(true)
    try { await api.sendSupportMessage(f); toast('Message sent. Our reply will appear in your Inbox.', 'success'); setF({ ...f, subject: '', message: '' }) } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title="Help & support" onBack={() => navigation.goBack()} />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 }}><Chip label="Help (FAQs)" active={tab === 'faq'} onPress={() => setTab('faq')} /><Chip label="Contact us" active={tab === 'support'} onPress={() => setTab('support')} /></View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
        {tab === 'faq' ? faqs.map((q, i) => (
          <Card key={i}>
            <Pressable onPress={() => setOpen(open === i ? -1 : i)} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8 }}><Text style={{ flex: 1, fontWeight: '700', color: c.navy900 }}>{q.q}</Text>{open === i ? <ChevronUp size={18} color={c.navy400} /> : <ChevronDown size={18} color={c.navy400} />}</Pressable>
            {open === i ? <Text style={{ paddingHorizontal: 14, paddingBottom: 14, color: c.navy600, lineHeight: 21 }}>{q.a}</Text> : null}
          </Card>
        )) : (
          <Card style={{ padding: 16 }}>
            <Field label="Name" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
            <Field label="Email" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} keyboardType="email-address" autoCapitalize="none" />
            <Field label="Subject" value={f.subject} onChangeText={(v) => setF({ ...f, subject: v })} maxLength={100} />
            <Field label="Message" multiline maxLength={3000} value={f.message} onChangeText={(v) => setF({ ...f, message: v })} />
            <Btn title="Send message" onPress={send} loading={busy} />
            {supportEmail ? <Text style={{ textAlign: 'center', color: c.navy400, marginTop: 10 }}>Or email {supportEmail}</Text> : null}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

export function Seller({ route, navigation }) {
  const { id, name } = route.params
  const q = useMemo(() => query(collection(db, 'products'), where('sellerId', '==', id), where('status', '==', 'online')), [id])
  const { data: items, loading } = useLiveQuery(q, [q])
  const [photo, setPhoto] = useState(null)
  const { width } = useWindowDimensions()
  const { ids, toggle } = useFavorites()
  useEffect(() => { import('firebase/firestore').then(({ getDoc }) => getDoc(doc(db, 'publicProfiles', id)).then((s) => s.exists() && setPhoto(s.data().photoURL)).catch(() => {})) }, [id])
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title={name || 'Seller'} sub={`${items.length} item${items.length === 1 ? '' : 's'} for sale`} onBack={() => navigation.goBack()} />
      {loading ? <Loader /> : (
        <FlatList data={items} numColumns={2} keyExtractor={(p) => p.id} contentContainerStyle={{ padding: 12 }} columnWrapperStyle={{ gap: 12 }}
          ListHeaderComponent={<View style={{ alignItems: 'center', paddingVertical: 12 }}><Avatar name={name || 'S'} photo={photo} size={72} /></View>}
          ListEmptyComponent={<Empty title="No items for sale" />}
          renderItem={({ item }) => <GridCard product={item} width={(width - 36) / 2} fav={ids.has(item.id)} onFav={toggle} onOpen={(p) => navigation.navigate('Item', { id: p.id, product: p })} />} />
      )}
    </SafeAreaView>
  )
}

export function Suspended() {
  const { profile, logout } = useAuth()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const auto = !!profile?.suspendedAuto
  const appeal = async () => {
    if (msg.trim().length < 10) return toast('Please explain why your account should be reinstated.', 'error')
    setBusy(true)
    try { await api.sendSupportMessage({ name: profile?.name || 'User', email: profile?.email || '', subject: 'Appeal for account reinstatement', message: msg.trim() }); toast('Your appeal has been sent. We will respond in your Inbox.', 'success'); setOpen(false); setMsg('') } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(11,18,40,0.82)', justifyContent: 'center', padding: 20 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 22 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: c.navy900 }}>Your account is suspended</Text>
          <Text style={{ color: c.navy700, marginTop: 10, lineHeight: 22 }}>Reason: {profile?.suspendedReason || 'Your account was suspended by an administrator.'}</Text>
          {auto ? <Text style={{ color: c.navy700, marginTop: 8, lineHeight: 22 }}>Warnings issued: {profile?.warnings ?? 3} of 3. Please type phone numbers only in the dedicated phone number field, never in a name, item title or item description.</Text> : null}
          <Text style={{ fontWeight: '800', color: c.navy900, marginTop: 16 }}>How your account can be restored</Text>
          <Text style={{ color: c.navy700, marginTop: 6, lineHeight: 22 }}>1. Appeal to our support team using the button below. We will review it and reply in your Inbox.</Text>
          {auto ? <Text style={{ color: c.navy700, marginTop: 6, lineHeight: 22 }}>2. Your account is restored automatically when another user unlocks the contact details of any of your items.</Text> : null}
          {open ? (
            <View style={{ marginTop: 14 }}>
              <Field label="Your appeal" multiline maxLength={1500} value={msg} onChangeText={setMsg} placeholder="Explain what happened and why your account should be reinstated." />
              <View style={{ flexDirection: 'row', gap: 10 }}><Btn variant="ghost" title="Cancel" onPress={() => setOpen(false)} style={{ flex: 1 }} /><Btn title="Send appeal" onPress={appeal} loading={busy} style={{ flex: 1 }} /></View>
            </View>
          ) : <View style={{ gap: 10, marginTop: 16 }}><Btn title="Appeal for reinstatement" onPress={() => setOpen(true)} /><Btn variant="ghost" title="Log out" onPress={logout} /></View>}
        </View>
      </ScrollView>
    </View>
  )
}
