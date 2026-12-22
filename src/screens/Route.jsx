import { useState } from 'react'
import { customerRows, routeFor } from '../data/logic'
import { saveRoute, useApp } from '../data/store'
import { DAY_NAMES, isoDay, parseDay, plural } from '../lib/format'
import { back, go, swap } from '../lib/router'
import { Bar, Empty, Search, Segments } from '../components/ui'
import Icon from '../components/Icon'

const WEEK = [1, 2, 3, 4, 5, 6, 0]
const place = (row) => (row.location ? row.place : `${row.place} · no location yet`)
export const todayNumber = () => parseDay(isoDay()).getDay()

/** The salesperson's own weekly route: which shops, in what order, for each day of the week. */
export default function Route({ weekday }) {
  const state = useApp()
  const rows = new Map(customerRows(state, isoDay()).map((row) => [row.id, row]))
  const route = routeFor(state, weekday).filter((id) => rows.has(id))
  const move = (from, to) => {
    const next = [...route]
    next.splice(to, 0, ...next.splice(from, 1))
    saveRoute(weekday, next)
  }
  return (
    <>
      <Bar title="My route" sub={`${DAY_NAMES[weekday]} · ${plural(route.length, 'shop')}`} backTo="home" />
      <div className="tools"><Segments label="Day of the week" value={weekday} onChange={(day) => swap(`route/${day}`)}
        options={WEEK.map((day) => ({ id: day, name: DAY_NAMES[day].slice(0, 3) }))} /></div>
      <main className="body">
        {route.length ? <ol>{route.map((id, index) => {
          const row = rows.get(id)
          return (
            <li key={id} className="row stop-row"><span className="ava" aria-hidden="true">{index + 1}</span>
              <span className="row-text"><span className="row-name">{row.name}</span><span className="row-meta">{place(row)}</span></span>
              <button type="button" className="tap" aria-label={`Move ${row.name} up`} disabled={index === 0} onClick={() => move(index, index - 1)}><Icon name="up" size={20} /></button>
              <button type="button" className="tap" aria-label={`Move ${row.name} down`} disabled={index === route.length - 1} onClick={() => move(index, index + 1)}><Icon name="down" size={20} /></button>
              <button type="button" className="tap" aria-label={`Take ${row.name} off the route`} onClick={() => saveRoute(weekday, route.filter((stop) => stop !== id))}><Icon name="close" size={20} /></button>
            </li>
          )
        })}</ol> : <Empty title={`No route for ${DAY_NAMES[weekday]}`}>Add the shops you visit on this day. The same route comes back every week.</Empty>}
      </main>
      <footer className="foot"><button type="button" className="btn btn-main btn-wide" onClick={() => go(`route/${weekday}/add`)}><Icon name="plus" size={20} />Add shops</button></footer>
    </>
  )
}

/** Tick shops for one day. A new shop goes to the end of the route. */
export function RouteShops({ weekday }) {
  const state = useApp()
  const [text, setText] = useState('')
  const route = routeFor(state, weekday)
  const words = text.trim().toLowerCase()
  const rows = customerRows(state, isoDay())
    .filter((row) => !words || `${row.name} ${row.contact} ${row.place} ${row.mobile}`.toLowerCase().includes(words))
    .sort((first, second) => first.place.localeCompare(second.place) || first.name.localeCompare(second.name))
  const toggle = (id) => saveRoute(weekday, route.includes(id) ? route.filter((stop) => stop !== id) : [...route, id])
  return (
    <>
      <Bar title={`Shops for ${DAY_NAMES[weekday]}`} sub={`${route.length} chosen`} backTo={`route/${weekday}`} />
      <div className="tools"><Search value={text} onChange={setText} label="Shop, person, place or mobile" /></div>
      <main className="body">{rows.length ? rows.map((row) => (
        <label key={row.id} className="row"><input type="checkbox" className="tick" checked={route.includes(row.id)} onChange={() => toggle(row.id)} />
          <span className="row-text"><span className="row-name">{row.name}</span><span className="row-meta">{place(row)}</span></span></label>
      )) : <Empty title="No shops here">Check the spelling, or search by place or mobile number.</Empty>}</main>
      <footer className="foot"><button type="button" className="btn btn-main btn-wide" onClick={() => back(`route/${weekday}`)}>Done</button></footer>
    </>
  )
}
