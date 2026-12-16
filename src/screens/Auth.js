import React, { useEffect, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { Fingerprint, LogIn, UserPlus, X } from 'lucide-react-native'
import { auth, db } from '../firebase'
import { errMsg } from '../lib/api'
import { blockPhone } from '../lib/guard'
import { biometricAvailable, hasSavedLogin, readLogin, saveLogin } from '../lib/biometric'
import { useToast } from '../contexts/ToastContext'
import { Btn, Field } from '../components/ui'
import Logo from '../components/Logo'
import { c } from '../theme'

function Shell({ title, subtitle, children, nav }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.cream }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
            <Logo />
            <Pressable onPress={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} hitSlop={12} style={s.close}><X size={20} color={c.navy700} /></Pressable>
          </View>
          <Text style={s.title}>{title}</Text>
          {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
          <View style={{ marginTop: 28 }}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export function Login({ navigation }) {
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState('')
  const [bio, setBio] = useState(false)
  useEffect(() => { (async () => setBio((await biometricAvailable()) && (await hasSavedLogin())))() }, [])

  const login = async (e = email, p = password) => {
    setBusy('pw')
    try {
      try {
        await signInWithEmailAndPassword(auth, e.trim(), p)
      } catch (err) {
        // Keyboards sometimes add a space after a suggested word; retry once without surrounding spaces.
        const bad = err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password'
        if (!bad || p === p.trim()) throw err
        await signInWithEmailAndPassword(auth, e.trim(), p.trim())
      }
      if (e === email && (await biometricAvailable()) && !(await hasSavedLogin())) {
        Alert.alert('Use fingerprint next time?', 'Log in faster with your fingerprint, face or screen lock.', [{ text: 'Not now', style: 'cancel' }, { text: 'Turn on', onPress: () => saveLogin(e.trim(), p).catch(() => {}) }])
      }
    } catch (err) {
      const bad = err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password'
      toast(bad ? 'Wrong email or password. If you signed up with Google on the website, tap Forgot password to set one for the app.' : errMsg(err), 'error')
      setBusy('')
    }
  }
  const biometric = async () => {
    setBusy('bio')
    const saved = await readLogin()
    if (!saved) { setBusy(''); return }
    await login(saved.email, saved.password)
  }
  return (
    <Shell title="Welcome back" subtitle="Log in to continue thrifting." nav={navigation}>
      {bio && <Btn title="Log in with fingerprint" icon={<Fingerprint size={20} color="#fff" />} variant="dark" onPress={biometric} loading={busy === 'bio'} style={{ marginBottom: 18 }} />}
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" placeholder="you@email.com" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="password" placeholder="••••••••" />
      <Pressable onPress={() => navigation.navigate('Forgot')} style={{ alignSelf: 'flex-end', marginBottom: 16 }}><Text style={s.link}>Forgot password?</Text></Pressable>
      <Btn title="Log in" icon={<LogIn size={18} color="#fff" />} onPress={() => login()} loading={busy === 'pw'} disabled={!email || !password} />
      <Pressable onPress={() => navigation.replace('Register')} style={{ marginTop: 20, alignItems: 'center' }}><Text style={{ color: c.navy500, fontSize: 15 }}>New here? <Text style={s.link}>Create an account</Text></Text></Pressable>
    </Shell>
  )
}

export function Register({ navigation }) {
  const toast = useToast()
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (v) => setF({ ...f, [k]: v })
  const submit = async () => {
    if (!f.name.trim()) return toast('Enter your name.', 'error')
    if (await blockPhone('name', f.name, toast, false)) return
    if (!/^\+?\d[\d\s-]{9,}$/.test(f.phone.trim())) return toast('Enter a valid phone number.', 'error')
    setBusy(true)
    try {
      const { user } = await createUserWithEmailAndPassword(auth, f.email.trim(), f.password)
      await updateProfile(user, { displayName: f.name.trim() })
      await setDoc(doc(db, 'users', user.uid), { name: f.name.trim(), email: user.email, phone: f.phone.trim(), tokens: 0, role: 'user', disabled: false, createdAt: serverTimestamp() })
      sendEmailVerification(user).catch(() => {})
      toast('Welcome to Open Thrift!', 'success')
    } catch (err) {
      toast(errMsg(err), 'error')
      setBusy(false)
    }
  }
  return (
    <Shell title="Create your account" subtitle="Buyers see your contact only after unlocking it." nav={navigation}>
      <Field label="Full name" value={f.name} onChangeText={set('name')} autoComplete="name" placeholder="Ada Okafor" />
      <Field label="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" placeholder="you@email.com" />
      <Field label="Phone (shown to buyers who unlock)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="0803 000 0000" />
      <Field label="Password" value={f.password} onChangeText={set('password')} secureTextEntry placeholder="At least 6 characters" />
      <Btn title="Create account" icon={<UserPlus size={18} color="#fff" />} onPress={submit} loading={busy} disabled={!f.email || !f.password || !f.phone} />
      <Pressable onPress={() => navigation.replace('Login')} style={{ marginTop: 20, alignItems: 'center' }}><Text style={{ color: c.navy500, fontSize: 15 }}>Already have an account? <Text style={s.link}>Log in</Text></Text></Pressable>
    </Shell>
  )
}

export function Forgot({ navigation }) {
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async () => {
    setBusy(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      toast('Reset link sent. Check your email.', 'success')
      navigation.goBack()
    } catch (err) {
      toast(errMsg(err), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Shell title="Reset password" subtitle="We'll email you a link to set a new one." nav={navigation}>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@email.com" />
      <Btn title="Send reset link" onPress={send} loading={busy} disabled={!email} />
    </Shell>
  )
}

const s = StyleSheet.create({
  close: { alignSelf: 'flex-end', width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 30, fontWeight: '700', color: c.navy900, letterSpacing: -0.5 },
  sub: { color: c.navy400, fontSize: 16, marginTop: 4 },
  link: { color: c.royal700, fontWeight: '600', fontSize: 15 },
})
