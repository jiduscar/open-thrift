import * as Keychain from 'react-native-keychain'

const SERVICE = 'openthrift-login'

/** True if this phone has a fingerprint / face / screen lock that can protect saved logins. */
export async function biometricAvailable() {
  try { return !!(await Keychain.getSupportedBiometryType()) } catch { return false }
}

/** Saves the login behind the phone's biometrics. */
export async function saveLogin(email, password) {
  await Keychain.setGenericPassword(email, password, {
    service: SERVICE,
    accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
}

/** Marker stored instead of a password for accounts that sign in with Google. */
export const GOOGLE_LOGIN = '__google__'
export const saveGoogleLogin = (email) => saveLogin(email, GOOGLE_LOGIN)

export async function hasSavedLogin() {
  try { return !!(await Keychain.hasGenericPassword({ service: SERVICE })) } catch { return false }
}

/** Prompts for fingerprint/face and returns {email, password} or null. */
export async function readLogin() {
  try {
    const r = await Keychain.getGenericPassword({ service: SERVICE, authenticationPrompt: { title: 'Log in to Open Thrift' } })
    return r ? { email: r.username, password: r.password } : null
  } catch { return null }
}

export async function clearLogin() {
  try { await Keychain.resetGenericPassword({ service: SERVICE }) } catch {}
}
