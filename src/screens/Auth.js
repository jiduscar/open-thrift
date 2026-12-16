import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '../components/T'
import { SafeAreaView } from 'react-native-safe-area-context'
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import Svg, { Path } from 'react-native-svg'
import { Fingerprint, LogIn, UserPlus, X } from 'lucide-react-native'
import { auth, db } from '../firebase'
import { errMsg } from '../lib/api'
import { blockPhone } from '../lib/guard'
import { GOOGLE_LOGIN, biometricAvailable, hasSavedLogin, readLogin, saveGoogleLogin, saveLogin } from '../lib/biometric'
import { useToast } from '../contexts/ToastContext'
import { Btn, Field } from '../components/ui'
import Logo from '../components/Logo'
import { googleEnabled, linkPendingGoogle, signInWithGoogle, signInWithGoogleQuietly } from '../lib/google'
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

function GoogleLogo() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </Svg>
  )
}

/** "Continue with Google" for Log in and Create account, with an "or use email" divider underneath. */
function GoogleBlock() {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  if (!googleEnabled) return null
  const go = async () => {
    setBusy(true)
    try {
      const r = await signInWithGoogle()
      if (r === 'exists') toast('This email already has an account. Log in with your password once to connect Google.', 'error')
      if (r === 'ok' && auth.currentUser?.email && (await biometricAvailable()) && !(await hasSavedLogin())) {
        const em = auth.currentUser.email
        Alert.alert('Use fingerprint next time?', 'Log in faster with your fingerprint, face or screen lock.', [{ text: 'Not now', style: 'cancel' }, { text: 'Turn on', onPress: () => saveGoogleLogin(em).catch(() => {}) }])
      }
    } catch (e) {
      toast(e?.code === 'auth/network-request-failed' ? 'No internet connection.' : 'Google sign-in failed. Please try again.', 'error')
    }
    setBusy(false)
  }
  return (
    <View style={{ marginBottom: 20 }}>
      <Pressable onPress={go} disabled={busy} style={({ pressed }) => [s.google, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel="Continue with Google">
        {busy ? <ActivityIndicator color={c.navy700} /> : <GoogleLogo />}
        <Text style={{ fontWeight: '600', fontSize: 16, color: c.navy900 }}>Continue with Google</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: c.navy100 }} />
        <Text style={{ color: c.navy300, fontSize: 14 }}>or use email</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: c.navy100 }} />
      </View>
    </View>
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
      if (auth.currentUser && (await linkPendingGoogle(auth.currentUser).catch(() => false))) toast('Google is now connected. Next time just tap Continue with Google.', 'success')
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
    if (saved.password === GOOGLE_LOGIN) {
      try { await signInWithGoogleQuietly() } catch { toast('Google sign-in failed. Please try again.', 'error') }
      setBusy('')
      return
    }
    await login(saved.email, saved.password)
  }
  return (
    <Shell title="Welcome back" subtitle="Log in to continue thrifting." nav={navigation}>
      <GoogleBlock />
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
      <GoogleBlock />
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
  google: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: c.navy100 },
  link: { color: c.royal700, fontWeight: '600', fontSize: 15 },
})
