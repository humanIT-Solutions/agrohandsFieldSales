import { useState } from 'react'
import { customerRows, lineAmounts, liveSchemes, orderTotals, schemeStanding } from '../data/logic'
import { saveOrder, useApp } from '../data/store'
import { isoDay, plural, rupees, rupeesExact } from '../lib/format'
import { back } from '../lib/router'
import { Bar, Empty, Search, say } from '../components/ui'
import Icon from '../components/Icon'
import { nextStep } from './Schemes'

function Quantity({ item, qty, onChange }) {
  if (!qty) return <button type="button" className="btn btn-line" style={{ minHeight: 44 }} aria-label={`Add ${item.name}`} onClick={() => onChange(1)}><Icon name="plus" size={18} />Add</button>
  return (
    <span className="qty">
      <button type="button" aria-label={`One less ${item.name}`} onClick={() => onChange(qty - 1)}><Icon name="minus" size={18} /></button>
      <input type="number" inputMode="numeric" min="0" aria-label={`${item.name} quantity`} value={qty} onChange={(event) => onChange(Math.max(0, Math.floor(Number(event.target.value) || 0)))} />
      <button type="button" aria-label={`One more ${item.name}`} onClick={() => onChange(qty + 1)}><Icon name="plus" size={18} /></button>
    </span>
  )
}
export default function Order({ id }) {
  const state = useApp()
  const today = isoDay()
  const [cart, setCart] = useState({})
  const [text, setText] = useState('')
  const [review, setReview] = useState(false)
  const [note, setNote] = useState('')
  const customer = customerRows(state, today).find((row) => row.id === id)
  if (!customer) return <><Bar title="New order" backTo="customers" /><Empty title="This shop is not in your list" /></>
  const words = text.trim().toLowerCase()
  const items = state.erp.items.filter((item) => !words || `${item.name} ${item.group}`.toLowerCase().includes(words))
  const lines = state.erp.items.filter((item) => cart[item.id]).map((item) => ({ item, qty: cart[item.id] }))
  const totals = orderTotals(lines)
  const setQty = (itemId, qty) => setCart((before) => ({ ...before, [itemId]: qty }))
  const schemeFor = (itemId) => liveSchemes(state, today).find((scheme) => scheme.itemId === itemId || scheme.itemIds?.includes(itemId))
  const overLimit = customer.creditLimit > 0 ? customer.due + totals.total - customer.creditLimit : 0
  const save = () => {
    saveOrder({ customerId: id, lines, totals, note: note.trim() })
    say(state.mode === 'sample' ? 'Order saved on this phone' : 'Order saved. Sending to the ERP.')
    back(`customers/${id}`)
  }
  const line = (item) => {
    const scheme = schemeFor(item.id)
    const qty = cart[item.id] || 0
    const short = qty > item.stock
    return (
      <div key={item.id} style={{ borderBottom: '1px solid var(--line)' }}>
        <div className="row" style={{ borderBottom: 0 }}><span className="row-text"><span className="row-name">{item.name}</span><span className="row-meta">{item.pack} · {rupeesExact(lineAmounts(item, 1).total)}</span>
          <span className={`st ${item.stock === 0 || short ? 'st-bad' : item.stock < 80 ? 'st-warn' : 'st-ok'}`}>{item.stock === 0 ? 'Out of stock' : short ? `Only ${item.stock} in stock` : `${item.stock} in stock`}</span></span><Quantity item={item} qty={qty} onChange={(value) => setQty(item.id, value)} /></div>
        {qty > 0 && scheme && (scheme.type !== 'erp' || scheme.progress[id]) && <p className="hint"><Icon name="gift" size={18} />{scheme.name}: {nextStep(scheme, scheme.type === 'erp' ? scheme.progress[id] : schemeStanding(scheme, (scheme.progress[id] || 0) + qty))}{scheme.type === 'erp' ? '' : ' after this order'}</p>}
      </div>
    )
  }
  if (review) {
    return (
      <>
        <Bar title="Check the order" sub={`${customer.name} · ${customer.place}`} onBack={() => setReview(false)} />
        <main className="body">{lines.map(({ item }) => line(item))}
          <div className="pad">
            <dl className="kv"><div><dt>Before GST</dt><dd>{rupeesExact(totals.beforeTax)}</dd></div><div><dt>GST</dt><dd>{rupeesExact(totals.tax)}</dd></div><div className="is-total"><dt>Total</dt><dd>{rupeesExact(totals.total)}</dd></div></dl>
            {overLimit > 0 && <div className="alert"><b>{rupees(overLimit)} over the credit limit</b><p>You can still save the order. Your office decides before billing it.</p></div>}
            <label className="fld"><span>Note for the office (optional)</span><textarea className="inp" rows={2} value={note} onChange={(event) => setNote(event.target.value)} /></label>
          </div>
        </main>
        <footer className="foot"><button type="button" className="btn btn-main btn-wide" disabled={!lines.length} onClick={save}>Save order</button></footer>
      </>
    )
  }
  return (
    <>
      <Bar title="New order" sub={`${customer.name} · ${customer.place}`} backTo={`customers/${id}`} />
      <div className="tools"><Search value={text} onChange={setText} label="Item name or group" /></div>
      <main className="body">{items.length ? items.map(line) : <Empty title="No item found">Try a shorter word.</Empty>}</main>
      <footer className="foot"><div className="goal-top"><span>{lines.length ? plural(lines.length, 'item') : 'Nothing added yet'}</span><strong className="num" style={{ fontSize: 18 }}>{rupeesExact(totals.total)}</strong></div>
        <button type="button" className="btn btn-main btn-wide" disabled={!lines.length} onClick={() => setReview(true)}>Check the order</button></footer>
    </>
  )
}
