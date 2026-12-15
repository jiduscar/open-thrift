import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'

/** Live Firestore query. Pass a memoised query (or null). */
export function useLiveQuery(q, deps = []) {
  const [state, setState] = useState({ data: [], loading: true, error: null })
  useEffect(() => {
    if (!q) {
      setState({ data: [], loading: false, error: null })
      return
    }
    setState((s) => ({ ...s, loading: true }))
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })), loading: false, error: null }),
      (error) => setState({ data: [], loading: false, error }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return state
}

/** Live single document: pass a path array like ['users', uid] (or null). */
export function useLiveDoc(path, deps = []) {
  const [state, setState] = useState({ data: null, loading: true })
  useEffect(() => {
    if (!path) {
      setState({ data: null, loading: false })
      return
    }
    return onSnapshot(
      doc(db, ...path),
      (s) => setState({ data: s.exists() ? { id: s.id, ...s.data() } : null, loading: false }),
      () => setState({ data: null, loading: false }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return state
}
