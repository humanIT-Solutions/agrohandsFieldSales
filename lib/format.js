/** Money, dates and distances. Numbers stay in Latin digits (en-IN grouping) everywhere, as shopkeepers read them; words and names follow the chosen language. */
import { curLocale, tr } from '@/lib/i18n-runtime'

const inr0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const DAY_NAMES = DAY_EN // kept for any direct importers; prefer dayLong/dayShort

export const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100
export const rupees = (value) => `₹${inr0.format(Math.round(Number(value) || 0))}`
export const rupeesExact = (value) => `₹${inr2.format(Number(value) || 0)}`

/** Count + unit. English keeps singular/plural; other languages use one localized phrase keyed by the English singular (u_<one>). */
export const plural = (count, one, many = `${one}s`) => {
  if (curLocale() === 'en') return `${count} ${count === 1 ? one : many}`
  return tr(`u_${one}`, { n: count })
}

const pad = (num) => String(num).padStart(2, '0')
/** Local calendar day as YYYY-MM-DD (never toISOString, which shifts the day in India). */
export const isoDay = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
export const parseDay = (iso) => {
  const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}
export const addDays = (iso, days) => {
  const date = parseDay(iso)
  date.setDate(date.getDate() + days)
  return isoDay(date)
}
export const daysBetween = (fromIso, toIso) => Math.round((parseDay(toIso) - parseDay(fromIso)) / 86400000)

const intlDate = (date, opts) => { try { return new Intl.DateTimeFormat(`${curLocale()}-IN`, opts).format(date) } catch { return null } }

export const niceDate = (iso) => {
  const date = parseDay(iso)
  if (curLocale() === 'en') return `${pad(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
  return intlDate(date, { day: '2-digit', month: 'short', year: 'numeric' }) || `${pad(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}
export const shortDate = (iso) => {
  const date = parseDay(iso)
  if (curLocale() === 'en') return `${pad(date.getDate())} ${MONTHS[date.getMonth()]}`
  return intlDate(date, { day: '2-digit', month: 'short' }) || `${pad(date.getDate())} ${MONTHS[date.getMonth()]}`
}
export const dayLong = (weekdayIndex) => {
  if (curLocale() === 'en') return DAY_EN[weekdayIndex]
  const ref = new Date(2024, 0, 7 + weekdayIndex) // 2024-01-07 is a Sunday
  return intlDate(ref, { weekday: 'long' }) || DAY_EN[weekdayIndex]
}
export const dayShort = (weekdayIndex) => {
  if (curLocale() === 'en') return DAY_EN[weekdayIndex].slice(0, 3)
  const ref = new Date(2024, 0, 7 + weekdayIndex)
  return intlDate(ref, { weekday: 'short' }) || DAY_EN[weekdayIndex].slice(0, 3)
}
export const weekday = (iso) => dayShort(parseDay(iso).getDay())
export const monthName = (iso) => {
  const date = parseDay(iso)
  if (curLocale() === 'en') return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`
  return intlDate(date, { month: 'short', year: 'numeric' }) || `${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}
export const niceTime = (timestamp) => {
  const date = new Date(timestamp)
  if (curLocale() !== 'en') { const out = intlDate(date, { hour: 'numeric', minute: '2-digit', hour12: true }); if (out) return out }
  const hour = date.getHours()
  return `${hour % 12 || 12}:${pad(date.getMinutes())} ${hour < 12 ? 'am' : 'pm'}`
}
export const distanceText = (metres) => {
  if (metres == null || !Number.isFinite(metres)) return ''
  return metres < 1000 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`
}
export const clock = (ms) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`
}
export const minutesText = (ms) => {
  const minutes = Math.max(0, Math.round(ms / 60000))
  if (minutes < 60) return tr('{{n}} min', { n: minutes })
  return tr('{{h}} h {{m}} min', { h: Math.floor(minutes / 60), m: minutes % 60 })
}
export const initials = (name) => {
  const words = String(name || '').trim().split(/\s+/)
  return ((words[0]?.[0] || '') + (words[1]?.[0] || '')).toUpperCase()
}
/** One id per saved form. The ERP refuses the same id twice, so a retry never makes a duplicate. */
export const newRef = () => globalThis.crypto?.randomUUID?.()
  ?? `ref-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
