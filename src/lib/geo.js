import AsyncStorage from '@react-native-async-storage/async-storage'
import Geolocation from '@react-native-community/geolocation'
import { PermissionsAndroid, Platform } from 'react-native'

const R = 6371
const rad = (d) => (d * Math.PI) / 180

export function distanceKm(a, b) {
  if (!a || !b) return null
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function formatDistance(km, precision) {
  if (km == null || Number.isNaN(km)) return ''
  if (precision !== 'exact') return km < 1 ? 'Under 1 km away' : `About ${Math.round(km)} km away`
  if (km < 0.1) return 'Under 100 m away'
  if (km < 1) return `${Math.round(km * 10) * 100} m away`
  if (km < 10) return `${(Math.round(km * 10) / 10).toFixed(1)} km away`
  return `${Math.round(km)} km away`
}

export const roundCoord = (n, places = 4) => Number(Number(n).toFixed(places))

/** Current GPS position: resolves {lat, lng}, rejects with a readable Error. */
export async function getPosition() {
  if (Platform.OS === 'android') {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION)
    if (r !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('Location permission was denied. Allow it in your phone settings and try again.')
  }
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (p) => resolve({ lat: roundCoord(p.coords.latitude), lng: roundCoord(p.coords.longitude) }),
      () => reject(new Error('Could not get your location. Check that location is on and try again.')),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60 * 1000 },
    )
  })
}

const norm = (s) => String(s || '').toLowerCase().replace(/\bstate\b/g, '').replace(/[^a-z]/g, '')
const STATE_ALIASES = { fct: 'federalcapitalterritory' }

async function search(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10&language=en&format=json&countryCode=NG`
  const res = await fetch(url)
  if (!res.ok) throw new Error('geocoder unavailable')
  return (await res.json()).results || []
}

/** Centre point of a Nigerian State + LGA (about 1 km precision), cached on the phone. */
export async function geocodeArea(state, lga) {
  const key = `ot_geo:${state}|${lga}`
  try {
    const hit = JSON.parse(await AsyncStorage.getItem(key))
    if (hit?.lat != null) return hit
  } catch {}
  const want = STATE_ALIASES[norm(state)] || norm(state)
  const pick = (rs) => rs.find((r) => norm(r.admin1) === want || norm(r.admin1).includes(want) || want.includes(norm(r.admin1))) || null
  try {
    let r = pick(await search(lga))
    if (!r) r = pick(await search(`${lga} ${state}`))
    if (!r) r = (await search(state))[0] || null
    if (!r) return null
    const out = { lat: roundCoord(r.latitude, 3), lng: roundCoord(r.longitude, 3) }
    await AsyncStorage.setItem(key, JSON.stringify(out))
    return out
  } catch {
    return null
  }
}
