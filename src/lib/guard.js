import { api } from './api'
// Keeps phone numbers out of names, item names and descriptions. Mirrors has_phone() in web/public/api/fn.php.
const WORDS = { zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' }

/** True when the text hides a phone number: 7+ digits (spaced, dashed, o for 0) or spelled-out digits. */
export function hasPhone(text) {
  let t = String(text || '').toLowerCase()
  t = t.replace(/\d{1,3}(?:,\d{3})+(?!\d)/g, ' ') // prices like 1,500,000
  t = t.replace(/\b(zero|oh|one|two|three|four|five|six|seven|eight|nine)\b/g, (m) => WORDS[m])
  let digits = 0
  let real = 0
  for (const c of [...t, '#']) {
    if (/\d/.test(c)) { digits++; real++ }
    else if ((c === 'o' || c === 'l' || c === 'i') && real > 0) digits++
    else if (digits > 0 && /[\s.\-()/+_,*]/.test(c)) continue
    else {
      if (digits >= 7 && real >= 5) return true
      digits = 0
      real = 0
    }
  }
  return false
}

/**
 * Call before saving a name, item name or description. If it holds a phone number this reports the attempt
 * (the server counts the warning, tells the admins and suspends at 3), shows the warning and returns true (= stop the save).
 * Pass signedIn=false on the sign-up form, where there is no account to warn yet.
 */
export async function blockPhone(field, text, toast, signedIn = true) {
  if (!hasPhone(text)) return false
  if (!signedIn) {
    toast('Phone numbers are not allowed in your name.', 'error')
    return true
  }
  try {
    const r = await api.reportViolation({ field, text })
    if (r?.suspended) toast('Your account has been suspended for repeatedly sharing phone numbers.', 'error')
    else if (r?.n) toast(`Phone numbers are not allowed here. Warning ${r.n} of ${r.max}. At ${r.max} your account is suspended.`, 'error')
    else toast('Phone numbers are not allowed here.', 'error')
  } catch (e) {
    if (/No phone number/i.test(e?.message || '')) return false
    toast('Phone numbers are not allowed here.', 'error')
  }
  return true
}
