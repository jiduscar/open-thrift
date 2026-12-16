import { GoogleAuthProvider, linkWithCredential, signInWithCredential } from 'firebase/auth'
import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin'
import { auth } from '../firebase'
import { GOOGLE_WEB_CLIENT_ID } from '../config'

export const googleEnabled = !!GOOGLE_WEB_CLIENT_ID
let configured = false

// A Google sign-in for an email that already has a password account is remembered and linked once they log in
// with their password, so both ways open the same account (same behaviour as the website).
let pending = null
export async function linkPendingGoogle(user) {
  if (!pending) return false
  const cred = pending
  pending = null
  await linkWithCredential(user, cred)
  return true
}

/** Signs in again without the account picker (used after a fingerprint check). Falls back to the picker if Google has no saved session. */
export async function signInWithGoogleQuietly() {
  if (!configured) { GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, offlineAccess: false }); configured = true }
  try {
    const res = await GoogleSignin.signInSilently()
    const idToken = res?.type === 'success' ? res.data?.idToken : null
    if (idToken) { await signInWithCredential(auth, GoogleAuthProvider.credential(idToken)); return 'ok' }
  } catch {}
  return signInWithGoogle()
}

/** Opens the Google account picker and signs in to Firebase. Returns 'ok', 'cancelled' or 'exists'. Throws other errors. */
export async function signInWithGoogle() {
  if (!configured) {
    GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, offlineAccess: false })
    configured = true
  }
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
  try { await GoogleSignin.signOut() } catch {} // always show the account picker
  let res
  try {
    res = await GoogleSignin.signIn()
  } catch (e) {
    if (isErrorWithCode(e) && (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS)) return 'cancelled'
    throw e
  }
  if (res.type !== 'success') return 'cancelled'
  const idToken = res.data?.idToken
  if (!idToken) throw new Error('Google did not return a sign-in token. Try again.')
  const cred = GoogleAuthProvider.credential(idToken)
  try {
    await signInWithCredential(auth, cred)
    return 'ok'
  } catch (e) {
    if (e?.code === 'auth/account-exists-with-different-credential') {
      pending = cred
      return 'exists'
    }
    throw e
  }
}
