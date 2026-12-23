import { useState } from 'react'
import { outbox, refresh, signOut, useApp } from '@/lib/store'
import { niceTime } from '@/lib/format'
import { swap } from '@/lib/nav'
import { Bar, BusyButton, Empty } from '@/components/ui'
import { useTranslation } from '@/contexts/I18nContext'

const KINDS = { day: 'Day start or end', checkIn: 'Check in', checkOut: 'Visit', order: 'Order', receipt: 'Payment', location: 'Shop location', route: 'My route' }
const LANGS = [['en', 'English'], ['hi', 'हिंदी'], ['te', 'తెలుగు'], ['kn', 'ಕನ್ನಡ']]

export default function Account() {
  const state = useApp()
  const { t, locale, changeLocale } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [asking, setAsking] = useState(false)
  const { user } = state.erp
  const sample = state.mode === 'sample'
  const sync = async () => {
    setBusy(true)
    setError(null)
    try { await refresh() } catch (problem) { setError(problem.message) } finally { setBusy(false) }
  }
  const leave = async () => { swap('home'); await signOut() }
  return (
    <>
      <Bar title={t('Account')} sub={user.company} backTo="home" />
      <main className="body"><div className="pad">
        <dl className="kv"><div><dt>{t('Name')}</dt><dd>{user.name}</dd></div><div><dt>{t('Employee ID')}</dt><dd>{user.empId}</dd></div><div><dt>{t('Branch')}</dt><dd>{user.branch}</dd></div>{state.loadedAt && !sample && <div><dt>{t('Last updated')}</dt><dd>{niceTime(state.loadedAt)}</dd></div>}</dl>
        <fieldset className="fld"><legend style={{ marginBottom: 6 }}>{t('Language')}</legend>
          <div className="chips">{LANGS.map(([code, name]) => <button key={code} type="button" className="chip" aria-pressed={locale === code} onClick={() => changeLocale(code)}>{name}</button>)}</div></fieldset>
        {sample ? <div className="alert is-info"><b>{t('You are using sample data')}</b><p>{t('Everything you do stays on this phone. Sign out to use your ERP sign-in.')}</p></div> : (
          <section aria-label={t('Not sent yet')}><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">{t('Not sent yet')}</h2><span className="sec-note">{state.outbox.length || t('None')}</span></div>
            <div className="box">{state.outbox.length ? state.outbox.map((item) => (
              <div key={item.ref} className="row"><span className="row-text"><span className="row-name">{t(KINDS[item.type])}</span><span className="row-meta" style={{ whiteSpace: 'normal' }}>{niceTime(item.at)}{item.error ? ` · ${item.error}` : ''}</span></span>
                {item.status === 'refused' ? <button type="button" className="link" onClick={() => outbox.retry(item.ref)}>{t('Send again')}</button> : <span className="st st-warn">{t('Waiting')}</span>}</div>
            )) : <Empty title={t('Everything is in the ERP')} />}</div></section>
        )}
        {!sample && <BusyButton className="btn btn-line btn-wide" busy={busy} busyText={t('Updating')} onClick={sync}>{t('Send and update now')}</BusyButton>}
        {error && <p className="err" role="alert">{error}</p>}
        <div><h2 className="sec-title">{t('Your location')}</h2><p className="sec-note">{t('The app reads it only when you start or end the day, check in or out, or save a shop. It does not follow you in between or after work.')}</p></div>
        {asking && <div className="alert"><b>{state.outbox.length ? t('{{n}} entries will be lost', { n: state.outbox.length }) : t('Sign out of this phone?')}</b><p>{state.outbox.length ? t('They have not reached the ERP. Send them first.') : sample ? t('The sample visits and orders will be cleared.') : t('You will need your password to come back.')}</p></div>}
        {asking ? <div className="btn-row"><button type="button" className="btn btn-line" onClick={() => setAsking(false)}>{t('Stay')}</button><button type="button" className="btn btn-main" onClick={leave}>{state.outbox.length ? t('Sign out and lose them') : t('Sign out')}</button></div>
          : <button type="button" className="btn btn-line btn-wide" onClick={() => setAsking(true)}>{t('Sign out')}</button>}
      </div></main>
    </>
  )
}
