import { describe, expect, it } from 'vitest'
import { allocateOldestFirst, customerRows, dashboard, daySummary, openBills, orderTotals, schemeStanding } from '../src/data/logic'
import { sampleBootstrap } from '../src/data/sample'
import { addDays, distanceText, isoDay, rupees } from '../src/lib/format'
import { checkPosition, distanceM } from '../src/lib/geo'

const TODAY = '2026-12-22'
const state = (change = {}) => ({ erp: sampleBootstrap(TODAY), day: null, visits: [], orders: [], receipts: [], locations: {}, routes: {}, ...change })

describe('check in', () => {
  const shop = { lat: 12.3042, lng: 76.2906 }
  const metresNorth = (metres) => ({ lat: shop.lat + metres / 111195, lng: shop.lng })
  it('measures distance', () => expect(distanceM(metresNorth(500), shop)).toBeCloseTo(500, 0))
  it('allows 100 m plus the phone\'s own error', () => {
    expect(checkPosition({ ...metresNorth(95), accuracy: 0 }, shop).ok).toBe(true)
    expect(checkPosition({ ...metresNorth(130), accuracy: 0 }, shop).ok).toBe(false)
    expect(checkPosition({ ...metresNorth(130), accuracy: 40 }, shop)).toMatchObject({ ok: true, allowed: 140, weakGps: false })
  })
  it('marks a pass on weak GPS', () => expect(checkPosition({ ...metresNorth(250), accuracy: 260 }, shop)).toMatchObject({ ok: true, weakGps: true }))
})

describe('dues', () => {
  it('adds the rows up to the same total as the dashboard', () => {
    const rows = customerRows(state(), TODAY)
    const board = dashboard(state(), TODAY)
    expect(rows.reduce((sum, row) => sum + row.due, 0)).toBe(board.due)
    expect(rows.reduce((sum, row) => sum + row.overdue, 0)).toBe(board.overdue)
    expect(board.withoutLocation).toBe(3)
  })
  it('a bill is late only after its due date', () => {
    const erp = sampleBootstrap(TODAY)
    erp.bills = [{ id: 'A', no: 'A', customerId: 'C01', date: addDays(TODAY, -30), due: TODAY, total: 100, paid: 0 }]
    expect(openBills({ ...state(), erp }, TODAY)[0].late).toBe(0)
    expect(openBills({ ...state(), erp }, addDays(TODAY, 1))[0].late).toBe(1)
  })
  it('takes off a payment on the phone once, and stops when the ERP has it', () => {
    const receipt = { customerId: 'C02', date: TODAY, amount: 36750, mode: 'Cash', allocations: [{ billId: 'INV-0388', amount: 36750 }], inErp: false }
    const before = dashboard(state(), TODAY).due
    expect(dashboard(state({ receipts: [receipt] }), TODAY).due).toBe(before - 36750)
    expect(dashboard(state({ receipts: [{ ...receipt, inErp: true }] }), TODAY).due).toBe(before)
  })
})

describe('payments', () => {
  const bills = [{ id: 'A', no: 'A', left: 1000 }, { id: 'B', no: 'B', left: 500.5 }]
  it('pays the oldest bill first', () => {
    expect(allocateOldestFirst(bills, 1200)).toEqual({ advance: 0, allocations: [{ billId: 'A', no: 'A', amount: 1000, clears: true }, { billId: 'B', no: 'B', amount: 200, clears: false }] })
  })
  it('keeps the rest as an advance and never loses a paisa', () => {
    const { allocations, advance } = allocateOldestFirst(bills, 1600.75)
    expect(advance).toBe(100.25)
    expect(allocations.reduce((sum, part) => sum + part.amount, advance)).toBe(1600.75)
  })
  it('a cheque does not count towards the target yet', () => {
    const receipt = { customerId: 'C02', date: TODAY, amount: 5000, allocations: [], inErp: false }
    const base = dashboard(state(), TODAY).collection.done
    expect(dashboard(state({ receipts: [{ ...receipt, mode: 'UPI' }] }), TODAY).collection.done).toBe(base + 5000)
    expect(dashboard(state({ receipts: [{ ...receipt, mode: 'Cheque' }] }), TODAY).collection.done).toBe(base)
  })
})

describe('orders and schemes', () => {
  it('adds GST line by line', () => {
    expect(orderTotals([{ item: { price: 1285.71, gst: 5 }, qty: 20 }, { item: { price: 265, gst: 18 }, qty: 10 }])).toEqual({ beforeTax: 28364.2, tax: 1762.71, total: 30126.91 })
  })
  const slabs = { type: 'value_slab', slabs: [{ min: 100, benefit: 2 }, { min: 200, benefit: 3 }] }
  it('finds the slab reached and the next one', () => {
    expect(schemeStanding(slabs, 99)).toMatchObject({ earned: 0, more: 1, nextBenefit: 2, near: true })
    expect(schemeStanding(slabs, 100)).toMatchObject({ earned: 2, more: 100, nextBenefit: 3, near: false })
    expect(schemeStanding(slabs, 250)).toMatchObject({ earned: 7.5, done: true, pct: 100 })
  })
  it('counts free goods in full sets', () => {
    expect(schemeStanding({ type: 'free_goods', buy: 10, free: 1 }, 28)).toMatchObject({ earned: 2, more: 2, near: true })
  })
})

describe('the day', () => {
  it('ignores yesterday', () => {
    const visits = [{ ref: '1', customerId: 'C02', date: TODAY, in: { lat: 1, lng: 1 }, outAt: 1 }, { ref: '2', customerId: 'C03', date: addDays(TODAY, -1), in: { lat: 1, lng: 1 }, outAt: 1 }]
    const summary = daySummary(state({ visits, day: { date: addDays(TODAY, -1) } }), TODAY)
    expect(summary.day).toBe(null)
    expect(summary.visits).toHaveLength(1)
    expect(summary.plan.filter((stop) => stop.visited)).toHaveLength(1)
  })
  it('uses the route set for that weekday, and the one on this phone first', () => {
    expect(daySummary(state(), TODAY).plan).toHaveLength(6)
    expect(daySummary(state(), addDays(TODAY, 2)).plan).toHaveLength(0)
    expect(daySummary(state({ routes: { 2: ['C11', 'C02'] } }), TODAY).plan.map((stop) => stop.customer.id)).toEqual(['C11', 'C02'])
    expect(daySummary(state({ routes: { 2: [] } }), TODAY).plan).toHaveLength(0)
  })
  it('a bill without a due date is never late', () => {
    const base = state()
    base.erp.bills = [{ id: 'B', no: 'B', customerId: 'C02', date: '2026-01-01', due: null, total: 10, paid: 0 }]
    expect(openBills(base, TODAY)[0].late).toBe(0)
  })
})

describe('writing', () => {
  it('groups rupees the Indian way', () => expect(rupees(1234567)).toBe('₹12,34,567'))
  it('keeps the local day', () => expect(isoDay(new Date(2026, 11, 22, 0, 5))).toBe('2026-12-22'))
  it('writes distances', () => { expect(distanceText(84)).toBe('80 m'); expect(distanceText(1840)).toBe('1.8 km') })
})
