import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/** A stand-in ERP: answers the way humanitbackend does (HTTP 200 with { status, message, data }). */
const erp = { online: true, seen: [], records: new Map(), refuse: null, signedOut: false }
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
globalThis.fetch = vi.fn(async (url, { headers, body }) => {
  if (!erp.online) throw new TypeError('Failed to fetch')
  const path = new URL(url).pathname
  const sent = body ? JSON.parse(body) : null
  erp.seen.push({ path, headers, sent })
  if (path === '/web/login/password-login') return sent.password === 'right' ? reply({ status: 200, user_info: [{ token: 'T', client_id: 'shop1', user_id: 'U1', user_name: 'Ravi', emp_id: 'E1', company_name: 'Test distributor' }] }) : reply({ status: 400, message: 'Invalid username or password' })
  if (path === '/web/login/business-locations') return reply({ status: 200, data: [{ locationid: 7 }] })
  if (path === '/field-sales/v1/bootstrap') return reply({ status: 200, data: sampleBootstrap('2026-12-22') })
  if (erp.signedOut) return reply({ status: 401, message: 'Unauthorised' })
  if (erp.refuse === path) return reply({ status: 400, message: 'Books are locked for this date' })
  if (!erp.records.has(sent.client_ref)) erp.records.set(sent.client_ref, { path, sent })
  return reply({ status: 200, data: { no: `N${erp.records.size}` } })
})
const { signIn } = await import('../src/api/client')
const { sampleBootstrap } = await import('../src/data/sample')
const store = await import('../src/data/store')
const fix = { lat: 12.3, lng: 76.2, accuracy: 10, at: 1 }
const settle = () => new Promise((resolve) => setTimeout(resolve, 30))
const receipt = { customerId: 'C02', amount: 500, mode: 'Cash', details: {}, allocations: [{ billId: 'INV-0388', amount: 500 }], advance: 0 }

beforeEach(async () => {
  Object.assign(erp, { online: true, seen: [], records: new Map(), refuse: null, signedOut: false })
  await store.signOut()
  await store.openLive((await signIn('ravi', 'right'))[0])
  await settle()
  erp.seen = []
})

describe('sign in', () => {
  it('shows the ERP\'s own message for a wrong password', () => expect(signIn('ravi', 'wrong')).rejects.toThrow('Invalid username or password'))
  it('sends the headers the ERP checks', async () => {
    store.startDay(fix)
    await settle()
    expect(erp.seen[0].headers).toMatchObject({ Authorization: 'T', 'client-id': 'shop1', 'user-id': 'U1', 'location-id': '7' })
  })
})
describe('sending work', () => {
  it('keeps everything while offline, then sends it in order', async () => {
    erp.online = false
    store.startDay(fix)
    const visit = store.checkIn('C02', fix, { distance: 20, weakGps: false })
    store.saveReceipt(receipt)
    store.checkOut(visit, { outcome: 'Payment collected', note: '', revisitOn: null, fix })
    await settle()
    expect(store.getState().outbox).toHaveLength(4)
    erp.online = true
    await store.outbox.flush()
    expect(store.getState().outbox).toHaveLength(0)
    expect([...erp.records.values()].map((row) => row.path.split('/v1/')[1])).toEqual(['days', 'visits/check-in', 'receipts', 'visits/check-out'])
    expect([...erp.records.values()][2].sent.visit_ref).toBe(visit)
  })
  it('one refused entry does not block the others, and can be sent again without a duplicate', async () => {
    erp.refuse = '/field-sales/v1/receipts'
    store.saveReceipt(receipt)
    store.startDay(fix)
    await settle()
    const [stuck] = store.getState().outbox
    expect(store.getState().outbox).toHaveLength(1)
    expect(stuck).toMatchObject({ status: 'refused', error: 'Books are locked for this date' })
    erp.refuse = null
    await store.outbox.retry(stuck.ref)
    expect(store.getState().outbox).toHaveLength(0)
    expect(erp.records.size).toBe(2)
  })
  it('keeps the work when the sign-in ends, and sends it after signing in again', async () => {
    erp.signedOut = true
    store.saveReceipt(receipt)
    await settle()
    expect(store.getState()).toMatchObject({ signedOut: true })
    expect(store.getState().outbox).toHaveLength(1)
    erp.signedOut = false
    await store.openLive((await signIn('ravi', 'right'))[0])
    await settle()
    expect(store.getState().outbox).toHaveLength(0)
  })
  it('stops counting a payment here once the ERP holds it', async () => {
    store.saveReceipt(receipt)
    await settle()
    expect(store.getState().receipts[0].inErp).toBe(false)
    await store.refresh()
    expect(store.getState().receipts[0].inErp).toBe(true)
  })
  it('a moved shop is not moved until the office agrees', async () => {
    store.saveShopLocation('C02', fix, 'moved')
    store.saveShopLocation('C11', fix, 'first')
    expect(Object.keys(store.getState().locations)).toEqual(['C11'])
  })
  it('sends only the last version of a day\'s route, and keeps it on screen until the ERP has it', async () => {
    erp.online = false
    store.saveRoute(4, ['C02'])
    store.saveRoute(4, ['C02', 'C09'])
    store.saveRoute(5, ['C01'])
    expect(store.getState().outbox.map((item) => item.body)).toEqual([{ weekday: 4, customer_ids: ['C02', 'C09'] }, { weekday: 5, customer_ids: ['C01'] }])
    expect(store.getState().routes[4]).toEqual(['C02', 'C09'])
    erp.online = true
    await store.refresh()
    expect([...erp.records.values()].map((row) => row.path)).toEqual(['/field-sales/v1/route', '/field-sales/v1/route'])
    expect(store.getState().routes).toEqual({})
  })
  it('sample data never calls the ERP', async () => {
    store.openSample()
    store.startDay(fix)
    store.saveReceipt(receipt)
    await settle()
    expect(erp.seen).toHaveLength(0)
    expect(store.getState().outbox).toHaveLength(0)
  })
})
