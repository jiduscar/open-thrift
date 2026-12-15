import React, { useEffect, useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { launchImageLibrary } from 'react-native-image-picker'
import { addDoc, collection, deleteField, doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { Crosshair, ImagePlus, Star, X } from 'lucide-react-native'
import { db } from '../firebase'
import { api, deleteUploadedImage, errMsg, uploadImages } from '../lib/api'
import { blockPhone } from '../lib/guard'
import { CONDITION_HINTS, conditionsFor, normCategory, DELIVERY, TITLE_MAX, isAsIs, naira, normCondition, tokenCost } from '../lib/format'
import { geocodeArea, getPosition } from '../lib/geo'
import { NIGERIA } from '../data/nigeria'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { useToast } from '../contexts/ToastContext'
import { Btn, Card, Chip, Field, Header, Loader } from '../components/ui'
import Picker from '../components/Picker'
import { c, radius } from '../theme'

const MAX_IMAGES = 8
const EMPTY = { title: '', price: '', category: '', condition: '', delivery: DELIVERY[0], state: '', lga: '', description: '' }

export default function Sell({ route, navigation }) {
  const id = route.params?.id
  const editing = !!id
  const { user, profile, isAdmin } = useAuth()
  const { categories, tokenTiers } = useSettings()
  const toast = useToast()
  const [f, setF] = useState(EMPTY)
  const [images, setImages] = useState([]) // [{url} | {asset}]
  const [original, setOriginal] = useState(null)
  const [loading, setLoading] = useState(editing)
  const [busy, setBusy] = useState(false)
  const needPhone = !profile?.phone
  const [phone, setPhone] = useState('')
  const [geoMode, setGeoMode] = useState('area')
  const [exact, setExact] = useState(null)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    if (!editing) { setF(EMPTY); setImages([]); setOriginal(null); return }
    getDoc(doc(db, 'products', id)).then((s) => {
      if (!s.exists() || (s.data().sellerId !== user.uid && !isAdmin)) { toast('Item not found.', 'error'); navigation.goBack(); return }
      const p = s.data()
      setOriginal({ id: s.id, ...p })
      setF({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, p[k] ?? EMPTY[k]])), price: String(p.price ?? ''), condition: normCondition(p.condition), category: normCategory(p.category) })
      setImages((p.images || []).map((url) => ({ url })))
      if (p.geo?.precision === 'exact') { setGeoMode('exact'); setExact({ lat: p.geo.lat, lng: p.geo.lng }) }
      setLoading(false)
    })
  }, [id, editing]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (v) => setF((cur) => ({ ...cur, [k]: v }))
  const pick = async () => {
    const left = MAX_IMAGES - images.length
    if (left <= 0) return toast(`You can add up to ${MAX_IMAGES} photos.`, 'error')
    const r = await launchImageLibrary({ mediaType: 'photo', selectionLimit: left, quality: 0.9 })
    if (r.errorCode) return toast('Could not open your photos.', 'error')
    setImages((cur) => [...cur, ...(r.assets || []).map((asset) => ({ asset, url: undefined }))].slice(0, MAX_IMAGES))
  }
  const makeCover = (k) => setImages((cur) => [cur[k], ...cur.filter((_, i) => i !== k)])
  const remove = (k) => setImages((cur) => cur.filter((_, i) => i !== k))
  const useMyLocation = async () => {
    setLocating(true)
    try { setExact(await getPosition()) } catch (e) { toast(e.message, 'error') } finally { setLocating(false) }
  }

  const submit = async () => {
    if (await blockPhone('title', f.title, toast)) return
    if (await blockPhone('description', f.description, toast)) return
    if (!images.length) return toast('Add at least one photo.', 'error')
    if (!f.title.trim()) return toast('Enter a title.', 'error')
    if (!f.condition) return toast('Pick the item condition.', 'error')
    if (isAsIs(f.condition) && f.description.trim().length < 15) return toast('Describe the fault in the description so buyers know what to expect.', 'error')
    if (!f.category) return toast('Choose a category.', 'error')
    if (!f.state || !f.lga) return toast('Choose a state and LGA.', 'error')
    if (geoMode === 'exact' && !exact) return toast('Tap “Use my current location”, or choose “Area only”.', 'error')
    const price = Number(String(f.price).replace(/[^\d.]/g, ''))
    if (!price || price <= 0) return toast('Enter a valid price.', 'error')
    if (needPhone && !/^\+?\d[\d\s-]{9,}$/.test(phone.trim())) return toast('Enter a valid phone number so buyers can reach you.', 'error')
    setBusy(true)
    try {
      if (needPhone) await updateDoc(doc(db, 'users', user.uid), { phone: phone.trim(), updatedAt: serverTimestamp() })
      const newOnes = images.filter((i) => i.asset)
      const uploaded = newOnes.length ? await uploadImages(newOnes.map((i) => i.asset)) : []
      let n = 0
      const urls = images.map((i) => i.url || uploaded[n++])
      const point = geoMode === 'exact' ? exact : await geocodeArea(f.state, f.lga)
      const data = {
        title: f.title.trim().slice(0, TITLE_MAX), titleLower: f.title.trim().slice(0, TITLE_MAX).toLowerCase(),
        description: f.description.trim(), price, category: f.category, condition: f.condition, delivery: f.delivery,
        state: f.state, lga: f.lga, images: urls, updatedAt: serverTimestamp(),
      }
      if (point) data.geo = { lat: point.lat, lng: point.lng, precision: geoMode }
      else if (editing && original?.geo) data.geo = deleteField()
      if (editing) {
        await updateDoc(doc(db, 'products', id), data)
        ;(original.images || []).filter((u) => !urls.includes(u)).forEach(deleteUploadedImage)
        toast('Changes saved.', 'success')
        navigation.goBack()
      } else {
        const ref = await addDoc(collection(db, 'products'), { ...data, sellerId: user.uid, sellerName: profile?.name || user.displayName || 'Seller', status: 'online', createdAt: serverTimestamp() })
        api.productCreated({ productId: ref.id }).catch(() => {})
        toast('Your item is live!', 'success')
        setF(EMPTY); setImages([]); setExact(null)
        navigation.navigate('MyItems')
      }
    } catch (err) {
      toast(errMsg(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loader />
  const priceNum = Number(String(f.price).replace(/[^\d.]/g, ''))
  const asIs = isAsIs(f.condition)

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.cream }}>
      <Header title={editing ? 'Edit item' : 'Sell an item'} sub={editing ? 'Update your listing' : 'List it in under a minute'} onBack={editing ? () => navigation.goBack() : undefined} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Card style={{ padding: 16 }}>
            <View style={s.rowBetween}><Text style={s.h2}>Photos</Text><Text style={{ color: c.navy400 }}>{images.length}/{MAX_IMAGES}</Text></View>
            <Text style={[s.tip, { backgroundColor: images.length < 2 ? c.gold100 : c.navy50 }]}>{images.length < 2 ? <><Text style={{ fontWeight: '800', color: c.navy800 }}>Add more than one photo, up to {MAX_IMAGES}.</Text> Show the front, back and any flaws. The first is your cover.</> : `First photo is your cover. You can add ${MAX_IMAGES - images.length} more.`}</Text>
            <View style={s.grid}>
              {images.map((img, k) => (
                <View key={(img.url || img.asset.uri) + k} style={s.thumb}>
                  <Image source={{ uri: img.url || img.asset.uri }} style={{ width: '100%', height: '100%' }} />
                  {k === 0 ? <View style={s.cover}><Text style={{ fontSize: 11, fontWeight: '800', color: c.navy900 }}>Cover</Text></View> : null}
                  <Pressable onPress={() => remove(k)} style={s.x}><X size={14} color={c.royal700} /></Pressable>
                  {k !== 0 ? <Pressable onPress={() => makeCover(k)} style={s.setCover}><Star size={12} color={c.navy800} /><Text style={{ fontSize: 10, fontWeight: '700', color: c.navy800 }}>Cover</Text></Pressable> : null}
                </View>
              ))}
              {images.length < MAX_IMAGES ? (
                <Pressable onPress={pick} style={[s.thumb, s.add]}><ImagePlus size={26} color={c.navy400} /><Text style={{ fontSize: 12, fontWeight: '600', color: c.navy500 }}>Add photos</Text></Pressable>
              ) : null}
            </View>
          </Card>

          <Card style={{ padding: 16 }}>
            <Text style={[s.h2, { marginBottom: 12 }]}>Details</Text>
            {needPhone ? <View style={s.phoneBox}><Field label="Your phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="0803 000 0000" style={{ marginBottom: 4 }} /><Text style={{ fontSize: 12, color: c.navy500 }}>Buyers see it only after they unlock your contact.</Text></View> : null}
            <Field label={`Title  ${f.title.length}/${TITLE_MAX}`} value={f.title} onChangeText={(v) => set('title')(v.slice(0, TITLE_MAX))} placeholder="e.g. Zara denim jacket, size M" />
            <Field label="Price (₦)" value={f.price} onChangeText={set('price')} keyboardType="numeric" placeholder="15000" style={{ marginBottom: 4 }} />
            {priceNum > 0 ? <Text style={{ color: c.navy400, fontSize: 12, marginBottom: 14 }}>{naira(priceNum)} · buyers pay {tokenCost(priceNum, tokenTiers)} token(s) to unlock your contact</Text> : <View style={{ height: 10 }} />}
            <Picker label="Category" value={f.category} options={categories} onChange={(v) => setF((x) => ({ ...x, category: v, condition: conditionsFor(v).includes(x.condition) ? x.condition : '' }))} placeholder="Select category" searchable={false} />
            <Text style={s.label}>Condition</Text>
            <View style={s.wrap}>{conditionsFor(f.category).map((k) => <Chip key={k} label={k} active={f.condition === k} onPress={() => set('condition')(k)} />)}</View>
            {f.condition ? <Text style={s.hint}>{CONDITION_HINTS[f.condition]}{asIs ? ' Shown to buyers as “Sold as is”.' : ''}</Text> : null}
            <Field style={{ marginTop: 12 }} label={asIs ? 'Description (describe the fault)' : 'Description'} multiline maxLength={1500} value={f.description} onChangeText={set('description')} placeholder={asIs ? 'What is wrong with it? What still works? What would a buyer need to fix?' : "Size, brand, how long you've used it, any flaws…"} />
          </Card>

          <Card style={{ padding: 16 }}>
            <Text style={[s.h2, { marginBottom: 12 }]}>Location &amp; delivery</Text>
            <Picker label="State" value={f.state} options={Object.keys(NIGERIA)} onChange={(v) => setF({ ...f, state: v, lga: '' })} placeholder="Select state" />
            <Picker label="LGA" value={f.lga} options={NIGERIA[f.state] || []} onChange={set('lga')} placeholder={f.state ? 'Select LGA' : 'Choose a state first'} disabled={!f.state} />
            <Text style={s.label}>Distance buyers see</Text>
            <View style={s.wrap}><Chip label="Area only" active={geoMode === 'area'} onPress={() => setGeoMode('area')} /><Chip label="Exact spot" active={geoMode === 'exact'} onPress={() => setGeoMode('exact')} /></View>
            {geoMode === 'exact' ? (
              <View style={{ marginTop: 12, gap: 8 }}>
                <Btn variant="ghost" small title={exact ? 'Update my current location' : 'Use my current location'} icon={<Crosshair size={16} color={c.navy800} />} onPress={useMyLocation} loading={locating} />
                {exact ? <Text style={{ color: '#047857', fontSize: 12, fontWeight: '600' }}>Location saved. Buyers see how far they are from here, to about the nearest 100 m.</Text> : null}
                <Text style={s.hint}>Only share an exact spot you are happy to make public, like your shop or a pickup point. Never your home address.</Text>
              </View>
            ) : <Text style={s.hint}>Buyers see an approximate distance based on your LGA, never your address.</Text>}
            <Text style={[s.label, { marginTop: 14 }]}>Delivery</Text>
            <View style={s.wrap}>{DELIVERY.map((d) => <Chip key={d} label={d} active={f.delivery === d} onPress={() => set('delivery')(d)} />)}</View>
          </Card>

          <Btn title={editing ? 'Save changes' : 'List item'} onPress={submit} loading={busy} style={{ minHeight: 56 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h2: { fontSize: 17, fontWeight: '800', color: c.navy900 },
  tip: { color: c.navy500, fontSize: 14, marginTop: 6, marginBottom: 12, lineHeight: 20, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, overflow: 'hidden' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumb: { width: '31%', aspectRatio: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.navy50 },
  add: { borderWidth: 2, borderStyle: 'dashed', borderColor: c.navy200, alignItems: 'center', justifyContent: 'center', gap: 2 },
  cover: { position: 'absolute', left: 6, top: 6, backgroundColor: c.gold200, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  x: { position: 'absolute', right: 6, top: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  setCover: { position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', gap: 3, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  label: { fontSize: 13, fontWeight: '600', color: c.navy700, marginBottom: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { color: c.navy500, fontSize: 12, marginTop: 8 },
  phoneBox: { backgroundColor: c.gold50, borderRadius: radius.md, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: c.gold200 },
})
