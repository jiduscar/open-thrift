import { getApp, getApps, initializeApp } from 'firebase/app'
import { getReactNativePersistence, initializeAuth } from 'firebase/auth'
import { initializeFirestore } from 'firebase/firestore'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { FIREBASE } from './config'

export const app = getApps().length ? getApp() : initializeApp(FIREBASE)
export const auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
// Long polling is the reliable transport for Firestore listeners on React Native.
export const db = initializeFirestore(app, { experimentalForceLongPolling: true })
