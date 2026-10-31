import { useMemo, useState } from 'react'
import { useStore } from '../../data/store'
import { TODAY } from '../../data/constants'
import { eventOccursOn } from '../../data/recurrence'
import type { CalendarEvent } from '../../data/types'
import { PencilIcon } from '../../ui/extra-icons'
import { AddEntryModal } from './AddEntryModal'

const DOW_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function Calendario() {
  const { events, categoryById } = useStore()
  const [selected, setSelected] = useState(TODAY)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const today = new Date()
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() })

  const monthLabel = cap(new Date(view.year, view.month, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))
  const goMonth = (delta: number) =>
    setView((v) => {
      const d = new Date(v.year, v.month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })

  const catsOn = (d: string) => {
    const set: string[] = []
    for (const e of events) {
      if (eventOccursOn(e, d) && !set.includes(e.category)) set.push(e.category)
    }
    return set
  }

  const cells = useMemo(() => {
    const { year, month } = view
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7 // Mon=0
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const prevDays = new Date(year, month, 0).getDate()
    const list: { date: string | null; day: number; muted: boolean }[] = []
    for (let i = firstWeekday - 1; i >= 0; i--) list.push({ date: null, day: prevDays - i, muted: true })
    for (let d = 1; d <= daysInMonth; d++) list.push({ date: iso(year, month, d), day: d, muted: false })
    return list
  }, [view])

  const agenda = events
    .filter((e) => eventOccursOn(e, selected))
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))

  const selDate = new Date(selected + 'T00:00:00')
  const selLabel = selDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })

  return (
    <>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h1 className="m-h1">Calendario</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="m-card pressable" aria-label="Mes anterior" onClick={() => goMonth(-1)}
            style={{ width: 32, height: 32, borderRadius: 10, display: 'grid', placeContent: 'center', fontSize: 16, fontWeight: 700, color: 'var(--text-faint)' }}>‹</button>
          <span style={{ fontSize: 15, fontWeight: 700, minWidth: 110, textAlign: 'center' }}>{monthLabel}</span>
          <button type="button" className="m-card pressable" aria-label="Mes siguiente" onClick={() => goMonth(1)}
            style={{ width: 32, height: 32, borderRadius: 10, display: 'grid', placeContent: 'center', fontSize: 16, fontWeight: 700, color: 'var(--text-faint)' }}>›</button>
        </div>
      </header>

      <div className="segmented" role="group" aria-label="Vista del calendario" style={{ marginBottom: 18 }}>
        <button type="button" aria-pressed={false}>Día</button>
        <button type="button" aria-pressed={false}>Semana</button>
        <button type="button" aria-pressed={true}>Mes</button>
      </div>

      <section className="m-card" style={{ padding: '16px 14px', marginBottom: 18 }}>
        <div className="m-cal-dow">
          {DOW_LABELS.map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="m-cal-grid">
          {cells.map((c, i) => {
            if (c.muted) return <div className="m-cal-cell muted" key={i}>{c.day}</div>
            const dots = catsOn(c.date!).slice(0, 3)
            const isSel = c.date === selected
            const isToday = c.date === TODAY
            return (
              <button
                type="button"
                key={i}
                className="m-cal-cell pressable"
                aria-pressed={isSel}
                aria-current={isToday ? 'date' : undefined}
                aria-label={`${c.day} de ${monthLabel}${dots.length ? `, ${dots.length} eventos` : ''}`}
                onClick={() => setSelected(c.date!)}
                style={{ color: isToday && !isSel ? 'var(--c-hogar)' : 'var(--text)', fontWeight: isToday ? 800 : undefined, background: 'none' }}
              >
                {isSel ? (
                  <span className="m-cal-sel-pill">
                    {c.day}
                    {dots.length > 0 && (
                      <span className="m-cal-dots">
                        {dots.map((cat) => (
                          <span key={cat} className="m-cal-dot" style={{ background: categoryById(cat).color, bottom: -7 }} />
                        ))}
                      </span>
                    )}
                  </span>
                ) : (
                  <>
                    {c.day}
                    {dots.length > 0 && (
                      <span className="m-cal-dot" style={{ position: 'absolute', left: '50%', bottom: 2, transform: 'translateX(-50%)', background: categoryById(dots[0]).color }} />
                    )}
                  </>
                )}
              </button>
            )
          })}
        </div>
      </section>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span className="m-section-title" style={{ textTransform: 'capitalize' }}>{selLabel}</span>
        <span className="m-link">{agenda.length} {agenda.length === 1 ? 'evento' : 'eventos'}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {agenda.map((e) => {
          const cat = categoryById(e.category)
          const color = cat.color
          return (
            <div className="m-row" key={`${e.id}-${selected}`}>
              <div className="m-time m-num" style={{ color }}>{e.allDay ? '—' : e.time}</div>
              <div className="m-row-bar" style={{ height: 30, width: 3, background: color }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{e.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{e.detail ?? cat.label}{e.repeatDays && e.repeatDays.length ? ' · cada semana' : ''}</div>
              </div>
              <button type="button" className="pressable" aria-label={`Editar ${e.title}`} onClick={() => setEditing(e)}
                style={{ width: 34, height: 34, borderRadius: 10, display: 'grid', placeContent: 'center', color: 'var(--text-faint)', background: 'var(--surface-2)', flexShrink: 0 }}>
                <PencilIcon size={16} />
              </button>
            </div>
          )
        })}
        {agenda.length === 0 && <p className="m-link" style={{ textAlign: 'center', padding: '20px 0' }}>Sin eventos este día</p>}
      </div>

      {editing && <AddEntryModal editEvent={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
