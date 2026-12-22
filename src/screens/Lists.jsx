import { useState } from 'react'
import { useApp } from '../data/store'
import { isoDay, monthName, plural, rupees, shortDate } from '../lib/format'
import { go } from '../lib/router'
import { Bar, Empty, Search, Segments } from '../components/ui'
import Icon from '../components/Icon'

const total = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0)
const useNames = (state) => { const names = new Map(state.erp.customers.map((row) => [row.id, row])); return (id) => names.get(id)?.name || 'Shop removed' }
const sendState = (state, row) => {
  if (state.mode === 'sample') return ['On this phone', '']
  const waiting = state.outbox.find((item) => item.ref === row.ref)
  if (waiting?.status === 'refused') return ['Not accepted', 'st-bad']
  return waiting ? ['Waiting to send', 'st-warn'] : ['In the ERP', 'st-ok']
}
const byNewest = (first, second) => second.date.localeCompare(first.date) || (second.at || 0) - (first.at || 0)

export function Purchases() {
  const state = useApp()
  const nameOf = useNames(state)
  const [view, setView] = useState('orders')
  const [text, setText] = useState('')
  const month = isoDay().slice(0, 7)
  const words = text.trim().toLowerCase()
  const match = (row) => !words || `${nameOf(row.customerId)} ${row.no || ''}`.toLowerCase().includes(words)
  const orders = [...state.orders.filter((row) => !row.inErp), ...state.erp.orders].filter(match).sort(byNewest)
  const bills = [...state.erp.bills].filter(match).sort(byNewest)
  const shown = view === 'orders' ? orders : bills
  const thisMonth = shown.filter((row) => row.date.startsWith(month))
  return (
    <>
      <Bar title="Purchases" sub={`${monthName(isoDay())}: ${plural(thisMonth.length, view === 'orders' ? 'order' : 'bill')} · ${rupees(total(thisMonth, 'total'))}`}>
        <button type="button" className="tap tap-plus" aria-label="New order" onClick={() => go('pick/order')}><Icon name="plus" /></button></Bar>
      <div className="tools"><Search value={text} onChange={setText} label="Shop or number" />
        <Segments label="Show" options={[{ id: 'orders', name: 'Orders taken' }, { id: 'bills', name: 'Bills' }]} value={view} onChange={setView} /></div>
      <main className="body">{shown.length ? shown.map((row) => {
        const left = row.total - (row.paid || 0)
        const [word, tone] = row.ref ? sendState(state, row) : view === 'orders' ? [row.status, row.status === 'Billed' ? 'st-ok' : ''] : left <= 0 ? ['Paid', 'st-ok'] : row.due && row.due < isoDay() ? ['Overdue', 'st-bad'] : ['Not due yet', '']
        return <button key={row.ref || row.id} type="button" className="row" onClick={() => go(`customers/${row.customerId}`)}><span className="row-text"><span className="row-name">{nameOf(row.customerId)}</span><span className="row-meta">{row.no || plural(row.lines.length, 'item')} · {shortDate(row.date)}</span></span><span className="row-end"><span className="row-amt">{rupees(row.total)}</span><span className={`st ${tone}`}>{word}</span></span></button>
      }) : <Empty title={words ? 'Nothing found' : 'No orders yet'}>{words ? 'Search by shop name or number.' : 'Tap + to take an order.'}</Empty>}</main>
    </>
  )
}
export function Receipts() {
  const state = useApp()
  const nameOf = useNames(state)
  const [view, setView] = useState('all')
  const today = isoDay()
  const all = [...state.receipts.filter((row) => !row.inErp), ...state.erp.receipts].sort(byNewest)
  const shown = view === 'today' ? all.filter((row) => row.date === today) : all
  const month = all.filter((row) => row.date.startsWith(today.slice(0, 7)))
  const cash = total(all.filter((row) => row.date === today && row.mode === 'Cash'), 'amount')
  const collected = total(all.filter((row) => row.date === today), 'amount')
  return (
    <>
      <Bar title="Receipts" sub={`${monthName(today)}: ${plural(month.length, 'receipt')} · ${rupees(total(month, 'amount'))}`}>
        <button type="button" className="tap tap-plus" aria-label="Collect payment" onClick={() => go('pick/collect')}><Icon name="plus" /></button></Bar>
      <section className="money" aria-label="Today" style={{ borderBottom: '1px solid var(--line)' }}><div><span>Collected today</span><b>{rupees(collected)}</b></div><div><span>Cash to hand over</span><b>{rupees(cash)}</b></div></section>
      <div className="tools"><Segments label="Show" options={[{ id: 'all', name: 'All' }, { id: 'today', name: 'Today' }]} value={view} onChange={setView} /></div>
      <main className="body">{shown.length ? shown.map((row) => {
        const [word, tone] = row.ref ? sendState(state, row) : ['In the ERP', 'st-ok']
        return <button key={row.ref || row.id} type="button" className="row" onClick={() => go(`customers/${row.customerId}`)}><span className="row-text"><span className="row-name">{nameOf(row.customerId)}</span><span className="row-meta">{row.mode}{row.details?.number ? ` ${row.details.number}` : ''} · {shortDate(row.date)}</span></span><span className="row-end"><span className="row-amt">{rupees(row.amount)}</span><span className={`st ${tone}`}>{word}</span></span></button>
      }) : <Empty title="Nothing collected today">Tap + when a shop pays you.</Empty>}</main>
    </>
  )
}
