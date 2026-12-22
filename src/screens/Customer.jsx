import { customerRows, liveSchemes, openBills, schemeStanding } from '../data/logic'
import { useApp } from '../data/store'
import { isoDay, niceDate, plural, rupees, shortDate } from '../lib/format'
import { go } from '../lib/router'
import { Bar, Empty, Meter } from '../components/ui'
import Icon from '../components/Icon'
import { earnedText, nextStep } from './Schemes'

export default function Customer({ id }) {
  const state = useApp()
  const today = isoDay()
  const row = customerRows(state, today).find((item) => item.id === id)
  if (!row) return <><Bar title="Customer" backTo="customers" /><Empty title="This shop is not in your list" /></>
  const bills = openBills(state, today, id)
  const visits = [...state.visits.filter((visit) => visit.outAt && visit.customerId === id).map((visit) => ({ id: visit.ref, date: visit.date, outcome: visit.outcome })), ...state.erp.visits.filter((visit) => visit.customerId === id)]
    .sort((first, second) => second.date.localeCompare(first.date))
  const schemes = liveSchemes(state, today).filter((scheme) => scheme.progress[id] !== undefined).map((scheme) => ({ scheme, standing: schemeStanding(scheme, scheme.progress[id]) }))
  const here = state.visits.find((visit) => !visit.outAt && visit.customerId === id)
  const creditLeft = row.creditLimit - row.due
  return (
    <>
      <Bar title={row.name} sub={[row.contact, row.place].filter(Boolean).join(' · ')} backTo="customers">
        {row.mobile && <a className="tap" href={`tel:${row.mobile.replace(/\s/g, '')}`} aria-label={`Call ${row.contact || row.name}`}><Icon name="phone" /></a>}
      </Bar>
      <main className="body"><div className="pad">
        <section className="box" aria-label="Dues">
          <div className="money"><div><span>Outstanding</span><b>{rupees(row.due)}</b><span>{plural(row.billCount, 'open bill')}</span></div>
            <div><span>Overdue</span><b className={row.overdue ? 'is-bad' : ''}>{rupees(row.overdue)}</b><span>{row.overdue ? `up to ${plural(row.late, 'day')} late` : 'nothing late'}</span></div></div>
          {row.creditLimit > 0 && <div className="goal-note" style={{ padding: '10px 16px', borderTop: '1px solid var(--line)' }}><span>Credit limit {rupees(row.creditLimit)}</span><b className={creditLeft < 0 ? 'is-bad' : ''}>{creditLeft < 0 ? `${rupees(-creditLeft)} over` : `${rupees(creditLeft)} left`}</b></div>}
        </section>
        <section className="box" aria-label="Shop location">
          {row.location ? (
            <a className="row" style={{ color: 'inherit', textDecoration: 'none' }} href={`https://www.google.com/maps/dir/?api=1&destination=${row.location.lat},${row.location.lng}`} target="_blank" rel="noreferrer">
              <span className="ava"><Icon name="pin" /></span><span className="row-text"><span className="row-name">Get directions</span><span className="row-meta">Shop location saved{row.location.capturedOn ? ` ${niceDate(row.location.capturedOn)}` : ''}</span></span><Icon name="next" size={20} /></a>
          ) : (
            <div className="row"><span className="ava"><Icon name="pin" /></span><span className="row-text"><span className="row-name">No shop location yet</span><span className="row-meta">It is saved when you check in here</span></span></div>
          )}
        </section>
        <section aria-label="Open bills"><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">Open bills</h2></div>
          <div className="box">{bills.length ? bills.map((bill) => (
            <div key={bill.id} className="row"><span className="row-text"><span className="row-name">{bill.no}</span><span className="row-meta">{shortDate(bill.date)}{bill.due ? ` · due ${niceDate(bill.due)}` : ''}</span></span>
              <span className="row-end"><span className="row-amt">{rupees(bill.left)}</span>{bill.late ? <span className="st st-bad">{plural(bill.late, 'day')} late</span> : <span className="st">Not due yet</span>}</span></div>
          )) : <Empty title="Everything is paid" />}</div>
        </section>
        {schemes.length > 0 && (
          <section aria-label="Schemes"><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">Schemes</h2></div>
            <div className="box">{schemes.map(({ scheme, standing }) => (
              <button key={scheme.id} type="button" className="row" onClick={() => go(`schemes/${scheme.id}`)}><span className="row-text"><span className="row-name">{scheme.name}</span>
                <span style={{ display: 'block', margin: '6px 0' }}><Meter pct={standing.pct} label={scheme.name} /></span><span className="row-meta" style={{ whiteSpace: 'normal' }}>{earnedText(scheme, standing)}. {nextStep(scheme, standing)}.</span></span></button>
            ))}</div>
          </section>
        )}
        <section aria-label="Visits"><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">Visits</h2></div>
          <div className="box">{visits.length ? visits.slice(0, 5).map((visit) => (
            <div key={visit.id} className="row" style={{ minHeight: 52 }}><span className="row-text"><span className="row-name">{visit.outcome}</span></span><span className="row-meta">{niceDate(visit.date)}</span></div>
          )) : <Empty title="No visits yet" />}</div>
        </section>
      </div></main>
      <footer className="foot">
        <div className="btn-row"><button type="button" className="btn btn-line" onClick={() => go(`customers/${id}/order`)}><Icon name="cart" size={20} />Take order</button>
          <button type="button" className="btn btn-line" disabled={!row.due} onClick={() => go(`customers/${id}/collect`)}><Icon name="cash" size={20} />Collect</button></div>
        <button type="button" className="btn btn-main btn-wide" onClick={() => go(`customers/${id}/visit`)}><Icon name="pin" size={20} />{here ? 'Continue visit' : 'Check in here'}</button>
      </footer>
    </>
  )
}
