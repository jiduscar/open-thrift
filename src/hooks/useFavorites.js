import { useCallback, useMemo } from 'react'
import { collection, deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useNavigation } from '@react-navigation/native'
import { db } from '../firebase'
import { useAuth } from '../contexts/AuthContext'
import { useLiveQuery } from './useLive'

export function useFavorites() {
  const { user } = useAuth()
  const nav = useNavigation()
  const uid = user?.uid
  const q = useMemo(() => (uid ? collection(db, 'users', uid, 'favorites') : null), [uid])
  const { data, loading } = useLiveQuery(q, [uid])
  const ids = useMemo(() => new Set(data.map((f) => f.id)), [data])
  const add = useCallback((p) => setDoc(doc(db, 'users', uid, 'favorites', p.id), { productId: p.id, title: p.title, price: p.price, image: p.images?.[0] || '', createdAt: serverTimestamp() }), [uid])
  const remove = useCallback((id) => deleteDoc(doc(db, 'users', uid, 'favorites', id)), [uid])
  // Saving needs an account: guests are sent to log in.
  const toggle = useCallback((p) => (!uid ? nav.navigate('Login') : ids.has(p.id) ? remove(p.id) : add(p)), [uid, ids, add, remove, nav])
  return { favorites: data, ids, loading, add, remove, toggle }
}
