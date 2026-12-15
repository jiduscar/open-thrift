import React from 'react'
import { StyleSheet, Text as RNText, TextInput as RNTextInput } from 'react-native'

// Work Sans (same font as the website). Android picks a font file per weight.
const FAMILY = { 400: 'WorkSans_400Regular', 500: 'WorkSans_500Medium', 600: 'WorkSans_600SemiBold', 700: 'WorkSans_700Bold' }
function withFont(style) {
  const flat = StyleSheet.flatten(style) || {}
  if (flat.fontFamily) return style
  let w = String(flat.fontWeight || '400')
  if (w === 'normal') w = '400'
  if (w === 'bold') w = '700'
  const n = Math.min(700, Math.max(400, Math.round(Number(w) / 100) * 100)) || 400
  const { fontWeight, ...rest } = flat
  return { ...rest, fontFamily: FAMILY[n] || FAMILY[400] }
}
export const Text = React.forwardRef(({ style, ...p }, ref) => <RNText ref={ref} {...p} style={withFont(style)} />)
export const TextInput = React.forwardRef(({ style, ...p }, ref) => <RNTextInput ref={ref} {...p} style={withFont(style)} />)
