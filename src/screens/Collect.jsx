import { useState } from 'react'
import { allocateOldestFirst, customerRows, openBills } from '../data/logic'
import { saveReceipt, useApp } from '../data/store'
import { isoDay, niceDate, plural, round2, rupees, rupeesExact, shortDate } from '../lib/format'
import { back } from '../lib/router'
import { Bar, Empty, say } from '../components/ui'
import Icon from '../components/Icon'

const MODES = [{ id: 'Cash', icon: 'cash' }, { id: 'UPI', icon: 'upi' }, { id: 'Cheque', icon: 'cheque' }, { id: 'Bank transfer', icon: 'bank', short: 'Bank' }]
export default function Collect({ id }) {
  const state = useApp()
  const today = isoDay()
  const [text, setText] = useState('')
  const [mode, setMode] = useState('Cash')
  const [number, setNumber] = useState('')
  const [chequeDate, setChequeDate] = useState(today)
  const customer = customerRows(state, today).find((row) => row.id === id)
  if (!customer) return <><Bar title="Collect payment" backTo="customers" /><Empty title="This shop is not in your list" /></>
  const amount = round2(text.replace(/,/g, ''))
  const bills = openBills(state, today, id)
  const { allocations, advance } = allocateOldestFirst(bills, amount > 0 ? amount : 0)
  const paid = new Map(allocations.map((part) => [part.billId, part]))
  const numberLabel = { UPI: 'UPI reference number', Cheque: 'Cheque number', 'Bank transfer': 'Bank reference number' }[mode]
  const why = !(amount > 0) ? 'Enter the amount received.' : numberLabel && !number.trim() ? `Enter the ${numberLabel.replace(/^[BC]/, (letter) => letter.toLowerCase())}.` : null
  const save = () => {
    saveReceipt({ customerId: id, amount, mode, details: numberLabel ? { number: number.trim(), ...(mode === 'Cheque' ? { date: chequeDate } : {}) } : {}, allocations, advance })
    say(`${rupees(amount)} saved from ${customer.name}`)
    back(`customers/${id}`)
  }
  const quick = [customer.overdue > 0 && customer.overdue !== customer.due && ['Overdue', customer.overdue], customer.due > 0 && ['Full', customer.due]].filter(Boolean)
  return (
    <>
      <Bar title="Collect payment" sub={`${customer.name} · ${rupees(customer.due)} outstanding`} backTo={`customers/${id}`} />
      <main className="body"><div className="pad">
        <div className="fld"><label htmlFor="amount" style={{ fontWeight: 600, color: 'var(--label)' }}>Amount received</label>
          <div className="inp-big"><span aria-hidden="true">₹</span><input id="amount" inputMode="decimal" autoComplete="off" placeholder="0" value={text} onChange={(event) => setText(event.target.value.replace(/[^\d.,]/g, ''))} /></div>
          {quick.length > 0 && <div className="chips">{quick.map(([name, value]) => <button key={name} type="button" className="chip" aria-pressed={amount === value} onClick={() => setText(String(value))}>{name} {rupees(value)}</button>)}</div>}</div>
        <fieldset className="fld"><legend style={{ marginBottom: 6 }}>Paid by</legend><div className="modes">{MODES.map((option) => <button key={option.id} type="button" className="chip" aria-pressed={mode === option.id} aria-label={option.id} onClick={() => setMode(option.id)}><Icon name={option.icon} />{option.short || option.id}</button>)}</div></fieldset>
        {numberLabel && <label className="fld"><span>{numberLabel}</span><input className="inp" inputMode={mode === 'Cheque' ? 'numeric' : 'text'} autoComplete="off" value={number} onChange={(event) => setNumber(event.target.value)} /></label>}
        {mode === 'Cheque' && <label className="fld"><span>Cheque date</span><input className="inp" type="date" value={chequeDate} onChange={(event) => setChequeDate(event.target.value)} /></label>}
        <section aria-label="Bills this pays"><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">Bills this pays</h2><span className="sec-note">Oldest first</span></div>
          <div className="box">{bills.length ? bills.map((bill) => {
            const part = paid.get(bill.id)
            return <div key={bill.id} className="row"><span className="row-text"><span className="row-name">{bill.no}</span><span className="row-meta">{bill.late ? <span className="is-bad">{plural(bill.late, 'day')} late</span> : bill.due ? `Due ${niceDate(bill.due)}` : shortDate(bill.date)} · {rupees(bill.left)} left</span></span>
              <span className="row-end"><span className="row-amt">{part ? rupees(part.amount) : '–'}</span>{part && <span className={`st ${part.clears ? 'st-ok' : 'st-warn'}`}>{part.clears ? 'Cleared' : 'Part paid'}</span>}</span></div>
          }) : <Empty title="No open bills">This payment will be kept as an advance.</Empty>}</div>
          {advance > 0 && <p className="hint" style={{ marginTop: 8, borderRadius: 12 }}>{rupeesExact(advance)} is more than what is due. It stays as an advance.</p>}</section>
      </div></main>
      <footer className="foot">{why && <p className="why">{why}</p>}<button type="button" className="btn btn-main btn-wide" disabled={Boolean(why)} onClick={save}>{amount > 0 ? `Save ${rupees(amount)}` : 'Save payment'}</button></footer>
    </>
  )
}
