import { tokensLeft } from '../lib/format'
import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Bell, Coins, Compass, Heart, Plus, Receipt, Shield, User } from 'lucide-react-native'
import { Text } from './T'
import Logo from './Logo'
import Gradient from './Gradient'
import { useAuth } from '../contexts/AuthContext'
import { useInbox } from '../hooks/useInbox'
import { c } from '../theme'

/** Royal-blue top bar, as on the website: logo + Log in / Sign up, or tokens + bell when signed in. */
export function AppHeader() {
  const nav = useNavigation()
  const { user, profile, isAdmin } = useAuth()
  const { unread } = useInbox()
  const insets = useSafeAreaInsets()
  return (
    <View style={[s.header, { paddingTop: insets.top }]}>
      <View style={s.row}>
        <Pressable onPress={() => nav.navigate('Tabs', { screen: 'Explore' })}><Logo light /></Pressable>
        {!user ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => nav.navigate('Login')} style={s.ghost}><Text style={s.ghostTxt}>Log in</Text></Pressable>
            <Pressable onPress={() => nav.navigate('Register')} style={s.gold}><Text style={s.goldTxt}>Sign up</Text></Pressable>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {isAdmin ? <Pressable onPress={() => nav.navigate('Admin')} style={s.iconBtn}><Shield size={18} color={c.navy900} /></Pressable> : null}
            <Pressable onPress={() => nav.navigate('Tokens')} style={s.tokens}><Coins size={16} color={c.gold500} /><Text style={{ fontWeight: '600', color: c.navy900, fontSize: 14 }}>{tokensLeft(profile)}</Text></Pressable>
            <Pressable onPress={() => nav.navigate('Inbox')} style={s.iconBtn} accessibilityLabel="Notifications">
              <Bell size={18} color={c.navy900} />
              {unread > 0 ? <View style={s.badge}><Text style={{ fontSize: 11, fontWeight: '700', color: c.navy900 }}>{unread > 9 ? '9+' : unread}</Text></View> : null}
            </Pressable>
          </View>
        )}
      </View>
    </View>
  )
}

const TABS = [
  { name: 'Explore', label: 'Explore', icon: Compass },
  { name: 'Favorites', label: 'Favorites', icon: Heart },
  { name: 'Sell', label: 'Sell', icon: Plus, center: true },
  { name: 'Transactions', label: 'Transactions', icon: Receipt },
  { name: 'Profile', label: 'Profile', icon: User },
]

/** Floating rounded bottom bar with the raised gold + button, as on the website. */
export function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets()
  const active = state.routes[state.index]?.name
  return (
    <View style={{ paddingTop: 30, paddingBottom: Math.max(insets.bottom, 8), paddingHorizontal: 12, backgroundColor: 'transparent', position: 'relative' }} pointerEvents="box-none">
      <View style={s.bar}>
        {TABS.map((t) => {
          const on = active === t.name
          const press = () => navigation.navigate(t.name)
          if (t.center) {
            return (
              <Pressable key={t.name} onPress={press} style={s.centerWrap} accessibilityLabel="Sell an item">
                <View style={s.center}>
                  <Gradient from={{ x: 0, y: 0 }} to={{ x: 1, y: 1 }} stops={[[0, '#ffe589'], [1, '#ffd54a']]} />
                  <Plus size={30} color={c.navy900} />
                </View>
              </Pressable>
            )
          }
          const Icon = t.icon
          return (
            <Pressable key={t.name} onPress={press} style={s.tab} accessibilityLabel={t.label}>
              <View style={[s.iconWrap, on && { backgroundColor: c.royal50 }]}>
                <Icon size={20} color={on ? c.royal700 : c.navy400} fill={on && t.icon === Heart ? c.royal700 : 'none'} />
              </View>
              <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '500', color: on ? c.royal700 : c.navy400 }}>{t.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  header: { backgroundColor: c.royal600, borderBottomWidth: 1, borderBottomColor: c.royal700, elevation: 4 },
  row: { height: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ghost: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  ghostTxt: { color: '#fff', fontWeight: '600', fontSize: 14 },
  gold: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, backgroundColor: c.gold300 },
  goldTxt: { color: c.navy900, fontWeight: '600', fontSize: 14 },
  tokens: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: c.gold300, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  bar: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#fff', borderRadius: 26, paddingHorizontal: 4, paddingBottom: 6, paddingTop: 4, elevation: 12, shadowColor: '#262a31', shadowOpacity: 0.12, shadowRadius: 16 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 6, gap: 2 },
  iconWrap: { borderRadius: 999, padding: 6 },
  centerWrap: { flex: 1, alignItems: 'center' },
  center: { width: 64, height: 64, borderRadius: 32, marginTop: -34, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: c.cream, elevation: 8 },
})
