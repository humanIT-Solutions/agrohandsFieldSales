/** The app's one state, kept on the phone after every change. Screens read it with useApp(). */
import { useSyncExternalStore } from 'react'
import { loadBootstrap, loadLocationId, pushItem } from '@/lib/erp'
import { createOutbox } from '@/lib/outbox'
import { kvDelete, kvGet, kvSet } from '@/lib/kv'
import { isoDay, newRef } from '@/lib/format'
import { sampleBootstrap } from '@/data/sample'

const KEY = 'state-v1'
const EMPTY = {
  ready: false, mode: null, session: null, signedOut: false, erp: null, loadedAt: null,
  day: null, visits: [], orders: [], receipts: [], locations: {}, routes: {}, outbox: [], sentRefs: {},
}
let state = EMPTY
const listeners = new Set()
let saving = Promise.resolve()

const update = (change) => {
  state = change(state)
  const snapshot = state
  saving = saving.then(() => kvSet(KEY, snapshot)).catch(() => {})
  listeners.forEach((listen) => listen())
}
export const getState = () => state
export const whenSaved = () => saving
export const useApp = () => useSyncExternalStore((listen) => { listeners.add(listen); return () => listeners.delete(listen) }, getState, getState)

export const outbox = createOutbox({ getState, update, push: pushItem })

export const startApp = async () => {
  let saved = null
  try { saved = await kvGet(KEY) } catch { /* private window: the app still runs, it just will not remember */ }
  state = { ...EMPTY, ...saved, ready: true }
  if (state.mode === 'sample') refreshSample()
  listeners.forEach((listen) => listen())
  outbox.flush()
}

/** Sample dates move with the calendar, so the figures always look like this week. */
const refreshSample = () => { state = { ...state, erp: sampleBootstrap(isoDay()) } }

export const openSample = () => update(() => ({ ...EMPTY, ready: true, mode: 'sample', erp: sampleBootstrap(isoDay()), loadedAt: Date.now() }))

export const openLive = async (account) => {
  const session = { ...account, locationId: await loadLocationId(account) }
  const erp = await loadBootstrap(session)
  // Signing in again as the same person keeps whatever is still waiting on this phone.
  const samePerson = state.mode === 'live' && state.session?.userId === session.userId && state.session?.clientId === session.clientId
  update((before) => ({ ...(samePerson ? before : EMPTY), ready: true, mode: 'live', session, signedOut: false, erp, loadedAt: Date.now() }))
  outbox.flush()
}

/** Once the ERP has a route its copy is used. Only days still waiting here stay as set on this phone. */
const unsentRoutes = (before) => Object.fromEntries(before.outbox.filter((item) => item.type === 'route').map((item) => [item.body.weekday, item.body.customer_ids]))

/** Fetch the latest from the ERP. Receipts the ERP now holds stop being counted a second time here. */
export const refresh = async () => {
  if (state.mode !== 'live') return
  await outbox.flush()
  const sentBefore = state.sentRefs
  const erp = await loadBootstrap(state.session)
  update((before) => ({
    ...before, erp, loadedAt: Date.now(), routes: unsentRoutes(before),
    receipts: before.receipts.map((row) => (sentBefore[row.ref] ? { ...row, inErp: true } : row)),
    orders: before.orders.map((row) => (sentBefore[row.ref] ? { ...row, inErp: true } : row)),
  }))
}
export const signOut = async () => {
  state = { ...EMPTY, ready: true }
  await kvDelete(KEY).catch(() => {})
  listeners.forEach((listen) => listen())
}

const queue = (before, type, body, ref = newRef()) => (before.mode === 'live'
  ? [...before.outbox, { ref, type, body, status: 'waiting', at: Date.now() }] : before.outbox)
const save = (change) => { update(change); outbox.flush() }

export const startDay = (fix) => save((before) => {
  const day = { ref: newRef(), date: isoDay(), startedAt: Date.now(), start: fix, endedAt: null, end: null }
  return { ...before, day, outbox: queue(before, 'day', { day_ref: day.ref, event: 'start', at: day.startedAt, ...fix }) }
})
export const endDay = (fix) => save((before) => {
  const day = { ...before.day, endedAt: Date.now(), end: fix }
  return { ...before, day, outbox: queue(before, 'day', { day_ref: day.ref, event: 'end', at: day.endedAt, ...fix }) }
})
export const saveShopLocation = (customerId, fix, reason) => save((before) => ({
  ...before,
  // A first location is used at once. A correction waits for the office, so nobody can move a shop to where they stand.
  locations: reason === 'moved' ? before.locations : { ...before.locations, [customerId]: { ...fix, capturedOn: isoDay() } },
  outbox: queue(before, 'location', { customer_id: customerId, reason, ...fix }),
}))
export const checkIn = (customerId, fix, result) => {
  const visit = {
    ref: newRef(), customerId, date: isoDay(), inAt: Date.now(), in: fix, distance: result.distance, weakGps: result.weakGps,
    outAt: null, out: null, outcome: null, note: '', photos: [],
  }
  save((before) => ({
    ...before,
    visits: [...before.visits, visit],
    outbox: queue(before, 'checkIn', { visit_ref: visit.ref, customer_id: customerId, at: visit.inAt, distance_m: result.distance, low_confidence: result.weakGps, ...fix }),
  }))
  return visit.ref
}
export const addVisitPhoto = (ref, photo) => update((before) => ({
  ...before, visits: before.visits.map((visit) => (visit.ref === ref ? { ...visit, photos: [...visit.photos, photo] } : visit)),
}))
export const checkOut = (ref, { outcome, note, revisitOn, fix }) => save((before) => {
  const visits = before.visits.map((visit) => (visit.ref === ref ? { ...visit, outAt: Date.now(), out: fix, outcome, note, revisitOn } : visit))
  const visit = visits.find((row) => row.ref === ref)
  return { ...before, visits, outbox: queue(before, 'checkOut', { visit_ref: ref, at: visit.outAt, outcome, note, revisit_on: revisitOn || null, photos: visit.photos, ...fix }) }
})
let routeTimer
/** Saved on every tap; only the last version of a day is sent, a moment after the last tap. */
export const saveRoute = (weekday, customerIds) => {
  update((before) => {
    const rest = before.outbox.filter((item) => !(item.type === 'route' && item.body.weekday === weekday))
    return { ...before, routes: { ...before.routes, [weekday]: customerIds }, outbox: queue({ ...before, outbox: rest }, 'route', { weekday, customer_ids: customerIds }) }
  })
  clearTimeout(routeTimer)
  routeTimer = setTimeout(() => outbox.flush(), 1500)
}
const openVisitRef = (before, customerId) => before.visits.find((visit) => !visit.outAt && visit.customerId === customerId)?.ref || null

export const saveOrder = ({ customerId, lines, totals, note }) => {
  const ref = newRef()
  save((before) => {
    const order = { ref, customerId, date: isoDay(), at: Date.now(), lines: lines.map(({ item, qty }) => ({ itemId: item.id, name: item.name, pack: item.pack, qty })), total: totals.total, note, visitRef: openVisitRef(before, customerId) }
    return { ...before, orders: [...before.orders, order], outbox: queue(before, 'order', { customer_id: customerId, visit_ref: order.visitRef, date: order.date, note, items: order.lines.map((line) => ({ item_id: line.itemId, qty: line.qty })), expected_total: totals.total }, ref) }
  })
  return ref
}
export const saveReceipt = ({ customerId, amount, mode, details, allocations, advance }) => {
  const ref = newRef()
  save((before) => {
    const receipt = { ref, customerId, date: isoDay(), at: Date.now(), amount, mode, details, allocations, advance, inErp: false, visitRef: openVisitRef(before, customerId) }
    return { ...before, receipts: [...before.receipts, receipt], outbox: queue(before, 'receipt', { customer_id: customerId, visit_ref: receipt.visitRef, date: receipt.date, amount, mode, details, adjustments: allocations.map((part) => ({ bill_id: part.billId, amount: part.amount })), advance }, ref) }
  })
  return ref
}
