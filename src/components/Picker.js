import React, { useMemo, useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native'
import { Text, TextInput } from './T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Check, ChevronDown, X } from 'lucide-react-native'
import { c, radius } from '../theme'

/** Tap-to-choose field: opens a searchable full-screen list. */
export default function Picker({ label, value, options, onChange, placeholder = 'Select', disabled, searchable = true }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const list = useMemo(() => options.filter((o) => !q || o.toLowerCase().includes(q.toLowerCase())), [options, q])
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable onPress={() => !disabled && setOpen(true)} style={[s.box, disabled && { opacity: 0.5 }]}>
        <Text style={{ flex: 1, fontSize: 16, color: value ? c.navy900 : c.navy300 }}>{value || placeholder}</Text>
        <ChevronDown size={18} color={c.navy400} />
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={s.top}>
            <Text style={{ flex: 1, fontSize: 18, fontWeight: '800', color: c.navy900 }}>{label || 'Choose'}</Text>
            <Pressable onPress={() => { setOpen(false); setQ('') }} hitSlop={10}><X size={24} color={c.navy700} /></Pressable>
          </View>
          {searchable && options.length > 10 ? <TextInput value={q} onChangeText={setQ} placeholder="Search…" placeholderTextColor={c.navy300} style={s.search} /> : null}
          <FlatList data={list} keyExtractor={(o) => o} keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable onPress={() => { onChange(item); setOpen(false); setQ('') }} style={s.item}>
                <Text style={{ flex: 1, fontSize: 16, color: c.navy900 }}>{item}</Text>
                {item === value ? <Check size={18} color={c.royal600} /> : null}
              </Pressable>
            )} />
        </SafeAreaView>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: c.navy700, marginBottom: 6 },
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: c.navy200, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 50 },
  top: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  search: { marginHorizontal: 16, marginBottom: 8, borderWidth: 1, borderColor: c.navy200, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: c.navy900 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: c.navy50 },
})
