import React from 'react'
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text, TextInput } from './T'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronLeft } from 'lucide-react-native'
import { c, radius, shadow } from '../theme'

export const Screen = ({ children, style, edges = ['top'] }) => (
  <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: c.cream }, style]}>{children}</SafeAreaView>
)

export function Header({ title, onBack, right, sub }) {
  return (
    <View style={s.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={10} style={s.backBtn} accessibilityLabel="Back"><ChevronLeft size={22} color={c.navy900} /></Pressable>
      ) : <View style={{ width: 8 }} />}
      <View style={{ flex: 1 }}>
        <Text style={s.headerTitle} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={s.headerSub} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  )
}

export function Btn({ title, onPress, variant = 'primary', icon, loading, disabled, style, small }) {
  const dis = disabled || loading
  const bg = variant === 'primary' ? c.royal600 : variant === 'danger' ? c.red : variant === 'gold' ? c.gold300 : variant === 'dark' ? c.navy900 : '#fff'
  const fg = variant === 'ghost' ? c.navy800 : variant === 'gold' ? c.navy900 : '#fff'
  return (
    <Pressable
      onPress={dis ? undefined : onPress}
      style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: bg, opacity: dis ? 0.55 : pressed ? 0.85 : 1 }, variant === 'ghost' && { borderWidth: 1, borderColor: c.navy200 }, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon}
      <Text style={[s.btnTxt, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>
    </Pressable>
  )
}

export function Field({ label, style, inputStyle, multiline, ...rest }) {
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={c.navy300} style={[s.input, multiline && { minHeight: 110, textAlignVertical: 'top' }, inputStyle]} multiline={multiline} {...rest} />
    </View>
  )
}

export const Chip = ({ label, active, onPress, icon, style }) => (
  <Pressable onPress={onPress} style={[s.chip, active && s.chipOn, style]}>
    {icon}
    <Text style={[s.chipTxt, active && { color: c.navy900, fontWeight: '700' }]}>{label}</Text>
  </Pressable>
)

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>

export const Spinner = ({ size = 'large', style }) => <ActivityIndicator size={size} color={c.royal600} style={style} />
export const Loader = () => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}><Spinner /></View>

export function Empty({ icon, title, text, action }) {
  return (
    <View style={{ alignItems: 'center', padding: 32 }}>
      {icon ? <View style={s.emptyIcon}>{icon}</View> : null}
      <Text style={{ fontSize: 18, fontWeight: '700', color: c.navy900, textAlign: 'center' }}>{title}</Text>
      {text ? <Text style={{ marginTop: 6, color: c.navy500, textAlign: 'center' }}>{text}</Text> : null}
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </View>
  )
}

const PALETTE = ['#2f52cc', '#0e8f6e', '#b4571b', '#7a3fb3', '#c0392b', '#16758a', '#6b7a1f', '#a23b72']
export function Avatar({ name = '?', photo, size = 40, square }) {
  const ini = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'
  const col = PALETTE[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % PALETTE.length]
  const r = square ? size * 0.28 : size / 2
  if (photo) return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: r, backgroundColor: c.navy100 }} />
  return <View style={{ width: size, height: size, borderRadius: r, backgroundColor: col, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{ini}</Text></View>
}

export const Badge = ({ text, tone = 'amber', style }) => (
  <View style={[{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.full, backgroundColor: tone === 'amber' ? c.amber100 : tone === 'red' ? '#fee2e2' : tone === 'green' ? c.mint100 : c.navy100 }, style]}>
    <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase', color: tone === 'amber' ? c.amber800 : tone === 'red' ? '#b91c1c' : tone === 'green' ? c.mint700 : c.navy700 }}>{text}</Text>
  </View>
)

/** Bottom sheet / dialog. */
export function Sheet({ open, onClose, title, children, full }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={s.backdrop} onPress={onClose} />
        <View style={[s.sheet, full && { maxHeight: '92%' }, { paddingBottom: insets.bottom + 12 }]}>
          <View style={s.grab} />
          {title ? <Text style={s.sheetTitle}>{title}</Text> : null}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** Title + Cancel/Confirm only. */
export function Confirm({ open, title, confirmLabel = 'Delete', danger = true, onCancel, onConfirm, busy, children }) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={s.center}>
        <View style={s.dialog}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: c.navy900, textAlign: 'center' }}>{title}</Text>
          {children ? <View style={{ marginTop: 14 }}>{children}</View> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
            <Btn title="Cancel" variant="ghost" onPress={onCancel} style={{ flex: 1 }} />
            <Btn title={confirmLabel} variant={danger ? 'danger' : 'primary'} onPress={onConfirm} loading={busy} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  )
}

export const Row = ({ icon, label, hint, onPress, danger, last }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [s.row, !last && { borderBottomWidth: 1, borderBottomColor: c.navy50 }, pressed && { backgroundColor: c.navy50 }]}>
    <View style={[s.rowIcon, danger && { backgroundColor: c.gold100 }]}>{icon}</View>
    <Text style={[s.rowTxt, danger && { color: c.royal700 }]}>{label}</Text>
    {hint ? <Text style={{ color: c.navy400, fontSize: 13 }}>{hint}</Text> : null}
  </Pressable>
)

export const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.navy100 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: c.navy900 },
  headerSub: { fontSize: 12, color: c.navy500 },
  btn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 50, paddingHorizontal: 20, borderRadius: radius.md },
  btnSmall: { minHeight: 38, paddingHorizontal: 14, borderRadius: 12 },
  btnTxt: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', color: c.navy700, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: c.navy200, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 14 : 10, fontSize: 16, color: c.navy900 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, backgroundColor: '#fff', borderWidth: 1, borderColor: c.navy100 },
  chipOn: { backgroundColor: c.navy200, borderColor: c.navy200 },
  chipTxt: { color: c.navy600, fontSize: 14, fontWeight: '500' },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, ...shadow, shadowOpacity: 0.06, elevation: 1 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.navy50, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(12,19,48,0.55)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, maxHeight: '85%' },
  grab: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: c.navy200, marginBottom: 12 },
  sheetTitle: { fontSize: 19, fontWeight: '800', color: c.navy900, marginBottom: 14 },
  center: { flex: 1, backgroundColor: 'rgba(12,19,48,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 380, backgroundColor: '#fff', borderRadius: 24, padding: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
  rowIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: c.navy50, alignItems: 'center', justifyContent: 'center' },
  rowTxt: { flex: 1, fontSize: 16, fontWeight: '600', color: c.navy900 },
})
