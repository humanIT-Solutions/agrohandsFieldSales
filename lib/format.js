/** Money, dates and distances, written the way the ERP writes them. */
const inr0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100
export const rupees = (value) => `₹${inr0.format(Math.round(Number(value) || 0))}`
export const rupeesExact = (value) => `₹${inr2.format(Number(value) || 0)}`
export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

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
export const niceDate = (iso) => {
  const date = parseDay(iso)
  return `${pad(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}
export const shortDate = (iso) => {
  const date = parseDay(iso)
  return `${pad(date.getDate())} ${MONTHS[date.getMonth()]}`
}
export const weekday = (iso) => DAY_NAMES[parseDay(iso).getDay()].slice(0, 3)
export const monthName = (iso) => `${MONTHS[parseDay(iso).getMonth()]} ${parseDay(iso).getFullYear()}`
export const niceTime = (timestamp) => {
  const date = new Date(timestamp)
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
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}
export const initials = (name) => {
  const words = String(name || '').trim().split(/\s+/)
  return ((words[0]?.[0] || '') + (words[1]?.[0] || '')).toUpperCase()
}
/** One id per saved form. The ERP refuses the same id twice, so a retry never makes a duplicate. */
export const newRef = () => globalThis.crypto?.randomUUID?.()
  ?? `ref-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
