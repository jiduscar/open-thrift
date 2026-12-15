import React from 'react'
import { View } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import { Text } from './T'
import { c } from '../theme'

export function LogoMark({ size = 36 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect width="64" height="64" rx="16" fill="#2f52cc" />
      <Path d="M20 26h24l-2 22a4 4 0 0 1-4 3.6H26a4 4 0 0 1-4-3.6z" fill="#fcc41a" />
      <Path d="M26 26v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
    </Svg>
  )
}

export default function Logo({ light = false, size = 36, fontSize = 20 }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={light ? { backgroundColor: '#fff', borderRadius: 12, padding: 2 } : null}><LogoMark size={size} /></View>
      <Text style={{ fontSize, fontWeight: '700', color: light ? '#fff' : c.navy900, letterSpacing: -0.3 }}>
        Open <Text style={{ color: light ? c.gold300 : c.royal600, fontWeight: '700' }}>Thrift</Text>
      </Text>
    </View>
  )
}
