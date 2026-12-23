import { useEffect, useState, useSyncExternalStore } from 'react'
import { back } from '@/lib/nav'
import { initials, plural, rupees } from '@/lib/format'
import Icon from '@/components/Icon'
import { useTranslation } from '@/contexts/I18nContext'

export function Bar({ title, sub, onBack, backTo, children }) {
  const { t } = useTranslation()
  const hasBack = Boolean(onBack || backTo)
  return (
    <header className={`bar ${hasBack ? 'has-back' : ''}`}>
      {hasBack && <button type="button" className="tap" aria-label={t("Back")} onClick={onBack || (() => back(backTo))}><Icon name="back" /></button>}
      <div className="bar-text"><h1 className="bar-title">{title}</h1>{sub && <p className="bar-sub">{sub}</p>}</div>
      {children}
    </header>
  )
}
export function Search({ value, onChange, label }) {
  return (
    <label className="find"><Icon name="search" size={20} /><span className="sr">{label}</span>
      <input type="search" value={value} placeholder={label} enterKeyHint="search" onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}
export function Segments({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((option) => <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onChange(option.id)}>{option.name}</button>)}
    </div>
  )
}
export function Chips({ options, value, onChange, label }) {
  const { t } = useTranslation()
  return (
    <fieldset className="fld"><legend style={{ marginBottom: 6 }}>{label}</legend>
      <div className="chips">{options.map((option) => <button key={option} type="button" className="chip" aria-pressed={value === option} onClick={() => onChange(option)}>{t(option)}</button>)}</div>
    </fieldset>
  )
}
export function BusyButton({ busy, busyText, children, className = 'btn btn-main btn-wide', ...rest }) {
  return <button type="button" className={className} disabled={busy || rest.disabled} {...rest}>{busy ? <><span className="spin" aria-hidden="true" />{busyText}</> : children}</button>
}
export function Empty({ title, children }) {
  return <div className="empty"><b>{title}</b>{children && <p>{children}</p>}</div>
}
export function Meter({ pct, label }) {
  return <div className="meter" role="progressbar" aria-label={label} aria-valuenow={Math.min(100, pct)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(100, pct)}%` }} /></div>
}
export function DueStatus({ row }) {
  const { t } = useTranslation()
  if (row.overdue > 0) return <span className="st st-bad">{t('{{n}} days late', { n: row.late })}</span>
  if (row.due > 0) return <span className="st">{t('Not due yet')}</span>
  return <span className="st st-ok">{t('Paid up')}</span>
}
export function CustomerRow({ row, meta, onClick, end }) {
  return (
    <button type="button" className="row" onClick={onClick}>
      <span className="ava" aria-hidden="true">{initials(row.name)}</span>
      <span className="row-text"><span className="row-name">{row.name}</span><span className="row-meta">{meta}</span></span>
      {end === undefined ? <span className="row-end"><span className="row-amt">{rupees(row.due)}</span><DueStatus row={row} /></span> : end}
    </button>
  )
}

/* One short message after something is really saved */
let message = null
const listeners = new Set()
let timer
export const say = (text) => {
  message = text
  clearTimeout(timer)
  timer = setTimeout(() => { message = null; listeners.forEach((listen) => listen()) }, 3500)
  listeners.forEach((listen) => listen())
}
export function Toast() {
  const text = useSyncExternalStore((listen) => { listeners.add(listen); return () => listeners.delete(listen) }, () => message)
  return <div role="status">{text && <div className="toast"><Icon name="check" size={20} />{text}</div>}</div>
}
export const useNow = (active, every = 1000) => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(id)
  }, [active, every])
  return now
}
