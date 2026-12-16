import React, { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { api, errMsg } from '../lib/api'
import { registerPush } from '../lib/push'
import { useToast } from './ToastContext'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const toast = useToast()
  const [user, setUser] = useState(undefined) // undefined = still loading
  const [profile, setProfile] = useState(null)

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u || null)), [])

  useEffect(() => {
    if (!user) {
      setProfile(null)
      return
    }
    let adminRefreshed = false
    let onboarding = false
    let creating = false
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        // First Google sign-in: create the same profile an email sign-up gets (the phone number is asked for when they first sell).
        if (!snap.exists() && !creating && !snap.metadata.hasPendingWrites && user.providerData.some((p) => p.providerId === 'google.com')) {
          creating = true
          setDoc(doc(db, 'users', user.uid), { name: (user.displayName || (user.email || 'user').split('@')[0]).slice(0, 100), email: user.email, phone: '', tokens: 0, role: 'user', disabled: false, createdAt: serverTimestamp() })
            .then(() => toast('Welcome to Open Thrift!', 'success'))
            .catch((err) => toast(errMsg(err), 'error'))
        }
        const data = snap.exists() ? { id: snap.id, ...snap.data() } : { id: user.uid, tokens: 0, pending: true }
        if (snap.exists() && (!data.onboarded || (user.emailVerified && !data.verifiedChecked)) && !onboarding && !snap.metadata.hasPendingWrites) {
          onboarding = true
          api.onboard().then((r) => { if (r?.bonus) toast(`${r.bonus} free tokens added. Happy thrifting!`, 'success') }).catch(() => { onboarding = false })
        }
        if (data.role === 'admin' && !adminRefreshed) {
          adminRefreshed = true
          user.getIdToken(true).catch(() => {})
        }
        setProfile(data)
      },
      () => setProfile({ id: user.uid, tokens: 0 }),
    )
    registerPush(user.uid, (n) => toast(`${n.title || 'Notification'}${n.body ? ': ' + n.body : ''}`))
    return unsub
  }, [user, toast])

  const value = {
    user,
    profile,
    loading: user === undefined || (!!user && !profile),
    isAdmin: profile?.role === 'admin',
    suspended: !!profile?.disabled,
    logout: () => signOut(auth),
  }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}
export const useAuth = () => useContext(AuthCtx)
export { errMsg }
