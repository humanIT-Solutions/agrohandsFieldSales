import { liveSchemes, schemeCustomers } from '@/data/logic'
import { useApp } from '@/lib/store'
import { daysBetween, isoDay, niceDate, plural, rupees } from '@/lib/format'
import { go } from '@/lib/nav'
import { Bar, Empty, Meter } from '@/components/ui'
import Icon from '@/components/Icon'
import { units, benefitText, nextStep, earnedText } from '@/lib/schemes-text'
import { useTranslation } from '@/contexts/I18nContext'

const terms = (scheme, t) => (scheme.type === 'erp' ? scheme.terms : scheme.type === 'free_goods'
  ? [[t('Buy {{x}}', { x: units(scheme, scheme.buy) }), t('{{n}} free', { n: scheme.free })]]
  : scheme.slabs.map((slab) => [t('Buy {{x}}', { x: scheme.type === 'value_slab' ? rupees(slab.min) : units(scheme, slab.min) }), benefitText(scheme, slab.benefit)]))
const daysLeftText = (scheme, today, t) => { const left = daysBetween(today, scheme.end); return left === 0 ? t('Ends today') : t('{{n}} days left', { n: left }) }
const shareText = (scheme, t) => [scheme.name, t('On: {{x}}', { x: scheme.on }), ...terms(scheme, t).map(([buy, get]) => `${buy}: ${get}`), t('Till {{d}}', { d: niceDate(scheme.end) }), scheme.settle].join('\n')

export function SchemeList() {
  const state = useApp()
  const { t } = useTranslation()
  const today = isoDay()
  const schemes = liveSchemes(state, today)
  return (
    <>
      <Bar title={t('Schemes')} sub={t('{{n}} running today', { n: schemes.length })} />
      <main className="body"><div className="pad">{schemes.length ? schemes.map((scheme) => {
        const rows = schemeCustomers(state, scheme)
        const near = rows.filter((row) => row.near).length
        const last = daysBetween(today, scheme.end) <= 10
        return (
          <button key={scheme.id} type="button" className="box box-pad" style={{ textAlign: 'left', display: 'grid', gap: 10 }} onClick={() => go(`schemes/${scheme.id}`)}>
            <span><span className="row-name" style={{ fontSize: 17, lineHeight: '24px', whiteSpace: 'normal' }}>{scheme.name}</span><span className="row-meta">{scheme.on}</span></span>
            <span className="sec-title" style={{ color: 'var(--label)' }}>{terms(scheme, t).length === 1 || scheme.type === 'erp' ? terms(scheme, t).at(-1).join(', ') : t('Up to {{b}}', { b: benefitText(scheme, scheme.slabs.at(-1).benefit) })}</span>
            <span className="goal-note"><span>{t('{{shops}} on track', { shops: plural(rows.length, 'shop') })}{near ? t(', {{n}} close', { n: near }) : ''}</span><span className={last ? 'st st-warn' : 'st'}>{daysLeftText(scheme, today, t)}</span></span>
          </button>
        )
      }) : <Empty title={t('No schemes running')}>{t('New schemes appear here when your office adds them.')}</Empty>}</div></main>
    </>
  )
}
export function SchemeDetail({ id }) {
  const state = useApp()
  const { t } = useTranslation()
  const today = isoDay()
  const scheme = state.erp.schemes.find((row) => row.id === id)
  if (!scheme) return <><Bar title={t('Scheme')} backTo="schemes" /><Empty title={t('This scheme has ended')} /></>
  const rows = schemeCustomers(state, scheme)
  return (
    <>
      <Bar title={scheme.name} sub={`${t('Till {{d}}', { d: niceDate(scheme.end) })} · ${daysLeftText(scheme, today, t)}`} backTo="schemes" />
      <main className="body"><div className="pad">
        <section className="offer" aria-label={t('The offer')}><h2 className="sec-title">{scheme.on}</h2>
          {terms(scheme, t).map(([buy, get]) => <p key={buy} className="offer-line"><span>{buy}</span><b>{get}</b></p>)}
          <p className="sec-note" style={{ marginTop: 4 }}>{scheme.settle}. {t('Counts billed purchases, less returns.')}</p></section>
        <section aria-label={t('Your shops')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('Your shops on this scheme')}</h2></div>
          <div className="box">{rows.length ? rows.map((row) => (
            <button key={row.customer.id} type="button" className="row" onClick={() => go(`customers/${row.customer.id}`)}><span className="row-text">
              <span className="goal-top"><span className="row-name" style={{ color: 'var(--ink)' }}>{row.customer.name}</span><span className="row-amt" style={{ color: 'var(--ink)' }}>{scheme.type === 'erp' ? row.bought : scheme.type === 'value_slab' ? rupees(row.bought) : units(scheme, row.bought)}</span></span>
              <span style={{ display: 'block', margin: '6px 0' }}><Meter pct={row.pct} label={row.customer.name} /></span>
              <span className="goal-note"><span className={row.near ? 'st st-warn' : ''}>{nextStep(scheme, row)}</span><span>{scheme.type === 'erp' ? row.earned : row.earned ? (scheme.type === 'free_goods' ? t('{{n}} free', { n: row.earned }) : rupees(row.earned)) : ''}</span></span></span></button>
          )) : <Empty title={t('No shop has bought on this yet')} />}</div></section>
      </div></main>
      <footer className="foot"><a className="btn btn-main btn-wide" style={{ textDecoration: 'none' }} href={`https://wa.me/?text=${encodeURIComponent(shareText(scheme, t))}`} target="_blank" rel="noreferrer"><Icon name="share" size={20} />{t('Send on WhatsApp')}</a></footer>
    </>
  )
}
