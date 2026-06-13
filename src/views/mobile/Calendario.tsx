import { useMemo, useState } from 'react'
import { useStore } from '../../data/store'
import { CATEGORIES, TODAY } from '../../data/constants'

const YEAR = 2025
const MONTH = 5 // June (0-based)
const DOW_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

export function Calendario() {
  const { events } = useStore()
  const [selected, setSelected] = useState(TODAY)

  const eventsByDate = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const e of events) {
      const cats = (map[e.date] ??= [])
      if (!cats.includes(e.category)) cats.push(e.category)
    }
    return map
  }, [events])

  const cells = useMemo(() => {
    const firstWeekday = (new Date(YEAR, MONTH, 1).getDay() + 6) % 7 // Mon=0
    const daysInMonth = new Date(YEAR, MONTH + 1, 0).getDate()
    const prevDays = new Date(YEAR, MONTH, 0).getDate()
    const list: { date: string | null; day: number; muted: boolean }[] = []
    for (let i = firstWeekday - 1; i >= 0; i--) list.push({ date: null, day: prevDays - i, muted: true })
    for (let d = 1; d <= daysInMonth; d++) list.push({ date: iso(YEAR, MONTH, d), day: d, muted: false })
    return list
  }, [])

  const agenda = events
    .filter((e) => e.date === selected)
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))

  const selDate = new Date(selected + 'T00:00:00')
  const selLabel = selDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })

  return (
    <>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h1 className="m-h1">Calendario</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>Junio 2025</span>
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
            const dots = (eventsByDate[c.date!] ?? []).slice(0, 3)
            const isSel = c.date === selected
            return (
              <button
                type="button"
                key={i}
                className="m-cal-cell pressable"
                aria-pressed={isSel}
                aria-label={`${c.day} de junio${dots.length ? `, ${dots.length} eventos` : ''}`}
                onClick={() => setSelected(c.date!)}
                style={{ color: 'var(--text)', background: 'none' }}
              >
                {isSel ? (
                  <span className="m-cal-sel-pill">
                    {c.day}
                    {dots.length > 0 && (
                      <span className="m-cal-dots">
                        {dots.map((cat) => (
                          <span key={cat} className="m-cal-dot" style={{ background: CATEGORIES[cat as keyof typeof CATEGORIES].color, bottom: -7 }} />
                        ))}
                      </span>
                    )}
                  </span>
                ) : (
                  <>
                    {c.day}
                    {dots.length > 0 && (
                      <span className="m-cal-dot" style={{ position: 'absolute', left: '50%', bottom: 2, transform: 'translateX(-50%)', background: CATEGORIES[dots[0] as keyof typeof CATEGORIES].color }} />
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
          const color = CATEGORIES[e.category].color
          return (
            <div className="m-row" key={e.id}>
              <div className="m-time m-num" style={{ color }}>{e.allDay ? '—' : e.time}</div>
              <div className="m-row-bar" style={{ height: 30, width: 3, background: color }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{e.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{e.detail ?? CATEGORIES[e.category].label}</div>
              </div>
            </div>
          )
        })}
        {agenda.length === 0 && <p className="m-link" style={{ textAlign: 'center', padding: '20px 0' }}>Sin eventos este día</p>}
      </div>
    </>
  )
}
