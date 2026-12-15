import React, { useRef, useState } from 'react'
import { Pressable, ScrollView, StatusBar, StyleSheet, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg'
import { ChevronLeft } from 'lucide-react-native'
import { Text } from '../components/T'
import Gradient from '../components/Gradient'
import { LogoMark } from '../components/Logo'
import { c } from '../theme'

const GOLD = '#fcc41a', BLUE = '#2f52cc', PALE = '#dfe7ff'

const Discover = () => (
  <Svg viewBox="0 0 300 260" width="100%" height="100%">
    <G rotation={-9} origin="150, 110"><Rect x="68" y="22" width="150" height="180" rx="22" fill="#fff" opacity={0.22} /></G>
    <G rotation={7} origin="150, 110"><Rect x="82" y="18" width="150" height="180" rx="22" fill="#fff" opacity={0.42} /></G>
    <Rect x="75" y="14" width="150" height="186" rx="22" fill="#fff" />
    <Rect x="87" y="26" width="126" height="112" rx="15" fill={PALE} />
    <Path d="M118 80h64l-5 52a8 8 0 0 1-8 7h-38a8 8 0 0 1-8-7z" fill={GOLD} />
    <Path d="M133 80v-9a17 17 0 0 1 34 0v9" fill="none" stroke={BLUE} strokeWidth="7" strokeLinecap="round" />
    <Rect x="89" y="150" width="84" height="10" rx="5" fill="#222c55" />
    <Rect x="89" y="168" width="54" height="8" rx="4" fill="#9cb3f8" />
    <G x="176" y="164"><Path d="M12 0a9 9 0 0 1 9 9c0 7-9 16-9 16S3 16 3 9a9 9 0 0 1 9-9z" fill={BLUE} /><Circle cx="12" cy="9" r="3.2" fill="#fff" /></G>
    <Circle cx="104" cy="230" r="21" fill="#fff" />
    <Path d="M96 222l16 16M112 222l-16 16" stroke={BLUE} strokeWidth="4.5" strokeLinecap="round" />
    <Circle cx="196" cy="230" r="21" fill={GOLD} />
    <Path d="M196 241c-11-7-16-11-16-17a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 6-5 10-16 17z" fill="#151e45" />
  </Svg>
)

const Unlock = () => (
  <Svg viewBox="0 0 300 260" width="100%" height="100%">
    <Circle cx="150" cy="130" r="108" fill="#fff" opacity={0.1} />
    <Path d="M118 112V92a32 32 0 0 1 62-11" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
    <Rect x="96" y="108" width="108" height="94" rx="20" fill={GOLD} />
    <Circle cx="150" cy="148" r="11" fill="#151e45" />
    <Rect x="145" y="152" width="10" height="26" rx="5" fill="#151e45" />
    {[[56, 70, 20], [236, 62, 16], [248, 196, 22]].map(([x, y, r]) => (
      <G key={x}>
        <Circle cx={x} cy={y} r={r} fill={GOLD} stroke="#fff" strokeWidth="4" />
        <SvgText x={x} y={y + r * 0.36} textAnchor="middle" fontSize={r * 1.05} fontWeight="800" fill="#151e45">T</SvgText>
      </G>
    ))}
    <Rect x="22" y="170" width="86" height="54" rx="16" fill="#fff" />
    <Path d="M44 188a6 6 0 0 1 6-6h6l3 8-4 3a16 16 0 0 0 7 7l3-4 8 3v6a6 6 0 0 1-6 6c-13 0-23-10-23-23z" fill={BLUE} />
    <Rect x="76" y="188" width="22" height="6" rx="3" fill="#9cb3f8" /><Rect x="76" y="200" width="14" height="6" rx="3" fill="#9cb3f8" />
  </Svg>
)

const Sell = () => (
  <Svg viewBox="0 0 300 260" width="100%" height="100%">
    <Rect x="62" y="34" width="156" height="128" rx="20" fill="#fff" />
    <Rect x="74" y="46" width="132" height="86" rx="12" fill={PALE} />
    <Circle cx="176" cy="68" r="10" fill={GOLD} />
    <Path d="M74 132l36-46 26 30 18-20 52 36z" fill={BLUE} opacity={0.85} />
    {[0, 1, 2].map((i) => <Rect key={i} x={76 + i * 44} y="140" width="38" height="14" rx="6" fill={i === 0 ? GOLD : '#c3d2fd'} />)}
    <G rotation={10} origin="232, 70">
      <Rect x="190" y="44" width="84" height="48" rx="14" fill={GOLD} />
      <Circle cx="203" cy="68" r="5" fill="#fff" />
      <SvgText x="238" y="77" textAnchor="middle" fontSize="26" fontWeight="800" fill="#151e45">₦</SvgText>
    </G>
    <Circle cx="150" cy="214" r="30" fill={GOLD} />
    <Path d="M150 198v32M134 214h32" stroke="#151e45" strokeWidth="7" strokeLinecap="round" />
  </Svg>
)

const SLIDES = [
  { Art: Discover, title: 'Discover pre-loved finds', text: 'Swipe through items near you. Save what you love, pass on the rest.' },
  { Art: Unlock, title: 'Unlock the seller', text: "Use a token to reveal the seller's contact and make the deal directly." },
  { Art: Sell, title: 'Sell in under a minute', text: 'Add a few photos, set your price and go live.' },
]

export default function Intro({ onDone }) {
  const { width, height } = useWindowDimensions()
  const [i, setI] = useState(0)
  const ref = useRef(null)
  const last = i === SLIDES.length - 1
  const go = (n) => { const k = Math.max(0, Math.min(SLIDES.length - 1, n)); ref.current?.scrollTo({ x: k * width, animated: true }); setI(k) }
  const artH = Math.min(height * 0.42, 320)
  return (
    <View style={{ flex: 1, backgroundColor: c.royal600 }}>
      <StatusBar barStyle="light-content" backgroundColor={c.royal600} translucent={false} />
      <Gradient from={{ x: 0, y: 0 }} to={{ x: 1, y: 1 }} stops={[[0, '#4169e1'], [0.5, '#2f52cc'], [1, '#1e316b']]} />
      <View pointerEvents="none" style={[s.glow, { left: -96, top: -96, backgroundColor: 'rgba(111,136,242,0.35)' }]} />
      <View pointerEvents="none" style={[s.glow, { right: -80, bottom: -128, backgroundColor: 'rgba(252,196,26,0.22)' }]} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <LogoMark size={32} />
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Open <Text style={{ color: c.gold300, fontWeight: '700' }}>Thrift</Text></Text>
          </View>
          <Pressable onPress={onDone} hitSlop={12} style={{ paddingHorizontal: 14, paddingVertical: 8 }}><Text style={{ color: 'rgba(255,255,255,0.8)', fontWeight: '600', fontSize: 14 }}>Skip</Text></Pressable>
        </View>
        <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))} style={{ flex: 1 }}>
          {SLIDES.map(({ Art, title, text }) => (
            <View key={title} style={[s.slide, { width }]}>
              <View style={{ width: '100%', maxWidth: 384, height: artH }}><Art /></View>
              <Text style={s.title}>{title}</Text>
              <Text style={s.text}>{text}</Text>
            </View>
          ))}
        </ScrollView>
        <View style={s.foot}>
          <View style={s.dots}>{SLIDES.map((_, k) => <Pressable key={k} onPress={() => go(k)} hitSlop={6} style={[s.dot, k === i && s.dotOn]} />)}</View>
          <View style={{ flexDirection: 'row', gap: 12, maxWidth: 384, width: '100%', alignSelf: 'center' }}>
            {i > 0 ? <Pressable onPress={() => go(i - 1)} style={s.back}><ChevronLeft size={20} color="#fff" /><Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>Back</Text></Pressable> : null}
            <Pressable onPress={() => (last ? onDone() : go(i + 1))} style={s.next}><Text style={{ color: c.navy950, fontWeight: '700', fontSize: 18 }}>{last ? 'Continue' : 'Next'}</Text></Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  )
}

const s = StyleSheet.create({
  glow: { position: 'absolute', width: 288, height: 288, borderRadius: 144 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  title: { marginTop: 24, textAlign: 'center', fontSize: 30, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },
  text: { marginTop: 12, maxWidth: 300, textAlign: 'center', fontSize: 18, lineHeight: 25, color: c.royal100 },
  foot: { paddingHorizontal: 24, paddingBottom: 24, paddingTop: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 20 },
  dot: { height: 10, width: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.35)' },
  dotOn: { width: 32, backgroundColor: c.gold300 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 18, paddingVertical: 16, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  next: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 16, backgroundColor: c.gold400, elevation: 6 },
})
