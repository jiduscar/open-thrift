import React, { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet } from 'react-native'
import { Text } from '../components/T'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { c, radius } from '../theme'

const Ctx = createContext(() => {})

export function ToastProvider({ children }) {
  const [t, setT] = useState(null)
  const op = useRef(new Animated.Value(0)).current
  const timer = useRef(null)
  const insets = useSafeAreaInsets()
  const toast = useCallback((message, type = 'info') => {
    clearTimeout(timer.current)
    setT({ message, type })
    Animated.timing(op, { toValue: 1, duration: 160, useNativeDriver: true }).start()
    timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setT(null)), type === 'error' ? 4500 : 2600)
  }, [op])
  return (
    <Ctx.Provider value={toast}>
      {children}
      {t && (
        <Animated.View pointerEvents="box-none" style={[styles.wrap, { opacity: op, top: insets.top + 8 }]}>
          <Pressable onPress={() => setT(null)} style={[styles.box, t.type === 'error' && { backgroundColor: c.red }, t.type === 'success' && { backgroundColor: c.green }]}>
            <Text style={styles.txt}>{t.message}</Text>
          </Pressable>
        </Animated.View>
      )}
    </Ctx.Provider>
  )
}
export const useToast = () => useContext(Ctx)

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, zIndex: 999, alignItems: 'center' },
  box: { backgroundColor: c.navy900, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.md, maxWidth: 520 },
  txt: { color: '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center' },
})
