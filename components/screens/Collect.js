import { useState } from 'react'
import { allocateOldestFirst, customerRows, openBills } from '@/data/logic'
import { saveReceipt, useApp } from '@/lib/store'
import { isoDay, niceDate, round2, rupees, rupeesExact, shortDate } from '@/lib/format'
import { back } from '@/lib/nav'
import { Bar, Empty, say } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from '@/contexts/I18nContext'

const MODES = [{ id: 'Cash', icon: 'cash' }, { id: 'UPI', icon: 'upi' }, { id: 'Cheque', icon: 'cheque' }, { id: 'Bank transfer', icon: 'bank', short: 'Bank' }]
export default function Collect({ id }) {
  const state = useApp()
  const { t } = useTranslation()
  const today = isoDay()
  const [text, setText] = useState('')
  const [mode, setMode] = useState('Cash')
  const [number, setNumber] = useState('')
  const [chequeDate, setChequeDate] = useState(today)
  const customer = customerRows(state, today).find((row) => row.id === id)
  if (!customer) return <><Bar title={t('Collect payment')} backTo="customers" /><Empty title={t('This shop is not in your list')} /></>
  const amount = round2(text.replace(/,/g, ''))
  const bills = openBills(state, today, id)
  const { allocations, advance } = allocateOldestFirst(bills, amount > 0 ? amount : 0)
  const paid = new Map(allocations.map((part) => [part.billId, part]))
  const numberKey = { UPI: 'UPI reference number', Cheque: 'Cheque number', 'Bank transfer': 'Bank reference number' }[mode]
  const numberLabel = numberKey ? t(numberKey) : null
  const why = !(amount > 0) ? t('Enter the amount received.') : numberLabel && !number.trim() ? t('Fill in {{field}} first.', { field: numberLabel }) : null
  const save = () => {
    saveReceipt({ customerId: id, amount, mode, details: numberLabel ? { number: number.trim(), ...(mode === 'Cheque' ? { date: chequeDate } : {}) } : {}, allocations, advance })
    say(t('{{amt}} saved from {{name}}', { amt: rupees(amount), name: customer.name }))
    back(`customers/${id}`)
  }
  const quick = [customer.overdue > 0 && customer.overdue !== customer.due && [t('Overdue'), customer.overdue], customer.due > 0 && [t('Full'), customer.due]].filter(Boolean)
  return (
    <>
      <Bar title={t('Collect payment')} sub={`${customer.name} · ${t('{{amt}} outstanding', { amt: rupees(customer.due) })}`} backTo={`customers/${id}`} />
      <main className="body"><div className="pad">
        <div className="fld"><label htmlFor="amount" style={{ fontWeight: 600, color: 'var(--label)' }}>{t('Amount received')}</label>
          <div className="inp-big"><span aria-hidden="true">₹</span><input id="amount" inputMode="decimal" autoComplete="off" placeholder="0" value={text} onChange={(event) => setText(event.target.value.replace(/[^\d.,]/g, ''))} /></div>
          {quick.length > 0 && <div className="chips">{quick.map(([name, value]) => <button key={name} type="button" className="chip" aria-pressed={amount === value} onClick={() => setText(String(value))}>{name} {rupees(value)}</button>)}</div>}</div>
        <fieldset className="fld"><legend style={{ marginBottom: 6 }}>{t('Paid by')}</legend><div className="modes">{MODES.map((option) => <button key={option.id} type="button" className="chip" aria-pressed={mode === option.id} aria-label={t(option.id)} onClick={() => setMode(option.id)}><Icon name={option.icon} />{t(option.short || option.id)}</button>)}</div></fieldset>
        {numberLabel && <label className="fld"><span>{numberLabel}</span><input className="inp" inputMode={mode === 'Cheque' ? 'numeric' : 'text'} autoComplete="off" value={number} onChange={(event) => setNumber(event.target.value)} /></label>}
        {mode === 'Cheque' && <label className="fld"><span>{t('Cheque date')}</span><input className="inp" type="date" value={chequeDate} onChange={(event) => setChequeDate(event.target.value)} /></label>}
        <section aria-label={t('Bills this pays')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('Bills this pays')}</h2><span className="sec-note">{t('Oldest first')}</span></div>
          <div className="box">{bills.length ? bills.map((bill) => {
            const part = paid.get(bill.id)
            return <div key={bill.id} className="row"><span className="row-text"><span className="row-name">{bill.no}</span><span className="row-meta">{bill.late ? <span className="is-bad">{t('{{n}} days late', { n: bill.late })}</span> : bill.due ? t('Due {{d}}', { d: niceDate(bill.due) }) : shortDate(bill.date)} · {t('{{amt}} left', { amt: rupees(bill.left) })}</span></span>
              <span className="row-end"><span className="row-amt">{part ? rupees(part.amount) : '–'}</span>{part && <span className={`st ${part.clears ? 'st-ok' : 'st-warn'}`}>{part.clears ? t('Cleared') : t('Part paid')}</span>}</span></div>
          }) : <Empty title={t('No open bills')}>{t('This payment will be kept as an advance.')}</Empty>}</div>
          {advance > 0 && <p className="hint" style={{ marginTop: 8, borderRadius: 12 }}>{t('{{amt}} is more than what is due. It stays as an advance.', { amt: rupeesExact(advance) })}</p>}</section>
      </div></main>
      <footer className="foot">{why && <p className="why">{why}</p>}<button type="button" className="btn btn-main btn-wide" disabled={Boolean(why)} onClick={save}>{amount > 0 ? t('Save {{amt}}', { amt: rupees(amount) }) : t('Save payment')}</button></footer>
    </>
  )
}
