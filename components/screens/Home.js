import { customerRows, dashboard, daySummary, liveSchemes, schemeCustomers, shopLocation } from '@/data/logic'
import { startDay, useApp } from '@/lib/store'
import { distanceText, isoDay, minutesText, niceDate, niceTime, plural, rupees, weekday } from '@/lib/format'
import { distanceM } from '@/lib/geo'
import { go } from '@/lib/nav'
import { useLocate } from '@/lib/useLocate'
import { Bar, BusyButton, CustomerRow, Empty, Meter, say, useNow } from '@/components/ui'
import Icon from '@/components/Icon'
import { nextStep } from '@/lib/schemes-text'
import { useTranslation } from '@/contexts/I18nContext'

function DayCard({ state, today, summary }) {
  const { t } = useTranslation()
  const { busy, error, locate } = useLocate()
  const { day, plan } = summary
  const start = async () => {
    const fix = await locate()
    if (fix) { startDay(fix); say(t('Day started')) }
  }
  if (!day) {
    return (
      <section className="day" aria-label={t('Today')}>
        <div><h2>{t('Start your day')}</h2><p>{plan.length ? t("{{shops}} on today's route", { shops: plural(plan.length, 'shop') }) : t('No route set for today')}</p></div>
        <BusyButton className="btn btn-light btn-wide" busy={busy} busyText={t('Finding you')} onClick={start}><Icon name="pin" size={20} />{t('Start day')}</BusyButton>
        <p>{error || t('Your location is saved now, at each shop, and when you end the day. Not in between.')}</p>
      </section>
    )
  }
  const nextIndex = plan.findIndex((stop) => !stop.visited)
  const next = plan[nextIndex]?.customer
  const done = plan.filter((stop) => stop.visited).length
  const from = summary.path.at(-1)
  const away = next && from ? distanceText(distanceM(from, shopLocation(state, next))) : ''
  return (
    <section className="day" aria-label={t('Today')}>
      <div><h2>{day.endedAt ? t('Day ended at {{time}}', { time: niceTime(day.endedAt) }) : t('On the road since {{time}}', { time: niceTime(day.startedAt) })}</h2>
        <p>{t('{{done}} of {{plan}} visited', { done, plan: plural(plan.length, 'planned shop') })}{next && !day.endedAt ? `${t('. Next: {{name}}', { name: next.name })}${away ? `, ${away}` : ''}` : ''}</p></div>
      {plan.length > 0 && <ol className="route" aria-hidden="true">{plan.map((stop, index) => (
        <li key={stop.customer.id} className={stop.visited ? 'is-done' : index === nextIndex ? 'is-next' : ''}><span className="stop">{stop.visited && <Icon name="check" size={14} />}</span></li>
      ))}</ol>}
      <div className="day-nums">
        <div><b>{rupees(summary.ordersTotal)}</b><span>{plural(summary.orders.length, 'order')}</span></div>
        <div><b>{rupees(summary.collected)}</b><span>{t('Collected')}</span></div>
        <div><b>{rupees(summary.cash)}</b><span>{t('Cash with you')}</span></div>
      </div>
      <button type="button" className="btn btn-light btn-wide" onClick={() => go('day')}><Icon name="map" size={20} />{t('See my day on the map')}</button>
    </section>
  )
}
function Goal({ name, line, daysLeft }) {
  const { t } = useTranslation()
  return (
    <div className="goal">
      <div className="goal-top"><b>{name}</b><span>{t('{{done}} of {{goal}}', { done: rupees(line.done), goal: rupees(line.goal) })}</span></div>
      <Meter pct={line.pct} label={`${name} ${line.pct}%`} />
      <div className="goal-note"><span>{t('{{pct}}% done', { pct: line.pct })}</span><span>{line.left > 0 ? t('{{amt}} a day for {{days}}', { amt: rupees(line.perDay), days: plural(daysLeft, 'day') }) : t('Target reached')}</span></div>
    </div>
  )
}
export default function Home() {
  const state = useApp()
  const { t } = useTranslation()
  const today = isoDay()
  const summary = daySummary(state, today)
  const board = dashboard(state, today)
  const rows = customerRows(state, today)
  const now = useNow(Boolean(summary.open), 15000)
  const upNext = summary.plan.filter((stop) => !stop.visited).slice(0, 3).map((stop) => rows.find((row) => row.id === stop.customer.id))
  const near = liveSchemes(state, today).flatMap((scheme) => schemeCustomers(state, scheme).filter((row) => row.near).map((row) => ({ ...row, scheme }))).slice(0, 3)
  const here = summary.open && rows.find((row) => row.id === summary.open.customerId)
  const { user } = state.erp
  return (
    <>
      <Bar title={user.name} sub={`${weekday(today)}, ${niceDate(today)} · ${user.branch}`}>
        <button type="button" className="tap" aria-label={state.outbox.length ? t('Account, {{n}} entries not sent', { n: state.outbox.length }) : t('Account')} onClick={() => go('account')}>
          <Icon name="user" />{state.outbox.length > 0 && <span className="dot-count">{state.outbox.length}</span>}
        </button>
      </Bar>
      <main className="body"><div className="pad">
        {here && (
          <button type="button" className="here" onClick={() => go(`customers/${here.id}/visit`)}><Icon name="clock" /><span><b>{t('You are at {{name}}', { name: here.name })}</b>{t('{{mins}} so far. Tap to continue.', { mins: minutesText(now - summary.open.inAt) })}</span><Icon name="next" size={20} /></button>
        )}
        <DayCard state={state} today={today} summary={summary} />
        {!summary.plan.length && !summary.day?.endedAt && (
          <section className="box" aria-label={t('My route')}><button type="button" className="row" onClick={() => go('route')}><span className="ava"><Icon name="flag" /></span>
            <span className="row-text"><span className="row-name">{t('Set your route')}</span><span className="row-meta">{t('Choose the shops for each day')}</span></span><Icon name="next" size={20} /></button></section>
        )}
        <section className="box money" aria-label={t('Dues')}>
          <button type="button" className="money-cell" onClick={() => go('customers')}><span>{t('Outstanding')}</span><b>{rupees(board.due)}</b><span>{plural(board.dueCustomers, 'shop')}</span></button>
          <button type="button" className="money-cell" onClick={() => go('customers/filter/overdue')}><span>{t('Overdue')}</span><b className="is-bad">{rupees(board.overdue)}</b><span>{plural(board.overdueCustomers, 'shop')}</span></button>
        </section>
        {board.sales && (
          <section aria-label={t('This month')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('This month')}</h2></div>
            <div className="box"><Goal name={t('Sales')} line={board.sales} daysLeft={board.daysLeft} /><Goal name={t('Collection')} line={board.collection} daysLeft={board.daysLeft} /></div>
            <p className="sec-note" style={{ marginTop: 8 }}>{t('An order counts once your office bills it. A cheque counts once it clears.')}</p>
          </section>
        )}
        <section className="box" aria-label={t('My customers')}>
          <button type="button" className="row" onClick={() => go(board.withoutLocation ? 'customers/filter/nolocation' : 'customers')}>
            <span className="ava"><Icon name="shops" /></span>
            <span className="row-text"><span className="row-name">{plural(board.customers, 'customer')}</span><span className="row-meta">{board.withoutLocation ? t('{{n}} without a shop location', { n: board.withoutLocation }) : t('Every shop has a location')}</span></span><Icon name="next" size={20} />
          </button>
        </section>
        {summary.plan.length > 0 && (
          <section aria-label={t('My route')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('Next on the route')}</h2><button type="button" className="link" onClick={() => go('route')}>{t('My route')}</button></div>
            <div className="box">{!upNext.length && <Empty title={t("Every shop on today's route is visited")} />}{upNext.map((row) => <CustomerRow key={row.id} row={row} meta={row.location ? row.place : `${row.place} · ${t('no location yet')}`} onClick={() => go(`customers/${row.id}`)} />)}</div>
          </section>
        )}
        {near.length > 0 && (
          <section aria-label={t('Close to a scheme benefit')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('Close to a scheme benefit')}</h2></div>
            <div className="box">{near.map((row) => <CustomerRow key={row.scheme.id + row.customer.id} row={row.customer} meta={nextStep(row.scheme, row)} onClick={() => go(`schemes/${row.scheme.id}`)} end={<Icon name="next" size={20} />} />)}</div>
          </section>
        )}
      </div></main>
    </>
  )
}
