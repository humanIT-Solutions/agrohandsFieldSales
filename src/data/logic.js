/** Every figure on the screens is worked out here, from what the ERP sent plus what is still on the phone. */
import { daysBetween, parseDay, round2 } from '../lib/format'

const sum = (rows, pick) => round2(rows.reduce((total, row) => total + pick(row), 0))

/** Money taken on this phone that the ERP's bills do not show yet. */
const paidOnPhone = (state) => {
  const paid = new Map()
  for (const receipt of state.receipts) {
    if (receipt.inErp) continue
    for (const part of receipt.allocations) paid.set(part.billId, round2((paid.get(part.billId) || 0) + part.amount))
  }
  return paid
}

/** Open bills, oldest first, each with what is left and how late it is. */
export const openBills = (state, today, customerId) => {
  const paid = paidOnPhone(state)
  return state.erp.bills
    .filter((bill) => !customerId || bill.customerId === customerId)
    .map((bill) => ({ ...bill, left: round2(bill.total - bill.paid - (paid.get(bill.id) || 0)), late: bill.due ? Math.max(0, daysBetween(bill.due, today)) : 0 }))
    .filter((bill) => bill.left > 0.005)
    .sort((first, second) => first.date.localeCompare(second.date))
}

export const lastVisits = (state) => {
  const last = new Map()
  const keep = (customerId, date, outcome) => {
    if (!last.has(customerId) || last.get(customerId).date < date) last.set(customerId, { date, outcome })
  }
  for (const visit of state.erp.visits) keep(visit.customerId, visit.date, visit.outcome)
  for (const visit of state.visits) if (visit.outAt) keep(visit.customerId, visit.date, visit.outcome)
  return last
}

export const shopLocation = (state, customer) => state.locations[customer.id] || customer.location || null

/** One row per customer: dues, lateness, last visit, location. */
export const customerRows = (state, today) => {
  const byCustomer = new Map()
  for (const bill of openBills(state, today)) byCustomer.set(bill.customerId, [...(byCustomer.get(bill.customerId) || []), bill])
  const last = lastVisits(state)
  return state.erp.customers.map((customer) => {
    const bills = byCustomer.get(customer.id) || []
    const visit = last.get(customer.id)
    return {
      ...customer,
      location: shopLocation(state, customer),
      due: sum(bills, (bill) => bill.left),
      overdue: sum(bills.filter((bill) => bill.late > 0), (bill) => bill.left),
      late: bills.reduce((most, bill) => Math.max(most, bill.late), 0),
      billCount: bills.length,
      lastVisit: visit || null,
      daysSinceVisit: visit ? daysBetween(visit.date, today) : null,
    }
  })
}

export const REVISIT_AFTER_DAYS = 30
export const needsVisit = (row) => row.daysSinceVisit == null || row.daysSinceVisit >= REVISIT_AFTER_DAYS

/** A cheque counts towards the target only after it clears, the same as the ERP's targets. */
const countsNow = (receipt) => receipt.mode !== 'Cheque'

export const dashboard = (state, today) => {
  const rows = customerRows(state, today)
  const { target } = state.erp
  const collected = sum(state.receipts.filter((receipt) => !receipt.inErp && receipt.date.slice(0, 7) === today.slice(0, 7) && countsNow(receipt)), (receipt) => receipt.amount)
  const [year, month] = today.split('-').map(Number)
  const daysLeft = new Date(year, month, 0).getDate() - Number(today.slice(8, 10)) + 1
  const line = (goal, done) => ({
    goal, done, left: Math.max(0, round2(goal - done)), pct: goal > 0 ? Math.round((done / goal) * 100) : 0,
    perDay: Math.max(0, Math.ceil((goal - done) / daysLeft)),
  })
  return {
    customers: rows.length,
    withoutLocation: rows.filter((row) => !row.location).length,
    due: sum(rows, (row) => row.due),
    dueCustomers: rows.filter((row) => row.due > 0).length,
    overdue: sum(rows, (row) => row.overdue),
    overdueCustomers: rows.filter((row) => row.overdue > 0).length,
    sales: target ? line(target.sales, target.salesDone) : null,
    collection: target ? line(target.collection, round2(target.collectionDone + collected)) : null,
    daysLeft,
  }
}

/** Where a customer stands on a scheme: what they have earned and what the next step needs. */
export const schemeStanding = (scheme, bought = 0) => {
  if (scheme.type === 'erp') return bought // worked out by the ERP, ready to show
  if (scheme.type === 'free_goods') {
    const earned = Math.floor(bought / scheme.buy) * scheme.free
    const into = bought % scheme.buy
    const more = scheme.buy - into
    return { bought, earned, pct: Math.round((into / scheme.buy) * 100), more, nextBenefit: scheme.free, near: into / scheme.buy >= 0.8, done: false }
  }
  const reached = scheme.slabs.filter((slab) => bought >= slab.min).at(-1) || null
  const next = scheme.slabs.find((slab) => bought < slab.min) || null
  return {
    bought,
    reached,
    earned: reached ? round2(scheme.type === 'value_slab' ? (bought * reached.benefit) / 100 : bought * reached.benefit) : 0,
    pct: next ? Math.round((bought / next.min) * 100) : 100,
    more: next ? round2(next.min - bought) : 0,
    nextBenefit: next?.benefit ?? null,
    near: Boolean(next) && bought / next.min >= 0.8,
    done: !next,
  }
}

export const schemeCustomers = (state, scheme) => Object.entries(scheme.progress)
  .map(([customerId, bought]) => ({ customer: state.erp.customers.find((row) => row.id === customerId), ...schemeStanding(scheme, bought) }))
  .filter((row) => row.customer)
  .sort((first, second) => Number(second.near) - Number(first.near) || second.pct - first.pct)

export const liveSchemes = (state, today) => state.erp.schemes.filter((scheme) => scheme.start <= today && scheme.end >= today)

export const lineAmounts = (item, qty) => {
  const beforeTax = round2(item.price * qty)
  const tax = round2((beforeTax * item.gst) / 100)
  return { beforeTax, tax, total: round2(beforeTax + tax) }
}
export const orderTotals = (lines) => {
  const amounts = lines.map(({ item, qty }) => lineAmounts(item, qty))
  const beforeTax = sum(amounts, (row) => row.beforeTax)
  const tax = sum(amounts, (row) => row.tax)
  return { beforeTax, tax, total: round2(beforeTax + tax) }
}

/** The payment settles the oldest bill first. Whatever is left over stays as an advance. */
export const allocateOldestFirst = (bills, amount) => {
  let rest = round2(amount)
  const allocations = []
  for (const bill of bills) {
    if (rest <= 0) break
    const part = Math.min(rest, bill.left)
    allocations.push({ billId: bill.id, no: bill.no, amount: round2(part), clears: part >= bill.left })
    rest = round2(rest - part)
  }
  return { allocations, advance: Math.max(0, rest) }
}

/** The shops for a weekday (0 = Sunday). A change on this phone shows at once, before the ERP has it. */
export const routeFor = (state, weekday) => state.routes[weekday] ?? state.erp.routes?.[weekday] ?? []

/** Everything done on one day, in order: start, visits, end. */
export const daySummary = (state, today) => {
  const day = state.day?.date === today ? state.day : null
  const visits = state.visits.filter((visit) => visit.date === today)
  const orders = state.orders.filter((order) => order.date === today)
  const receipts = state.receipts.filter((receipt) => receipt.date === today)
  const path = [day?.start, ...visits.map((visit) => visit.in), day?.end].filter((point) => point?.lat != null)
  const seen = new Set(visits.map((visit) => visit.customerId))
  const plan = routeFor(state, parseDay(today).getDay()).map((customerId) => state.erp.customers.find((row) => row.id === customerId)).filter(Boolean)
  return {
    day, visits, orders, receipts, path,
    open: state.visits.find((visit) => !visit.outAt) || null,
    ordersTotal: sum(orders, (order) => order.total),
    collected: sum(receipts, (receipt) => receipt.amount),
    cash: sum(receipts.filter((receipt) => receipt.mode === 'Cash'), (receipt) => receipt.amount),
    plan: plan.map((customer) => ({ customer, visited: seen.has(customer.id) })),
  }
}
