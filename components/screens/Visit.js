import { useState } from 'react'
import { shopLocation } from '@/data/logic'
import { addVisitPhoto, checkIn, checkOut, saveShopLocation, useApp } from '@/lib/store'
import { addDays, clock, distanceText, isoDay, niceTime, plural, rupees } from '@/lib/format'
import { checkPosition } from '@/lib/geo'
import { takePhoto } from '@/lib/photo'
import { go, swap } from '@/lib/nav'
import { useLocate } from '@/lib/useLocate'
import { Bar, BusyButton, Chips, Empty, say, useNow } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from '@/contexts/I18nContext'
import dynamic from 'next/dynamic'
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false })

const OUTCOMES = ['Order taken', 'Payment collected', 'Will pay later', 'No order today', 'Shop closed', 'Not interested']
const REVISIT = { 'Not set': 0, '1 week': 7, '2 weeks': 14, '1 month': 30 }

function CheckIn({ state, customer }) {
  const { t } = useTranslation()
  const { busy, error, locate } = useLocate()
  const [far, setFar] = useState(null)
  const [asked, setAsked] = useState(false)
  const shop = shopLocation(state, customer)
  const other = state.visits.find((visit) => !visit.outAt)
  const started = state.day?.date === isoDay() && !state.day.endedAt
  if (other) {
    const name = state.erp.customers.find((row) => row.id === other.customerId)?.name
    return <div className="pad"><div className="alert is-info"><b>{t('You are still checked in at {{name}}', { name })}</b><p>{t('Finish that visit before you check in here.')}</p></div><button type="button" className="btn btn-main btn-wide" onClick={() => swap(`customers/${other.customerId}/visit`)}>{t('Go to that visit')}</button></div>
  }
  if (!started) {
    return <div className="pad"><div className="alert is-info"><b>{state.day?.date === isoDay() ? t('Your day has ended') : t('Start your day first')}</b><p>{state.day?.date === isoDay() ? t('Visits can be added again tomorrow.') : t('Visits are counted from when you start the day.')}</p></div><button type="button" className="btn btn-main btn-wide" onClick={() => go('home')}>{t('Go to Home')}</button></div>
  }
  const verify = async () => {
    setFar(null)
    const fix = await locate(shop || customer.sampleSpot)
    if (!fix) return
    if (!shop) {
      saveShopLocation(customer.id, fix, 'first')
      checkIn(customer.id, fix, { distance: 0, weakGps: false })
      say(t('Shop location saved. You are checked in.'))
      return
    }
    const result = checkPosition(fix, shop)
    if (result.ok) { checkIn(customer.id, fix, result); say(t('Checked in, {{n}} m from the shop', { n: result.distance })) } else setFar({ ...result, fix })
  }
  return (
    <>
      <main className="body">
        {shop ? <MapView height={260} label={t('Shop location')} pins={[{ id: 'shop', ...shop, title: customer.name }, ...(far ? [{ id: 'me', ...far.fix, kind: 'end', title: t('You') }] : [])]} /> : null}
        <div className="pad">
          {far ? (
            <div className="alert" role="alert"><b>{t('You are {{dist}} from this shop', { dist: distanceText(far.distance) })}</b><p>{t('Check in works within {{n}} m. Move closer and try again.', { n: far.allowed })}</p></div>
          ) : shop ? (
            <div><h2 className="sec-title">{t('Are you at the shop?')}</h2><p className="sec-note">{t('Stand at the shop and check in. It works within 100 m.')}</p></div>
          ) : (
            <div><h2 className="sec-title">{t('This shop has no location yet')}</h2><p className="sec-note">{t('Stand at the front of the shop. Checking in saves this spot as its location for every later visit.')}</p></div>
          )}
          {error && <p className="err" role="alert">{error}</p>}
          {far && (asked ? <p className="alert is-info">{t('Sent to your office. They will check the new spot and update the shop.')}</p>
            : <button type="button" className="link" onClick={() => { saveShopLocation(customer.id, far.fix, 'moved'); setAsked(true) }}>{t('The shop has moved to where I am')}</button>)}
        </div>
      </main>
      <footer className="foot"><BusyButton busy={busy} busyText={t('Checking your location')} onClick={verify}><Icon name="pin" size={20} />{far ? t('Try again') : shop ? t('Check in') : t('Save location and check in')}</BusyButton></footer>
    </>
  )
}
function OnVisit({ state, customer, visit }) {
  const { t } = useTranslation()
  const { busy, error, locate } = useLocate()
  const orders = state.orders.filter((order) => order.visitRef === visit.ref)
  const receipts = state.receipts.filter((receipt) => receipt.visitRef === visit.ref)
  const [picked, setPicked] = useState(null)
  const [note, setNote] = useState('')
  const [revisit, setRevisit] = useState('Not set')
  const [cameraError, setCameraError] = useState(null)
  const outcome = picked ?? (orders.length ? 'Order taken' : receipts.length ? 'Payment collected' : null)
  const now = useNow(true)
  const { minVisitSeconds = 300, photoRequired = true } = state.erp.settings
  const wait = outcome === 'Shop closed' ? 0 : minVisitSeconds * 1000 - (now - visit.inAt)
  const photoMissing = !visit.photos.length && (photoRequired || outcome === 'Shop closed')
  const why = !outcome ? t('Choose how the visit went.') : photoMissing ? t('Take a photo of the shop.') : wait > 0 ? t('You can finish in {{time}}.', { time: clock(wait) }) : null
  const shoot = async () => {
    setCameraError(null)
    try { const photo = await takePhoto(); if (photo) addVisitPhoto(visit.ref, photo) } catch (problem) { setCameraError(problem.message) }
  }
  const finish = async () => {
    const fix = await locate(visit.in)
    if (!fix) return
    checkOut(visit.ref, { outcome, note: note.trim(), revisitOn: REVISIT[revisit] ? addDays(isoDay(), REVISIT[revisit]) : null, fix })
    say(t('Visit saved'))
    swap('home')
  }
  return (
    <>
      <main className="body"><div className="pad">
        <section className="clock" aria-label={t('Visit time')}><Icon name="clock" size={30} /><div><b>{clock(now - visit.inAt)}</b><span>{t('Checked in at {{time}}, {{n}} m from the shop', { time: niceTime(visit.inAt), n: visit.distance })}{visit.weakGps ? ` ${t('(weak GPS)')}` : ''}</span></div></section>
        <section className="box" aria-label={t('During this visit')}>
          <button type="button" className="row" onClick={() => go(`customers/${customer.id}/order`)}><span className="ava"><Icon name="cart" /></span><span className="row-text"><span className="row-name">{t('Take order')}</span><span className="row-meta">{orders.length ? t('{{count}} · {{amt}}', { count: plural(orders.length, 'order'), amt: rupees(orders.reduce((sum, order) => sum + order.total, 0)) }) : t('Nothing ordered yet')}</span></span><Icon name={orders.length ? 'check' : 'next'} size={20} /></button>
          <button type="button" className="row" onClick={() => go(`customers/${customer.id}/collect`)}><span className="ava"><Icon name="cash" /></span><span className="row-text"><span className="row-name">{t('Collect payment')}</span><span className="row-meta">{receipts.length ? t('{{amt}} collected', { amt: rupees(receipts.reduce((sum, receipt) => sum + receipt.amount, 0)) }) : t('Nothing collected yet')}</span></span><Icon name={receipts.length ? 'check' : 'next'} size={20} /></button>
          <button type="button" className="row" onClick={() => go('schemes')}><span className="ava"><Icon name="gift" /></span><span className="row-text"><span className="row-name">{t('Explain schemes')}</span><span className="row-meta">{t('Show the shop what they can earn')}</span></span><Icon name="next" size={20} /></button>
        </section>
        <Chips label={t('How did it go?')} options={OUTCOMES} value={outcome} onChange={setPicked} />
        <div className="fld"><span>{t('Shop photo')}{photoRequired || outcome === 'Shop closed' ? '' : ` ${t('(optional)')}`}</span>
          <div className="shots">{visit.photos.map((photo, index) => <img key={photo.slice(-24)} src={photo} alt={t('Shop, {{n}}', { n: index + 1 })} />)}{visit.photos.length < 5 && <button type="button" className="shot" onClick={shoot}><Icon name="camera" />{t('Add photo')}</button>}</div>
          {cameraError && <p className="err" role="alert">{cameraError}</p>}</div>
        <Chips label={t('Visit again in')} options={Object.keys(REVISIT)} value={revisit} onChange={setRevisit} />
        <label className="fld"><span>{t('Note (optional)')}</span><textarea className="inp" rows={2} value={note} onChange={(event) => setNote(event.target.value)} /></label>
        {error && <p className="err" role="alert">{error}</p>}
      </div></main>
      <footer className="foot">{why && <p className="why">{why}</p>}<BusyButton busy={busy} busyText={t('Saving the visit')} disabled={Boolean(why) || busy} onClick={finish}>{t('Finish visit')}</BusyButton></footer>
    </>
  )
}
export default function Visit({ id }) {
  const state = useApp()
  const { t } = useTranslation()
  const customer = state.erp.customers.find((row) => row.id === id)
  if (!customer) return <><Bar title={t('Visit')} backTo="customers" /><Empty title={t('This shop is not in your list')} /></>
  const visit = state.visits.find((row) => !row.outAt && row.customerId === id)
  return <><Bar title={visit ? t('Visit') : t('Check in')} sub={`${customer.name} · ${customer.place}`} backTo={`customers/${id}`} />{visit ? <OnVisit state={state} customer={customer} visit={visit} /> : <CheckIn state={state} customer={customer} />}</>
}
