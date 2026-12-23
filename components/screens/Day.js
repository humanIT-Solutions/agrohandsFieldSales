import { useState } from 'react'
import { daySummary } from '@/data/logic'
import { endDay, useApp } from '@/lib/store'
import { distanceText, isoDay, minutesText, niceDate, niceTime, plural, rupees } from '@/lib/format'
import { pathLengthM } from '@/lib/geo'
import { go } from '@/lib/nav'
import { useLocate } from '@/lib/useLocate'
import { Bar, BusyButton, Empty, say, useNow } from '@/components/ui'
import { useTranslation } from '@/contexts/I18nContext'
import dynamic from 'next/dynamic'
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false })

export default function Day() {
  const state = useApp()
  const { t } = useTranslation()
  const { busy, error, locate } = useLocate()
  const [asking, setAsking] = useState(false)
  const summary = daySummary(state, isoDay())
  const now = useNow(Boolean(summary.open), 15000)
  const { day, visits, path } = summary
  if (!day) return <><Bar title={t('My day')} sub={niceDate(isoDay())} backTo="home" /><Empty title={t('Your day has not started')}>{t('Start it from Home. Your visits then show here.')}</Empty></>
  const customer = (id) => state.erp.customers.find((row) => row.id === id)
  const pins = [
    { id: 'start', ...day.start, text: 'S', kind: 'end', title: t('Day started') },
    ...visits.map((visit, index) => ({ id: visit.ref, ...visit.in, text: index + 1, title: customer(visit.customerId)?.name, onClick: () => go(`customers/${visit.customerId}`) })),
    ...(day.end ? [{ id: 'end', ...day.end, text: 'E', kind: 'end', title: t('Day ended') }] : []),
  ]
  const finish = async () => {
    const fix = await locate(path.at(-1))
    if (fix) { endDay(fix); setAsking(false); say(t('Day ended. Well done.')) }
  }
  const done = (visit) => {
    const order = state.orders.filter((row) => row.visitRef === visit.ref).reduce((sum, row) => sum + row.total, 0)
    const paid = state.receipts.filter((row) => row.visitRef === visit.ref).reduce((sum, row) => sum + row.amount, 0)
    return [visit.outcome ? t(visit.outcome) : t('You are here now'), order && t('order {{amt}}', { amt: rupees(order) }), paid && t('collected {{amt}}', { amt: rupees(paid) })].filter(Boolean).join(' · ')
  }
  return (
    <>
      <Bar title={t('My day')} sub={`${niceDate(isoDay())} · ${plural(visits.length, 'visit')} · ${t('{{dist}} between stops', { dist: distanceText(pathLengthM(path)) || '0 m' })}`} backTo="home" />
      <main className="body">
        <MapView height={300} label={t("Today's route")} pins={pins} path={path} />
        <section className="money" aria-label={t("Today's totals")} style={{ borderBottom: '1px solid var(--line)' }}><div><span>{plural(summary.orders.length, 'order')}</span><b>{rupees(summary.ordersTotal)}</b></div><div><span>{t('Collected')}</span><b>{rupees(summary.collected)}</b></div></section>
        <ol style={{ paddingTop: 18 }}>
          <li className="line"><span className="line-dot is-end">S</span><time>{niceTime(day.startedAt)}</time><b>{t('Day started')}</b></li>
          {visits.map((visit, index) => <li key={visit.ref} className="line"><span className="line-dot">{index + 1}</span><time>{niceTime(visit.inAt)}</time><b>{customer(visit.customerId)?.name}</b><p className="sec-note">{done(visit)}</p><p className="sec-note">{t('{{mins}} at the shop', { mins: minutesText((visit.outAt || now) - visit.inAt) })}{visit.weakGps ? ` · ${t('weak GPS')}` : ''}</p></li>)}
          {day.endedAt && <li className="line"><span className="line-dot is-end">E</span><time>{niceTime(day.endedAt)}</time><b>{t('Day ended')}</b></li>}
        </ol>
      </main>
      {!day.endedAt && (
        <footer className="foot">{error && <p className="err" role="alert">{error}</p>}
          {summary.open ? <p className="why">{t('Finish your visit before you end the day.')}</p> : asking && <p className="why">{summary.cash > 0 ? t('You have {{amt}} cash to hand over. ', { amt: rupees(summary.cash) }) : ''}{t('No more visits can be added today.')}</p>}
          {asking ? <div className="btn-row"><button type="button" className="btn btn-line" onClick={() => setAsking(false)}>{t('Not yet')}</button><BusyButton className="btn btn-main" busy={busy} busyText={t('Saving')} onClick={finish}>{t('End my day')}</BusyButton></div>
            : <button type="button" className="btn btn-line btn-wide" disabled={Boolean(summary.open)} onClick={() => setAsking(true)}>{t('End day')}</button>}</footer>
      )}
    </>
  )
}
