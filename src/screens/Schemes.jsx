import { liveSchemes, schemeCustomers } from '../data/logic'
import { useApp } from '../data/store'
import { daysBetween, isoDay, niceDate, plural, rupees } from '../lib/format'
import { go } from '../lib/router'
import { Bar, Empty, Meter } from '../components/ui'
import Icon from '../components/Icon'

const units = (scheme, count) => plural(count, scheme.unit, scheme.unitMany || `${scheme.unit}s`)
const benefitText = (scheme, benefit) => (scheme.type === 'value_slab' ? `${benefit}% back` : `₹${benefit} a ${scheme.unit}`)
export const nextStep = (scheme, standing) => {
  if (scheme.type === 'erp') return standing.next
  if (scheme.type === 'free_goods') return `${units(scheme, standing.more)} more for ${standing.nextBenefit} free`
  if (standing.done) return 'Top benefit reached'
  return `${scheme.type === 'value_slab' ? rupees(standing.more) : units(scheme, standing.more)} more for ${benefitText(scheme, standing.nextBenefit)}`
}
export const earnedText = (scheme, standing) => {
  if (scheme.type === 'erp') return standing.earned ? `${standing.earned} earned` : 'Nothing earned yet'
  if (scheme.type === 'free_goods') return standing.earned ? `${units(scheme, standing.earned)} free earned` : 'Nothing earned yet'
  return standing.earned ? `${rupees(standing.earned)} earned` : 'Nothing earned yet'
}
const terms = (scheme) => (scheme.type === 'erp' ? scheme.terms : scheme.type === 'free_goods'
  ? [[`Buy ${units(scheme, scheme.buy)}`, `${scheme.free} free`]]
  : scheme.slabs.map((slab) => [`Buy ${scheme.type === 'value_slab' ? rupees(slab.min) : units(scheme, slab.min)}`, benefitText(scheme, slab.benefit)]))
const daysLeftText = (scheme, today) => { const left = daysBetween(today, scheme.end); return left === 0 ? 'Ends today' : `${plural(left, 'day')} left` }
const shareText = (scheme) => [scheme.name, `On: ${scheme.on}`, ...terms(scheme).map(([buy, get]) => `${buy}: ${get}`), `Till ${niceDate(scheme.end)}`, scheme.settle].join('\n')

export function SchemeList() {
  const state = useApp()
  const today = isoDay()
  const schemes = liveSchemes(state, today)
  return (
    <>
      <Bar title="Schemes" sub={`${schemes.length} running today`} />
      <main className="body"><div className="pad">{schemes.length ? schemes.map((scheme) => {
        const rows = schemeCustomers(state, scheme)
        const near = rows.filter((row) => row.near).length
        const last = daysBetween(today, scheme.end) <= 10
        return (
          <button key={scheme.id} type="button" className="box box-pad" style={{ textAlign: 'left', display: 'grid', gap: 10 }} onClick={() => go(`schemes/${scheme.id}`)}>
            <span><span className="row-name" style={{ fontSize: 17, lineHeight: '24px', whiteSpace: 'normal' }}>{scheme.name}</span><span className="row-meta">{scheme.on}</span></span>
            <span className="sec-title" style={{ color: 'var(--label)' }}>{terms(scheme).length === 1 || scheme.type === 'erp' ? terms(scheme).at(-1).join(', ') : `Up to ${benefitText(scheme, scheme.slabs.at(-1).benefit)}`}</span>
            <span className="goal-note"><span>{plural(rows.length, 'shop')} on track{near ? `, ${near} close` : ''}</span><span className={last ? 'st st-warn' : 'st'}>{daysLeftText(scheme, today)}</span></span>
          </button>
        )
      }) : <Empty title="No schemes running">New schemes appear here when your office adds them.</Empty>}</div></main>
    </>
  )
}
export function SchemeDetail({ id }) {
  const state = useApp()
  const today = isoDay()
  const scheme = state.erp.schemes.find((row) => row.id === id)
  if (!scheme) return <><Bar title="Scheme" backTo="schemes" /><Empty title="This scheme has ended" /></>
  const rows = schemeCustomers(state, scheme)
  return (
    <>
      <Bar title={scheme.name} sub={`Till ${niceDate(scheme.end)} · ${daysLeftText(scheme, today)}`} backTo="schemes" />
      <main className="body"><div className="pad">
        <section className="offer" aria-label="The offer"><h2 className="sec-title">{scheme.on}</h2>
          {terms(scheme).map(([buy, get]) => <p key={buy} className="offer-line"><span>{buy}</span><b>{get}</b></p>)}
          <p className="sec-note" style={{ marginTop: 4 }}>{scheme.settle}. Counts billed purchases, less returns.</p></section>
        <section aria-label="Your shops"><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">Your shops on this scheme</h2></div>
          <div className="box">{rows.length ? rows.map((row) => (
            <button key={row.customer.id} type="button" className="row" onClick={() => go(`customers/${row.customer.id}`)}><span className="row-text">
              <span className="goal-top"><span className="row-name" style={{ color: 'var(--ink)' }}>{row.customer.name}</span><span className="row-amt" style={{ color: 'var(--ink)' }}>{scheme.type === 'erp' ? row.bought : scheme.type === 'value_slab' ? rupees(row.bought) : units(scheme, row.bought)}</span></span>
              <span style={{ display: 'block', margin: '6px 0' }}><Meter pct={row.pct} label={row.customer.name} /></span>
              <span className="goal-note"><span className={row.near ? 'st st-warn' : ''}>{nextStep(scheme, row)}</span><span>{scheme.type === 'erp' ? row.earned : row.earned ? (scheme.type === 'free_goods' ? `${row.earned} free` : rupees(row.earned)) : ''}</span></span></span></button>
          )) : <Empty title="No shop has bought on this yet" />}</div></section>
      </div></main>
      <footer className="foot"><a className="btn btn-main btn-wide" style={{ textDecoration: 'none' }} href={`https://wa.me/?text=${encodeURIComponent(shareText(scheme))}`} target="_blank" rel="noreferrer"><Icon name="share" size={20} />Send on WhatsApp</a></footer>
    </>
  )
}
