import { useState } from 'react'
import { customerRows, needsVisit } from '@/data/logic'
import { useApp } from '@/lib/store'
import { isoDay, plural, rupees, shortDate } from '@/lib/format'
import { go } from '@/lib/nav'
import { Bar, CustomerRow, Empty, Search, Segments } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from '@/contexts/I18nContext'
import dynamic from 'next/dynamic'
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false })

const FILTERS = [
  { id: 'all', name: 'All', keep: () => true },
  { id: 'overdue', name: 'Overdue', keep: (row) => row.overdue > 0 },
  { id: 'visit', name: 'Visit due', keep: needsVisit },
  { id: 'nolocation', name: 'No location', keep: (row) => !row.location },
]
export const visitText = (row, t) => {
  if (row.daysSinceVisit == null) return t('not visited yet')
  if (row.daysSinceVisit === 0) return t('visited today')
  return t('visited {{d}}', { d: shortDate(row.lastVisit.date) })
}
export default function Customers({ startFilter = 'all', pickFor }) {
  const state = useApp()
  const { t } = useTranslation()
  const [filter, setFilter] = useState(startFilter)
  const [text, setText] = useState('')
  const [onMap, setOnMap] = useState(false)
  const rows = customerRows(state, isoDay())
  const words = text.trim().toLowerCase()
  const shown = rows.filter(FILTERS.find((option) => option.id === filter).keep)
    .filter((row) => !words || `${row.name} ${row.contact} ${row.place} ${row.mobile}`.toLowerCase().includes(words))
    .sort((first, second) => second.overdue - first.overdue || second.due - first.due || first.name.localeCompare(second.name))
  const due = shown.reduce((sum, row) => sum + row.due, 0)
  const open = (row) => go(pickFor ? `customers/${row.id}/${pickFor}` : `customers/${row.id}`)
  const placed = shown.filter((row) => row.location)
  return (
    <>
      <Bar title={pickFor ? t('Choose a customer') : t('Customers')} sub={`${plural(shown.length, 'shop')} · ${t('{{amt}} outstanding', { amt: rupees(due) })}`} backTo={pickFor ? 'home' : undefined}>
        {!pickFor && <button type="button" className="tap" aria-label={onMap ? t('Show as a list') : t('Show on the map')} onClick={() => setOnMap(!onMap)}><Icon name={onMap ? 'list' : 'map'} /></button>}
      </Bar>
      <div className="tools"><Search value={text} onChange={setText} label={t('Shop, person, place or mobile')} />
        <Segments label={t('Show')} options={FILTERS.map((option) => ({ ...option, name: t(option.name) }))} value={filter} onChange={setFilter} /></div>
      <main className="body" style={onMap ? { display: 'flex', flexDirection: 'column' } : undefined}>
        {onMap ? (
          <>
            <div style={{ flex: 1, minHeight: 0 }}><MapView height="100%" label={t('Shops on the map')} pins={placed.map((row) => ({ id: row.id, ...row.location, text: '', kind: row.overdue > 0 ? 'late' : '', title: `${row.name}, ${rupees(row.due)}`, onClick: () => open(row) }))} /></div>
            <p className="notice" style={{ background: 'var(--tint-2)', color: 'var(--ink)' }}><span className="st st-bad">{t('Overdue')}</span><span className="st st-ok">{t('Others')}</span>{shown.length > placed.length && <span style={{ marginLeft: 'auto' }}>{t('{{n}} not on the map', { n: shown.length - placed.length })}</span>}</p>
          </>
        ) : shown.length ? shown.map((row) => (
          <CustomerRow key={row.id} row={row} meta={filter === 'nolocation' ? `${row.place} · ${t('no location yet')}` : `${row.place} · ${visitText(row, t)}`} onClick={() => open(row)} />
        )) : <Empty title={t('No shops here')}>{words ? t('Check the spelling, or search by place or mobile number.') : t('Nothing matches this filter today.')}</Empty>}
      </main>
    </>
  )
}
