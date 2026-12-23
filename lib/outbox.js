/**
 * Work saved on the phone, sent to the ERP in the order it was done.
 * - No connection: stop and try again later; nothing is lost.
 * - The ERP refuses one entry: mark it and carry on with the rest.
 * - Every entry carries its own client_ref, so sending it twice never makes two records.
 */
import { OfflineError, SignedOutError } from '@/lib/erp'

export const createOutbox = ({ getState, update, push }) => {
  let running = false
  const patch = (ref, change) => update((state) => ({
    ...state, outbox: state.outbox.map((item) => (item.ref === ref ? { ...item, ...change } : item)),
  }))

  const flush = async () => {
    if (running || getState().mode !== 'live') return
    running = true
    try {
      const tried = new Set()
      for (;;) {
        const { session, outbox } = getState()
        const item = outbox.find((row) => !tried.has(row.ref) && row.status !== 'refused')
        if (!item) return
        tried.add(item.ref)
        try {
          const answer = await push(session, item)
          update((state) => ({ ...state, outbox: state.outbox.filter((row) => row.ref !== item.ref), sentRefs: { ...state.sentRefs, [item.ref]: answer?.data?.no || true } }))
        } catch (error) {
          if (error instanceof OfflineError) return
          if (error instanceof SignedOutError) { update((state) => ({ ...state, signedOut: true })); return }
          patch(item.ref, { status: 'refused', error: error.message })
        }
      }
    } finally {
      running = false
    }
  }
  const retry = (ref) => { patch(ref, { status: 'waiting', error: null }); return flush() }
  return { flush, retry }
}
