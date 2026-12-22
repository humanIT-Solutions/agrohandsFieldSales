import { useState } from 'react'
import { outbox, refresh, signOut, useApp } from '../data/store'
import { niceTime, plural } from '../lib/format'
import { swap } from '../lib/router'
import { Bar, BusyButton, Empty } from '../components/ui'

const KINDS = { day: 'Day start or end', checkIn: 'Check in', checkOut: 'Visit', order: 'Order', receipt: 'Payment', location: 'Shop location', route: 'My route' }
export default function Account() {
  const state = useApp()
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
      <Bar title="Account" sub={user.company} backTo="home" />
      <main className="body"><div className="pad">
        <dl className="kv"><div><dt>Name</dt><dd>{user.name}</dd></div><div><dt>Employee ID</dt><dd>{user.empId}</dd></div><div><dt>Branch</dt><dd>{user.branch}</dd></div>{state.loadedAt && !sample && <div><dt>Last updated</dt><dd>{niceTime(state.loadedAt)}</dd></div>}</dl>
        {sample ? <div className="alert is-info"><b>You are using sample data</b><p>Everything you do stays on this phone. Sign out to use your ERP sign-in.</p></div> : (
          <section aria-label="Not sent yet"><div className="sec-head" style={{ marginBottom: 8 }}><h2 className="sec-title">Not sent yet</h2><span className="sec-note">{state.outbox.length || 'None'}</span></div>
            <div className="box">{state.outbox.length ? state.outbox.map((item) => (
              <div key={item.ref} className="row"><span className="row-text"><span className="row-name">{KINDS[item.type]}</span><span className="row-meta" style={{ whiteSpace: 'normal' }}>{niceTime(item.at)}{item.error ? ` · ${item.error}` : ''}</span></span>
                {item.status === 'refused' ? <button type="button" className="link" onClick={() => outbox.retry(item.ref)}>Send again</button> : <span className="st st-warn">Waiting</span>}</div>
            )) : <Empty title="Everything is in the ERP" />}</div></section>
        )}
        {!sample && <BusyButton className="btn btn-line btn-wide" busy={busy} busyText="Updating" onClick={sync}>Send and update now</BusyButton>}
        {error && <p className="err" role="alert">{error}</p>}
        <div><h2 className="sec-title">Your location</h2><p className="sec-note">The app reads it only when you start or end the day, check in or out, or save a shop. It does not follow you in between or after work.</p></div>
        {asking && <div className="alert"><b>{state.outbox.length ? `${plural(state.outbox.length, 'entry', 'entries')} will be lost` : 'Sign out of this phone?'}</b><p>{state.outbox.length ? 'They have not reached the ERP. Send them first.' : sample ? 'The sample visits and orders will be cleared.' : 'You will need your password to come back.'}</p></div>}
        {asking ? <div className="btn-row"><button type="button" className="btn btn-line" onClick={() => setAsking(false)}>Stay</button><button type="button" className="btn btn-main" onClick={leave}>{state.outbox.length ? 'Sign out and lose them' : 'Sign out'}</button></div>
          : <button type="button" className="btn btn-line btn-wide" onClick={() => setAsking(true)}>Sign out</button>}
      </div></main>
    </>
  )
}
