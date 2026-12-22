/** Hash routes: '#/customers/C01/order' -> ['customers', 'C01', 'order']. The phone's Back button works on them. */
import { useSyncExternalStore } from 'react'

const read = () => window.location.hash
export const useRoute = () => {
  const hash = useSyncExternalStore((listen) => { window.addEventListener('hashchange', listen); return () => window.removeEventListener('hashchange', listen) }, read)
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
}
export const go = (path) => { window.location.hash = `#/${path}` }
export const swap = (path) => { window.location.replace(`#/${path}`) }
export const TABS = ['home', 'customers', 'schemes', 'purchases', 'receipts']
/** Back goes up one screen; from a screen opened directly it goes to its own list. */
export const back = (fallback = 'home') => { if (window.history.length > 1) window.history.back(); else swap(fallback) }
