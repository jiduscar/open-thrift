import { PermissionsAndroid, Platform } from 'react-native'
import { arrayUnion, doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { api } from './api'

let messaging = null
try {
  // Present only in builds that include google-services.json (push enabled).
  messaging = require('@react-native-firebase/messaging').default
} catch {}

/** Asks for notification permission, saves this phone's token on the user and shows pushes that arrive while the app is open. */
export async function registerPush(uid, onForeground) {
  try {
    if (!messaging) return
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const r = await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS')
      if (r !== PermissionsAndroid.RESULTS.GRANTED) return
    }
    const token = await messaging().getToken()
    if (token) {
      await updateDoc(doc(db, 'users', uid), { fcmTokens: arrayUnion(token) })
      api.subscribePush({ token }).catch(() => {})
    }
    messaging().onTokenRefresh((t) => updateDoc(doc(db, 'users', uid), { fcmTokens: arrayUnion(t) }).catch(() => {}))
    messaging().onMessage(async (m) => onForeground?.(m.notification || m.data || {}))
  } catch (e) {
    // Push is optional: the app works without it.
  }
}
