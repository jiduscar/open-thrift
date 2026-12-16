import React, { useEffect, useMemo, useState } from 'react'
import { FlatList, Image, Linking, useWindowDimensions, Platform, Pressable, Share, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { launchImageLibrary } from 'react-native-image-picker'
import { collection, doc, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { Bell, Camera, ChevronDown, ChevronUp, Coins, Fingerprint, HelpCircle, LogOut, Package, Pencil, Receipt, Shield, ShieldCheck, Trash2, Gift } from 'lucide-react-native'
import { auth, db } from '../firebase'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { api, errMsg, uploadImages, deleteUploadedImage } from '../lib/api'
import { blockPhone } from '../lib/guard'
import { biometricAvailable, clearLogin, hasSavedLogin, saveGoogleLogin, saveLogin } from '../lib/biometric'
import { dayMonth, imgUri, naira, tokensExpiry, tokensLeft } from '../lib/format'
import Gradient from '../components/Gradient'
import { PLAY_SKUS } from '../config'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { useToast } from '../contexts/ToastContext'
import { useLiveQuery } from '../hooks/useLive'
import { Avatar, Badge, Btn, Card, Chip, Confirm, Empty, Field, Header, Loader, Row, Sheet } from '../components/ui'
import { GridCard } from '../components/Product'
import { useFavorites } from '../hooks/useFavorites'
import { c } from '../theme'

let IAP = null
try { IAP = require('react-native-iap') } catch {}

export function Profile({ navigation }) {
  const { user, profile, isAdmin, logout } = useAuth()
  const toast = useToast()
  const [edit, setEdit] = useState(false)
  const [bioOpen, setBioOpen] = useState(false)
  const [askLogout, setAskLogout] = useState(false)
  const [askDelete, setAskDelete] = useState(false)
  const [name, setName] = useState(profile?.name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [asset, setAsset] = useState(null)
  const [removed, setRemoved] = useState(false)
  const [isPublic, setIsPublic] = useState(!!profile?.photoPublic)
  const [busy, setBusy] = useState(false)
  const [bio, setBio] = useState({ can: false, on: false })
  const refreshBio = async () => setBio({ can: await biometricAvailable(), on: await hasSavedLogin() })
  useEffect(() => { refreshBio() }, [])

  const initials = (profile?.name || user?.email || '?').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()
  const photo = removed ? '' : asset?.uri || profile?.photoURL || ''
  const openEdit = () => { setName(profile?.name || ''); setPhone(profile?.phone || ''); setIsPublic(!!profile?.photoPublic); setAsset(null); setRemoved(false); setEdit(true) }
  const pickPhoto = async () => {
    const r = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 })
    if (r.assets?.[0]) { setAsset(r.assets[0]); setRemoved(false) }
  }
  const save = async () => {
    if (await blockPhone('name', name, toast, true)) return
    if (name.trim().length < 2) return toast('Enter your name.', 'error')
    if (!phone.trim()) return toast('Enter your phone number.', 'error')
    setBusy(true)
    try {
      let url = removed ? '' : profile?.photoURL || ''
      if (asset && !removed) { const [u] = await uploadImages([asset]); if (profile?.photoURL) deleteUploadedImage(profile.photoURL); url = u }
      else if (removed && profile?.photoURL) deleteUploadedImage(profile.photoURL)
      await updateDoc(doc(db, 'users', user.uid), { name: name.trim(), phone: phone.trim(), photoURL: url, photoPublic: !!url && isPublic, updatedAt: serverTimestamp() })
      if (url && isPublic) await setDoc(doc(db, 'publicProfiles', user.uid), { photoURL: url, updatedAt: serverTimestamp() })
      setEdit(false); toast('Profile updated.', 'success')
    } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  const [bioPw, setBioPw] = useState('')
  const isGoogle = !!user?.providerData?.some((p) => p.providerId === 'google.com') && !user?.providerData?.some((p) => p.providerId === 'password')
  const turnOnBio = async () => {
    setBusy(true)
    try {
      if (isGoogle) await saveGoogleLogin(user.email)
      else {
        await signInWithEmailAndPassword(auth, user.email, bioPw)
        await saveLogin(user.email, bioPw)
      }
      setBioPw(''); await refreshBio(); toast('Biometric login is on.', 'success')
    } catch (e) { toast(isGoogle ? 'Could not turn on biometric login.' : 'That password is not right.', 'error') } finally { setBusy(false) }
  }
  const invite = async () => {
    try {
      const r = await api.getReferral({})
      const link = `https://openthriftapp.com/?ref=${r.code}`
      await Share.share({ message: `Join me on Open Thrift: buy and sell pre-loved items in Lagos and across Nigeria. Sign up with my link and get free tokens: ${link}` })
    } catch (e) { if (e?.message) toast(errMsg(e), 'error') }
  }
  const turnOffBio = async () => { await clearLogin(); await refreshBio(); toast('Biometric login turned off.', 'success') }

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: c.cream }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        <Card style={{ overflow: 'hidden' }}>
          <Gradient from={{ x: 0, y: 0 }} to={{ x: 1, y: 1 }} stops={[[0, c.navy100], [0.5, '#ffffff'], [1, c.gold100]]} />
          <View style={{ padding: 22 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <View style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: c.gold200, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {profile?.photoURL ? <Image source={{ uri: imgUri(profile.photoURL) }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 24, fontWeight: '700', color: c.navy900 }}>{initials}</Text>}
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontSize: 20, fontWeight: '700', color: c.navy900 }}>{profile?.name || 'Your profile'}</Text>
                <Text numberOfLines={1} style={{ color: c.navy500, fontSize: 14 }}>{user.email}</Text>
                <Text style={{ color: c.navy500, fontSize: 14 }}>{profile?.phone}</Text>
              </View>
              <Pressable onPress={openEdit} style={s2.round} accessibilityLabel="Edit profile"><Pencil size={18} color={c.navy900} /></Pressable>
            </View>
            <View style={s2.balance}>
              <View><Text style={{ color: c.navy500, fontSize: 14 }}>Token balance</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Coins size={28} color={c.gold500} /><Text style={{ fontSize: 30, fontWeight: '700', color: c.navy900 }}>{tokensLeft(profile)}</Text></View>{tokensExpiry(profile) ? <Text style={{ color: c.navy500, fontSize: 12, marginTop: 2 }}>Valid until {dayMonth(tokensExpiry(profile))}</Text> : null}</View>
              <Btn title="Buy tokens" onPress={() => navigation.navigate('Tokens')} />
            </View>
          </View>
        </Card>

        <Card style={{ overflow: 'hidden' }}>
          <Row icon={<Package size={18} color={c.navy700} />} label="My items" onPress={() => navigation.navigate('MyItems')} />
          <Row icon={<Bell size={18} color={c.navy700} />} label="Notifications" onPress={() => navigation.navigate('Inbox')} />
          <Row icon={<Gift size={18} color={c.navy700} />} label="Invite friends" onPress={invite} />
          <Row icon={<Fingerprint size={18} color={c.navy700} />} label="Biometric login" onPress={() => setBioOpen(true)} />
          <Row icon={<HelpCircle size={18} color={c.navy700} />} label="Help & support" onPress={() => navigation.navigate('Help')} last={!isAdmin} />
          {isAdmin ? <Row icon={<Shield size={18} color={c.navy700} />} label="Admin dashboard" onPress={() => navigation.navigate('Admin')} last /> : null}
        </Card>
        <Card style={{ overflow: 'hidden' }}>
          <Row icon={<LogOut size={18} color={c.royal700} />} label="Log out" danger onPress={() => setAskLogout(true)} last={isAdmin} />
          {!isAdmin ? <Row icon={<Trash2 size={18} color={c.royal700} />} label="Delete account" danger onPress={() => setAskDelete(true)} last /> : null}
        </Card>
      </ScrollView>

      <Sheet open={edit} onClose={() => setEdit(false)} title="Edit profile">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <Pressable onPress={pickPhoto} style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: c.gold200, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {photo ? <Image source={{ uri: imgUri(photo) }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 24, fontWeight: '700', color: c.navy900 }}>{initials}</Text>}
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(21,30,69,0.6)', alignItems: 'center', paddingVertical: 4 }}><Camera size={14} color="#fff" /></View>
          </Pressable>
          <View style={{ gap: 6 }}>
            <Btn small variant="ghost" title={photo ? 'Change photo' : 'Add a photo'} onPress={pickPhoto} />
            {photo ? <Pressable onPress={() => { setAsset(null); setRemoved(true) }}><Text style={{ color: c.royal700, fontWeight: '600' }}>Remove</Text></Pressable> : null}
          </View>
        </View>
        {photo ? (
          <View style={{ marginBottom: 14 }}>
            <Text style={s2.label}>Who can see your photo</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[[true, 'Public', 'Shown to buyers who unlock your contact, and on your seller page'], [false, 'Private', 'Only you and Open Thrift admins']].map(([v, l, h]) => (
                <Pressable key={l} onPress={() => setIsPublic(v)} style={[s2.opt, isPublic === v && { backgroundColor: c.navy100, borderColor: c.navy300 }]}>
                  <Text style={{ fontWeight: '600', color: c.navy900 }}>{l}</Text><Text style={{ fontSize: 12, color: c.navy500 }}>{h}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
        <Field label="Full name" value={name} onChangeText={setName} />
        <Field label="Phone (shown to buyers who unlock)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Btn title="Save" onPress={save} loading={busy} />
      </Sheet>

      <Sheet open={bioOpen} onClose={() => setBioOpen(false)} title="Biometric login">
        <Text style={{ color: c.navy500, lineHeight: 21, marginBottom: 14 }}>Use your fingerprint, face or screen lock to log in without typing a password. Your biometrics never leave your device.</Text>
        {!bio.can ? <Text style={{ backgroundColor: c.amber100, color: c.amber800, padding: 12, borderRadius: 16 }}>This phone has no fingerprint, face or screen lock set up.</Text> : bio.on ? (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.navy50, borderRadius: 16, padding: 12 }}><Fingerprint size={22} color={c.royal700} /><Text style={{ flex: 1, fontWeight: '600', color: c.navy900 }}>On for this phone</Text></View>
            <Btn variant="ghost" title="Turn off" onPress={turnOffBio} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {isGoogle ? <Text style={{ color: c.navy700, lineHeight: 21 }}>Next time, tap “Log in with fingerprint” and you will be signed in with your Google account.</Text> : <Field label="Confirm your password" value={bioPw} onChangeText={setBioPw} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="Your password" />}
            <Btn title="Turn on" onPress={turnOnBio} loading={busy} disabled={!isGoogle && !bioPw} />
          </View>
        )}
      </Sheet>
      <Confirm open={askDelete} title="Delete your account permanently?" confirmLabel="Delete" onCancel={() => setAskDelete(false)} onConfirm={async () => { setAskDelete(false); try { await api.deleteMyAccount({}); await clearLogin(); await logout() } catch (e) { toast(errMsg(e), 'error') } }} />
      <Confirm open={askLogout} title="Log out?" confirmLabel="Log out" onCancel={() => setAskLogout(false)} onConfirm={() => { setAskLogout(false); logout() }} />
    </SafeAreaView>
  )
}

const s2 = StyleSheet.create({
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.navy100 },
  balance: { marginTop: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.navy100 },
  label: { fontSize: 14, fontWeight: '500', color: c.navy700, marginBottom: 6 },
  opt: { flex: 1, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: c.navy100, backgroundColor: '#fff' },
})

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
      <Header title="Buy tokens" sub={`Balance: ${tokensLeft(profile)}${tokensExpiry(profile) ? ' · valid until ' + dayMonth(tokensExpiry(profile)) : ''}`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={{ color: c.navy600, lineHeight: 21 }}>Tokens unlock a seller's phone number and email. Cheaper items cost fewer tokens. Tokens are valid for 1 month, and buying more extends your whole balance to 1 month from that purchase. Payment is handled securely by Google Play.</Text>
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
