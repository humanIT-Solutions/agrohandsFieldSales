import { customerRows, liveSchemes, openBills, schemeStanding } from '@/data/logic'
import { useApp } from '@/lib/store'
import { isoDay, niceDate, plural, rupees, shortDate } from '@/lib/format'
import { go } from '@/lib/nav'
import { Bar, Empty, Meter } from '@/components/ui'
import Icon from '@/components/Icon'
import { earnedText, nextStep } from '@/lib/schemes-text'
import { useTranslation } from '@/contexts/I18nContext'

export default function Customer({ id }) {
  const state = useApp()
  const { t } = useTranslation()
  const today = isoDay()
  const row = customerRows(state, today).find((item) => item.id === id)
  if (!row) return <><Bar title={t('Customer')} backTo="customers" /><Empty title={t('This shop is not in your list')} /></>
  const bills = openBills(state, today, id)
  const visits = [...state.visits.filter((visit) => visit.outAt && visit.customerId === id).map((visit) => ({ id: visit.ref, date: visit.date, outcome: visit.outcome })), ...state.erp.visits.filter((visit) => visit.customerId === id)]
    .sort((first, second) => second.date.localeCompare(first.date))
  const schemes = liveSchemes(state, today).filter((scheme) => scheme.progress[id] !== undefined).map((scheme) => ({ scheme, standing: schemeStanding(scheme, scheme.progress[id]) }))
  const here = state.visits.find((visit) => !visit.outAt && visit.customerId === id)
  const creditLeft = row.creditLimit - row.due
  return (
    <>
      <Bar title={row.name} sub={[row.contact, row.place].filter(Boolean).join(' · ')} backTo="customers">
        {row.mobile && <a className="tap" href={`tel:${row.mobile.replace(/\s/g, '')}`} aria-label={t('Call {{name}}', { name: row.contact || row.name })}><Icon name="phone" /></a>}
      </Bar>
      <main className="body"><div className="pad">
        <section className="box" aria-label={t('Dues')}>
          <div className="money"><div><span>{t('Outstanding')}</span><b>{rupees(row.due)}</b><span>{plural(row.billCount, 'open bill')}</span></div>
            <div><span>{t('Overdue')}</span><b className={row.overdue ? 'is-bad' : ''}>{rupees(row.overdue)}</b><span>{row.overdue ? t('up to {{n}} days late', { n: row.late }) : t('nothing late')}</span></div></div>
          {row.creditLimit > 0 && <div className="goal-note" style={{ padding: '10px 16px', borderTop: '1px solid var(--line)' }}><span>{t('Credit limit {{amt}}', { amt: rupees(row.creditLimit) })}</span><b className={creditLeft < 0 ? 'is-bad' : ''}>{creditLeft < 0 ? t('{{amt}} over', { amt: rupees(-creditLeft) }) : t('{{amt}} left', { amt: rupees(creditLeft) })}</b></div>}
        </section>
        <section className="box" aria-label={t('Shop location')}>
          {row.location ? (
            <a className="row" style={{ color: 'inherit', textDecoration: 'none' }} href={`https://www.google.com/maps/dir/?api=1&destination=${row.location.lat},${row.location.lng}`} target="_blank" rel="noreferrer">
              <span className="ava"><Icon name="pin" /></span><span className="row-text"><span className="row-name">{t('Get directions')}</span><span className="row-meta">{t('Shop location saved')}{row.location.capturedOn ? ` ${niceDate(row.location.capturedOn)}` : ''}</span></span><Icon name="next" size={20} /></a>
          ) : (
            <div className="row"><span className="ava"><Icon name="pin" /></span><span className="row-text"><span className="row-name">{t('No shop location yet')}</span><span className="row-meta">{t('It is saved when you check in here')}</span></span></div>
          )}
        </section>
        <section aria-label={t('Open bills')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('Open bills')}</h2></div>
          <div className="box">{bills.length ? bills.map((bill) => (
            <div key={bill.id} className="row"><span className="row-text"><span className="row-name">{bill.no}</span><span className="row-meta">{shortDate(bill.date)}{bill.due ? ` · ${t('due {{d}}', { d: niceDate(bill.due) })}` : ''}</span></span>
              <span className="row-end"><span className="row-amt">{rupees(bill.left)}</span>{bill.late ? <span className="st st-bad">{t('{{n}} days late', { n: bill.late })}</span> : <span className="st">{t('Not due yet')}</span>}</span></div>
          )) : <Empty title={t('Everything is paid')} />}</div>
        </section>
        {schemes.length > 0 && (
          <section aria-label={t('Schemes')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('Schemes')}</h2></div>
            <div className="box">{schemes.map(({ scheme, standing }) => (
              <button key={scheme.id} type="button" className="row" onClick={() => go(`schemes/${scheme.id}`)}><span className="row-text"><span className="row-name">{scheme.name}</span>
                <span style={{ display: 'block', margin: '6px 0' }}><Meter pct={standing.pct} label={scheme.name} /></span><span className="row-meta" style={{ whiteSpace: 'normal' }}>{earnedText(scheme, standing)}. {nextStep(scheme, standing)}.</span></span></button>
            ))}</div>
          </section>
        )}
        <section aria-label={t('Visits')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('Visits')}</h2></div>
          <div className="box">{visits.length ? visits.slice(0, 5).map((visit) => (
            <div key={visit.id} className="row" style={{ minHeight: 52 }}><span className="row-text"><span className="row-name">{visit.outcome ? t(visit.outcome) : ''}</span></span><span className="row-meta">{niceDate(visit.date)}</span></div>
          )) : <Empty title={t('No visits yet')} />}</div>
        </section>
      </div></main>
      <footer className="foot">
        <div className="btn-row"><button type="button" className="btn btn-line" onClick={() => go(`customers/${id}/order`)}><Icon name="cart" size={20} />{t('Take order')}</button>
          <button type="button" className="btn btn-line" disabled={!row.due} onClick={() => go(`customers/${id}/collect`)}><Icon name="cash" size={20} />{t('Collect')}</button></div>
        <button type="button" className="btn btn-main btn-wide" onClick={() => go(`customers/${id}/visit`)}><Icon name="pin" size={20} />{here ? t('Continue visit') : t('Check in here')}</button>
      </footer>
    </>
  )
}
