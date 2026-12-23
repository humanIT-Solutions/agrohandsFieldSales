import { useState } from 'react'
import { signIn } from '@/lib/erp'
import { openLive, openSample } from '@/lib/store'
import { BusyButton } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from '@/contexts/I18nContext'

export default function SignIn() {
  const { t } = useTranslation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [accounts, setAccounts] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const attempt = async (work) => {
    setBusy(true)
    setError(null)
    try { await work() } catch (problem) { setError(problem.message) } finally { setBusy(false) }
  }
  const submit = (event) => {
    event.preventDefault()
    attempt(async () => {
      const found = await signIn(username.trim(), password)
      if (found.length === 1) await openLive(found[0])
      else setAccounts(found)
    })
  }
  return (
    <main className="app"><div className="body"><div className="gate">
      <img src="/icons/icon-192.png" alt="" />
      <div><h1>Agro Hands Field Sales</h1><p className="sec-note">{t('Visits, orders and payments for your shops')}</p></div>
      {accounts ? (
        <section className="fld" aria-label={t('Choose your company')}><span>{t('Choose your company')}</span>
          <div className="box">{accounts.map((account) => (
            <button key={account.clientId} type="button" className="row" disabled={busy} onClick={() => attempt(() => openLive(account))}>
              <span className="row-text"><span className="row-name">{account.company}</span><span className="row-meta">{account.name}</span></span><Icon name="next" size={20} />
            </button>
          ))}</div>
        </section>
      ) : (
        <form onSubmit={submit}>
          <label className="fld"><span>{t('Mobile number, email or username')}</span><input className="inp" autoComplete="username" autoCapitalize="none" value={username} onChange={(event) => setUsername(event.target.value)} /></label>
          <label className="fld"><span>{t('Password')}</span><input className="inp" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <BusyButton type="submit" busy={busy} busyText={t('Signing in')} disabled={!username.trim() || !password}>{t('Sign in')}</BusyButton>
          <p className="sec-note">{t('Use the same sign-in as the Agro Hands ERP. Your office can set or reset the password.')}</p>
        </form>
      )}
      {error && <p className="err" role="alert">{error}</p>}
      <div className="or">{t('or')}</div>
      <div className="fld"><button type="button" className="btn btn-line btn-wide" onClick={openSample}>{t('Try with sample data')}</button><p className="why">{t('Invented shops and bills. Nothing is sent to the ERP.')}</p></div>
    </div></div></main>
  )
}
