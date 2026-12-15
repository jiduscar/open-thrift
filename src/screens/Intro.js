import React, { useRef, useState } from 'react'
import { Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Compass, Key, Tag } from 'lucide-react-native'
import { c } from '../theme'

const SLIDES = [
  { icon: Compass, title: 'Discover pre-loved finds', text: 'Swipe through nearby items. Save what you love, pass on the rest.' },
  { icon: Key, title: 'Unlock the seller', text: 'Spend a few tokens to get the seller’s phone and email. No middlemen.' },
  { icon: Tag, title: 'Sell in under a minute', text: 'Snap photos, set a price and list. Buyers reach you directly.' },
]

export default function Intro({ onDone }) {
  const { width } = useWindowDimensions()
  const [i, setI] = useState(0)
  const ref = useRef(null)
  const last = i === SLIDES.length - 1
  const go = (n) => { ref.current?.scrollTo({ x: n * width, animated: true }); setI(n) }
  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={c.royal700} />
      <View style={s.top}>
        <View style={s.brand}><Image source={require('../../assets/logo.png')} style={s.logo} /><Text style={s.brandTxt}>Open Thrift</Text></View>
        <Pressable onPress={onDone} hitSlop={12}><Text style={s.skip}>Skip</Text></Pressable>
      </View>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))} style={{ flex: 1 }}>
        {SLIDES.map((sl, k) => {
          const Icon = sl.icon
          return (
            <View key={k} style={[s.slide, { width }]}>
              <View style={s.art}>
                <View style={s.ring}><View style={s.disc}><Icon size={64} color={c.navy900} strokeWidth={1.8} /></View></View>
              </View>
              <Text style={s.title}>{sl.title}</Text>
              <Text style={s.text}>{sl.text}</Text>
            </View>
          )
        })}
      </ScrollView>
      <View style={s.foot}>
        <View style={{ width: 70 }}>{i > 0 ? <Pressable onPress={() => go(i - 1)} hitSlop={10}><Text style={s.back}>Back</Text></Pressable> : null}</View>
        <View style={{ flexDirection: 'row', gap: 8 }}>{SLIDES.map((_, k) => <View key={k} style={[s.dot, k === i && s.dotOn]} />)}</View>
        <Pressable onPress={() => (last ? onDone() : go(i + 1))} style={s.next}><Text style={s.nextTxt}>{last ? 'Continue' : 'Next'}</Text></Pressable>
      </View>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.royal700 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 9 },
  brandTxt: { color: '#fff', fontWeight: '800', fontSize: 18 },
  skip: { color: 'rgba(255,255,255,0.85)', fontWeight: '700', fontSize: 15 },
  slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  art: { marginBottom: 36 },
  ring: { width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  disc: { width: 150, height: 150, borderRadius: 75, backgroundColor: c.gold300, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center' },
  text: { color: 'rgba(255,255,255,0.88)', fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 12, maxWidth: 320 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 18, paddingTop: 8 },
  back: { color: 'rgba(255,255,255,0.85)', fontWeight: '700', fontSize: 15 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.35)' },
  dotOn: { width: 24, backgroundColor: c.gold300 },
  next: { backgroundColor: c.gold300, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 16, minWidth: 100, alignItems: 'center' },
  nextTxt: { color: c.navy900, fontWeight: '800', fontSize: 16 },
})
