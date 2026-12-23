import { useState } from 'react'
import { customerRows, routeFor } from '@/data/logic'
import { saveRoute, useApp } from '@/lib/store'
import { dayLong, dayShort, isoDay, parseDay, plural } from '@/lib/format'
import { back, go, swap } from '@/lib/nav'
import { Bar, Empty, Search, Segments } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from '@/contexts/I18nContext'

const WEEK = [1, 2, 3, 4, 5, 6, 0]
const place = (row, t) => (row.location ? row.place : `${row.place} · ${t('no location yet')}`)
export const todayNumber = () => parseDay(isoDay()).getDay()

/** The salesperson's own weekly route: which shops, in what order, for each day of the week. */
export default function Route({ weekday }) {
  const state = useApp()
  const { t } = useTranslation()
  const rows = new Map(customerRows(state, isoDay()).map((row) => [row.id, row]))
  const route = routeFor(state, weekday).filter((id) => rows.has(id))
  const move = (from, to) => {
    const next = [...route]
    next.splice(to, 0, ...next.splice(from, 1))
    saveRoute(weekday, next)
  }
  return (
    <>
      <Bar title={t('My route')} sub={`${dayLong(weekday)} · ${plural(route.length, 'shop')}`} backTo="home" />
      <div className="tools"><Segments label={t('Day of the week')} value={weekday} onChange={(day) => swap(`route/${day}`)}
        options={WEEK.map((day) => ({ id: day, name: dayShort(day) }))} /></div>
      <main className="body">
        {route.length ? <ol>{route.map((id, index) => {
          const row = rows.get(id)
          return (
            <li key={id} className="row stop-row"><span className="ava" aria-hidden="true">{index + 1}</span>
              <span className="row-text"><span className="row-name">{row.name}</span><span className="row-meta">{place(row, t)}</span></span>
              <button type="button" className="tap" aria-label={t('Move {{name}} up', { name: row.name })} disabled={index === 0} onClick={() => move(index, index - 1)}><Icon name="up" size={20} /></button>
              <button type="button" className="tap" aria-label={t('Move {{name}} down', { name: row.name })} disabled={index === route.length - 1} onClick={() => move(index, index + 1)}><Icon name="down" size={20} /></button>
              <button type="button" className="tap" aria-label={t('Take {{name}} off the route', { name: row.name })} onClick={() => saveRoute(weekday, route.filter((stop) => stop !== id))}><Icon name="close" size={20} /></button>
            </li>
          )
        })}</ol> : <Empty title={t('No route for {{day}}', { day: dayLong(weekday) })}>{t('Add the shops you visit on this day. The same route comes back every week.')}</Empty>}
      </main>
      <footer className="foot"><button type="button" className="btn btn-main btn-wide" onClick={() => go(`route/${weekday}/add`)}><Icon name="plus" size={20} />{t('Add shops')}</button></footer>
    </>
  )
}

/** Tick shops for one day. A new shop goes to the end of the route. */
export function RouteShops({ weekday }) {
  const state = useApp()
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const route = routeFor(state, weekday)
  const words = text.trim().toLowerCase()
  const rows = customerRows(state, isoDay())
    .filter((row) => !words || `${row.name} ${row.contact} ${row.place} ${row.mobile}`.toLowerCase().includes(words))
    .sort((first, second) => first.place.localeCompare(second.place) || first.name.localeCompare(second.name))
  const toggle = (id) => saveRoute(weekday, route.includes(id) ? route.filter((stop) => stop !== id) : [...route, id])
  return (
    <>
      <Bar title={t('Shops for {{day}}', { day: dayLong(weekday) })} sub={t('{{n}} chosen', { n: route.length })} backTo={`route/${weekday}`} />
      <div className="tools"><Search value={text} onChange={setText} label={t('Shop, person, place or mobile')} /></div>
      <main className="body">{rows.length ? rows.map((row) => (
        <label key={row.id} className="row"><input type="checkbox" className="tick" checked={route.includes(row.id)} onChange={() => toggle(row.id)} />
          <span className="row-text"><span className="row-name">{row.name}</span><span className="row-meta">{place(row, t)}</span></span></label>
      )) : <Empty title={t('No shops here')}>{t('Check the spelling, or search by place or mobile number.')}</Empty>}</main>
      <footer className="foot"><button type="button" className="btn btn-main btn-wide" onClick={() => back(`route/${weekday}`)}>{t('Done')}</button></footer>
    </>
  )
}
