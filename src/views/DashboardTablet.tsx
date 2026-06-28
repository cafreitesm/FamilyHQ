import { useEffect, useRef, useState } from 'react'
import { useStore } from '../data/store'
import { TODAY } from '../data/constants'
import { taskOccursOn, taskDoneOn, eventOccursOn, upcomingOccurrences } from '../data/recurrence'
import type { Task, CalendarEvent } from '../data/types'
import { AvatarStack, Avatar } from '../ui/Avatar'
import { AlertIcon, PlusIcon, SettingsIcon, FullscreenIcon, FullscreenExitIcon, RefreshIcon } from '../ui/Icon'
import { PencilIcon } from '../ui/extra-icons'
import { useToast } from '../ui/Toast'
import { useClock, isoWeek } from '../ui/useClock'
import { useWeather, weatherEmoji } from '../ui/useWeather'
import { AddEntryModal } from './mobile/AddEntryModal'
import { ManagementPanel } from './ManagementPanel'
import './dashboard.css'

const DOW = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export type ViewMode = 'auto' | 'tablet' | 'mobile'

export function DashboardTablet({ view, onChangeView }: { view?: ViewMode; onChangeView?: (v: ViewMode) => void }) {
  const { tasks, events, alerts, balance, toggleTask, members, memberById, categoryById, isAdmin, familyName, refresh } = useStore()
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const [managing, setManaging] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [editEvent, setEditEvent] = useState<CalendarEvent | null>(null)
  const now = useClock()
  const weather = useWeather()

  const [isFull, setIsFull] = useState(false)
  useEffect(() => {
    const onFs = () => setIsFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  // El tablet (modo panel) se autorrefresca cada minuto.
  const refreshRef = useRef(refresh)
  refreshRef.current = refresh
  useEffect(() => {
    const id = setInterval(() => refreshRef.current(), 60_000)
    return () => clearInterval(id)
  }, [])

  // Recarga completa de la página cada 15 minutos (modo panel/tablet).
  useEffect(() => {
    const id = setInterval(() => window.location.reload(), 15 * 60_000)
    return () => clearInterval(id)
  }, [])
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }

  const greeting = now.getHours() < 12 ? 'Buenos días' : now.getHours() < 20 ? 'Buenas tardes' : 'Buenas noches'
  const dateLabel = cap(now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))
  const timeLabel = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })

  const todayEvents = events.filter((e) => eventOccursOn(e, TODAY))

  type TimelineItem = {
    key: string; time: string; title: string; category: string
    assignees: string[]; detail?: string; task?: Task; event?: CalendarEvent
  }
  const timeline: TimelineItem[] = [
    ...todayEvents.map((e) => ({ key: `e-${e.id}`, time: e.time ?? '', title: e.title, category: e.category, assignees: e.assignees, detail: e.detail, event: e })),
    ...tasks
      .filter((t) => taskOccursOn(t, TODAY) && t.time)
      .map((t) => ({ key: `t-${t.id}`, time: t.time!, title: t.title, category: t.category, assignees: t.assignees, detail: `Tarea · ${t.points} pt`, task: t })),
  ].sort((a, b) => a.time.localeCompare(b.time))

  const pending = tasks.filter((t) => taskOccursOn(t, TODAY) && !taskDoneOn(t, TODAY))
  const completed = tasks.filter((t) => taskOccursOn(t, TODAY) && taskDoneOn(t, TODAY))
  const completedPoints = completed.reduce((s, t) => s + t.points, 0)

  const upcoming = upcomingOccurrences(events, TODAY, Infinity, 30).sort((a, b) =>
    a.date === b.date
      ? (a.event.allDay ? '' : a.event.time || '').localeCompare(b.event.allDay ? '' : b.event.time || '')
      : a.date.localeCompare(b.date),
  )

  // Días de la semana en curso (lunes a domingo) con sus eventos
  const weekStart = new Date(TODAY + 'T00:00:00')
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    const iso = d.toLocaleDateString('en-CA')
    const dayEvents = events
      .filter((e) => eventOccursOn(e, iso))
      .sort((a, b) => (a.allDay ? '' : a.time || '').localeCompare(b.allDay ? '' : b.time || ''))
    return { iso, date: d, isToday: iso === TODAY, events: dayEvents }
  })

  const onToggle = (id: string, title: string, willComplete: boolean) => {
    toggleTask(id)
    if (willComplete) {
      toast.show(`Completada: ${title}`, { actionLabel: 'Deshacer', onAction: () => toggleTask(id) })
    }
  }

  return (
    <div className="dash">
      <header className="dash-header">
        <div>
          <div className="dash-live">
            <span className="dash-live-dot" />
            <span>En directo · Sincronizado</span>
          </div>
          <h1 className="dash-greeting">{greeting}, {familyName}</h1>
          <p className="dash-date">{dateLabel}</p>
        </div>
        <div className="dash-header-right">
          <div className="dash-weather">
            <span style={{ fontSize: 30, lineHeight: 1 }}>{weather ? weatherEmoji(weather.code) : '🌡️'}</span>
            <div>
              <div className="num" style={{ fontSize: 22, fontWeight: 700 }}>{weather ? `${weather.temp}°` : '—'}</div>
              <div style={{ fontSize: 12, color: 'var(--d-muted)' }}>
                {weather ? `${weather.place ? weather.place + ' · ' : ''}${weather.label}` : 'Cargando clima…'}
              </div>
            </div>
            {onChangeView && (
              <div className="dash-viewswitch" role="group" aria-label="Cambiar vista">
                {(['auto', 'tablet', 'mobile'] as ViewMode[]).map((v) => (
                  <button key={v} type="button" className="pressable" aria-pressed={view === v} onClick={() => onChangeView(v)}>
                    {v === 'auto' ? 'Auto' : v === 'tablet' ? 'Tablet' : 'Móvil'}
                  </button>
                ))}
              </div>
            )}
          </div>
          <AvatarStack ids={members.map((m) => m.id)} size={42} ring="#0A0F1C" />
          <div style={{ textAlign: 'right' }}>
            <div className="num" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1 }}>{timeLabel}</div>
            <div style={{ fontSize: 12, color: 'var(--d-muted)', marginTop: 3 }}>Semana {isoWeek(now)}</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="dash-iconbtn pressable" onClick={() => setAdding(true)} aria-label="Añadir tarea o evento">
              <PlusIcon size={22} />
            </button>
            <button type="button" className="dash-iconbtn pressable" onClick={() => { refresh(); window.location.reload() }} aria-label="Actualizar">
              <RefreshIcon size={22} />
            </button>
            <button type="button" className="dash-iconbtn pressable" onClick={toggleFullscreen} aria-label={isFull ? 'Salir de pantalla completa' : 'Pantalla completa'}>
              {isFull ? <FullscreenExitIcon size={22} /> : <FullscreenIcon size={22} />}
            </button>
            {isAdmin && (
              <button type="button" className="dash-iconbtn pressable" onClick={() => setManaging(true)} aria-label="Panel de gestión">
                <SettingsIcon size={22} />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="dash-grid">
        {/* COL 1 — Today timeline */}
        <section className="card col-today">
          <div className="card-head">
            <div>
              <h2>Hoy</h2>
              <p className="card-sub">AGENDA DEL DÍA · TODAY</p>
            </div>
          </div>
          <div className="timeline">
            {timeline.map((it) => (
              <div className="tl-row" key={it.key}>
                <div className="tl-time num" style={it.category === 'salud' ? { color: '#FF9B9B' } : undefined}>
                  {it.time}
                </div>
                <div className="tl-card" style={{ borderLeftColor: categoryById(it.category).color }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="tl-title">{it.title}</div>
                    <div className="tl-detail">{it.detail}</div>
                  </div>
                  {it.assignees.length > 0 && <AvatarStack ids={it.assignees} size={26} ring="#172238" />}
                  <button type="button" className="dash-rowbtn pressable" aria-label={`Editar ${it.title}`}
                    onClick={() => it.task ? setEditTask(it.task) : it.event && setEditEvent(it.event)}>
                    <PencilIcon size={15} />
                  </button>
                </div>
              </div>
            ))}
            {timeline.length === 0 && <p className="empty">Nada en la agenda de hoy</p>}
          </div>

          <div className="week-strip">
            <h3 className="week-title">Esta semana</h3>
            {weekDays.map((wd) => (
              <div className={`week-day${wd.isToday ? ' week-day-today' : ''}`} key={wd.iso}>
                <div className="week-day-head">
                  <span className="week-dow">{DOW[wd.date.getDay()]}</span>
                  <span className="week-num num">{wd.date.getDate()}</span>
                </div>
                <div className="week-events">
                  {wd.events.map((e) => (
                    <div className="week-ev" key={e.id} style={{ borderLeftColor: categoryById(e.category).color }}>
                      <span className="week-ev-time num">{e.allDay ? '—' : e.time}</span>
                      <span className="week-ev-title">{e.title}</span>
                    </div>
                  ))}
                  {wd.events.length === 0 && <span className="week-empty">·</span>}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* COL 2 — Tasks (60% pendientes / 40% completadas) */}
        <div className="col-stack">
          <section className="card" style={{ flex: 3, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div className="card-head">
              <div>
                <h2>Tareas pendientes</h2>
                <p className="card-sub">PENDING TASKS</p>
              </div>
              <span className="chip chip-amber">{pending.length}</span>
            </div>
            <div className="task-list">
              {pending.map((t) => {
                const m = memberById(t.assignees[0])
                return (
                  <label className="task-row pressable" key={t.id}>
                    <input
                      type="checkbox"
                      className="checkbox"
                      style={{ ['--cb-border' as string]: '#3A4763', ['--cb-check' as string]: '#0A0F1C' }}
                      checked={taskDoneOn(t, TODAY)}
                      onChange={() => onToggle(t.id, t.title, true)}
                      aria-label={`Completar ${t.title}`}
                    />
                    <div style={{ flex: 1 }}>
                      <div className="task-title" style={{ fontSize: 14, fontWeight: 600 }}>{t.title}{t.repeat === 'daily' ? ' · cada día' : ''}</div>
                      <div style={{ fontSize: 11, color: 'var(--d-muted)' }}>{categoryById(t.category).label}</div>
                    </div>
                    <span className="chip" style={{ color: m.color, background: `${m.color}24` }}>
                      {t.points} {t.points === 1 ? 'pt' : 'pts'}
                    </span>
                    <Avatar memberId={m.id} size={26} />
                    <button type="button" className="dash-rowbtn pressable" aria-label={`Editar ${t.title}`}
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditTask(t) }}>
                      <PencilIcon size={15} />
                    </button>
                  </label>
                )
              })}
              {pending.length === 0 && <p className="empty">¡Todo hecho por hoy! 🎉</p>}
            </div>
          </section>

          <section className="card" style={{ flex: 2, minHeight: 0, padding: '20px 22px', display: 'flex', flexDirection: 'column' }}>
            <div className="card-head" style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: 16 }}>Completadas hoy</h2>
              <span className="chip chip-green">{completed.length} · +{completedPoints} pts</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto', minHeight: 0 }}>
              {completed.map((t) => (
                <label className="done-row" key={t.id}>
                  <input
                    type="checkbox"
                    className="checkbox"
                    style={{ width: 20, height: 20, borderRadius: 6, ['--cb-fill' as string]: '#2DD4A7' }}
                    checked={taskDoneOn(t, TODAY)}
                    onChange={() => onToggle(t.id, t.title, false)}
                    aria-label={`Marcar ${t.title} como pendiente`}
                  />
                  <span className="done-title">{t.title}</span>
                  <Avatar memberId={t.assignees[0]} size={24} />
                  <button type="button" className="dash-rowbtn pressable" aria-label={`Editar ${t.title}`}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditTask(t) }}>
                    <PencilIcon size={15} />
                  </button>
                </label>
              ))}
              {completed.length === 0 && <p className="empty" style={{ padding: '8px 0' }}>Aún nada completado hoy</p>}
            </div>
          </section>
        </div>

        {/* COL 3 — Balance + upcoming + alert */}
        <div className="col-stack">
          <section className="card card-balance">
            <div className="card-head">
              <div>
                <h2>Equilibrio familiar</h2>
                <p className="card-sub">BALANCE · ESTA SEMANA</p>
              </div>
              <span className="chip chip-green">Equilibrado</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {balance.map((b) => {
                const m = memberById(b.memberId)
                return (
                  <div key={b.memberId} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar memberId={m.id} size={30} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{m.name}</span>
                        <span className="num" style={{ fontSize: 13, fontWeight: 700 }}>{b.points}</span>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${Math.round(b.ratio * 100)}%`, background: m.color }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="card" style={{ flex: 1 }}>
            <h2 style={{ fontSize: 16, marginBottom: 14 }}>Próximos eventos</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {upcoming.map(({ event: e, date }) => {
                const d = new Date(date + 'T00:00:00')
                return (
                  <div key={`${e.id}-${date}`} style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                    <div className="date-chip">
                      <div style={{ fontSize: 11, color: 'var(--d-muted)', fontWeight: 600 }}>{DOW[d.getDay()]}</div>
                      <div className="num" style={{ fontSize: 18, fontWeight: 700 }}>{d.getDate()}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{e.title}{e.repeatDays && e.repeatDays.length ? ' · cada semana' : ''}</div>
                      <div style={{ fontSize: 12, color: categoryById(e.category).color }}>
                        {categoryById(e.category).label} · {e.allDay ? 'Todo el día' : e.time}
                      </div>
                    </div>
                    <button type="button" className="dash-rowbtn pressable" aria-label={`Editar ${e.title}`} onClick={() => setEditEvent(e)}>
                      <PencilIcon size={15} />
                    </button>
                  </div>
                )
              })}
              {upcoming.length === 0 && <p className="empty">Sin eventos próximos</p>}
            </div>
          </section>

          {alerts.map((a) => (
            <section className="card card-alert" key={a.id}>
              <span className="alert-icon"><AlertIcon size={20} /></span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#FFD0CF' }}>{a.title}</div>
                <div style={{ fontSize: 12, color: '#FFB0AF', marginTop: 1 }}>{a.detail}</div>
              </div>
            </section>
          ))}
        </div>
      </div>

      {adding && <AddEntryModal onClose={() => setAdding(false)} />}
      {editTask && <AddEntryModal editTask={editTask} onClose={() => setEditTask(null)} />}
      {editEvent && <AddEntryModal editEvent={editEvent} onClose={() => setEditEvent(null)} />}
      {managing && <ManagementPanel onClose={() => setManaging(false)} />}
    </div>
  )
}
