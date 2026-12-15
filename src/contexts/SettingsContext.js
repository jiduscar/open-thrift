import React, { createContext, useContext, useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { CATEGORIES, DEFAULT_TIERS } from '../lib/format'

export const DEFAULT_SETTINGS = {
  tokenTiers: DEFAULT_TIERS,
  tokenPacks: [
    { id: 'starter', tokens: 5, price: 500, label: 'Starter' },
    { id: 'value', tokens: 15, price: 1000, label: 'Value' },
    { id: 'pro', tokens: 30, price: 1500, label: 'Best value' },
  ],
  categories: CATEGORIES,
  faqs: [
    { q: 'How do I sell an item?', a: 'Tap the + button, add photos, fill in the details like price and condition, and tap "List item". Your item is visible to buyers immediately.' },
    { q: 'How do tokens work?', a: "Tokens unlock a seller's phone number and email. Cheaper items cost fewer tokens. Tokens are valid for 1 month; buying more extends the whole balance to 1 month from that purchase. Once unlocked, the contact stays in your Transactions." },
    { q: 'Who pays for delivery?', a: "The seller decides. You can see it on each item's details." },
    { q: 'Can I return an item?', a: 'Returns depend on the seller. We recommend chatting with the seller and checking the item before you pay.' },
  ],
  welcomeTokens: 2,
  supportEmail: '',
}
const Ctx = createContext(DEFAULT_SETTINGS)

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  useEffect(() => onSnapshot(doc(db, 'config', 'settings'), (s) => setSettings({ ...DEFAULT_SETTINGS, ...(s.data() || {}), categories: CATEGORIES }), () => {}), [])
  return <Ctx.Provider value={settings}>{children}</Ctx.Provider>
}
export const useSettings = () => useContext(Ctx)
