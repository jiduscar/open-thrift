import { useMemo } from 'react'
import { collection, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../contexts/AuthContext'
import { useLiveQuery } from './useLive'
import { toDate } from '../lib/format'

const msgTime = (m) => toDate(m.createdAt)?.getTime?.() || 0

export function groupThreads(items) {
  const map = new Map()
  for (const m of items) {
    const id = m.threadId || m.id
    if (!map.has(id)) map.set(id, { id, subject: m.subject || m.title || 'Message', messages: [] })
    map.get(id).messages.push(m)
  }
  const list = [...map.values()]
  for (const t of list) {
    t.messages.sort((a, b) => msgTime(a) - msgTime(b))
    t.last = t.messages[t.messages.length - 1]
    t.unread = t.messages.filter((m) => !m.read).length
    t.replyable = t.messages.some((m) => m.replyable)
    t.starred = t.messages.some((m) => m.starred)
    t.archived = t.messages.every((m) => m.archived)
  }
  return list.sort((a, b) => Number(b.starred) - Number(a.starred) || msgTime(b.last) - msgTime(a.last))
}

export function useInbox() {
  const { user } = useAuth()
  const q = useMemo(() => (user ? query(collection(db, 'users', user.uid, 'notifications'), orderBy('createdAt', 'desc'), limit(300)) : null), [user?.uid])
  const { data: all, loading } = useLiveQuery(q, [user?.uid])
  const alerts = useMemo(() => all.filter((n) => n.kind !== 'inbox'), [all])
  const threads = useMemo(() => groupThreads(all.filter((n) => n.kind === 'inbox')), [all])
  const unread = alerts.filter((n) => !n.read).length + threads.filter((t) => !t.archived).reduce((n, t) => n + t.unread, 0)
  return { all, alerts, threads, loading, unread }
}
