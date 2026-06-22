import { useState } from 'react'
import { useStore } from '../data/store'
import { TODAY } from '../data/constants'
import { AvatarStack, Avatar } from '../ui/Avatar'
import { AlertIcon, SunIcon, PlusIcon, SettingsIcon } from '../ui/Icon'
import { useToast } from '../ui/Toast'
import { AddEntryModal } from './mobile/AddEntryModal'
import { ManagementPanel } from './ManagementPanel'
import './dashboard.css'

const DOW = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']

export function DashboardTablet() {
  const { tasks, events, alerts, balance, toggleTask, members, memberById, categoryById, isAdmin, familyName } = useStore()
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const [managing, setManaging] = useState(false)

  const todayEvents = events
    .filter((e) => e.date === TODAY)
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  const todayTasksTimeline = tasks
    .filter((t) => t.date === TODAY && t.time)
    .map((t) => ({ time: t.time!, title: t.title, category: t.category, assignees: t.assignees, isTask: true }))

  const timeline = [
    ...todayEvents.map((e) => ({ time: e.time ?? '', title: e.title, category: e.category, assignees: e.assignees, detail: e.detail, isTask: false })),
    ...todayTasksTimeline.map((t) => ({ ...t, detail: `Tarea · ${tasks.find((x) => x.title === t.title)?.points ?? ''} pt` })),
  ].sort((a, b) => a.time.localeCompare(b.time))

  const pending = tasks.filter((t) => t.date === TODAY && !t.done)
  const completed = tasks.filter((t) => t.date === TODAY && t.done)
  const completedPoints = completed.reduce((s, t) => s + t.points, 0)

  const upcoming = events
    .filter((e) => e.date > TODAY)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3)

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
          <h1 className="dash-greeting">Buenos días, {familyName}</h1>
          <p className="dash-date">Viernes, 13 de junio · Friday</p>
        </div>
        <div className="dash-header-right">
          <div className="dash-weather">
            <SunIcon size={34} />
            <div>
              <div className="num" style={{ fontSize: 22, fontWeight: 700 }}>24°</div>
              <div style={{ fontSize: 12, color: 'var(--d-muted)' }}>Madrid · Soleado</div>
            </div>
          </div>
          <AvatarStack ids={members.map((m) => m.id)} size={42} ring="#0A0F1C" />
          <div style={{ textAlign: 'right' }}>
            <div className="num" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1 }}>9:41</div>
            <div style={{ fontSize: 12, color: 'var(--d-muted)', marginTop: 3 }}>Semana 24</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="dash-iconbtn pressable" onClick={() => setAdding(true)} aria-label="Añadir tarea o evento">
              <PlusIcon size={22} />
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
            {timeline.map((it, i) => (
              <div className="tl-row" key={i}>
                <div className="tl-time num" style={it.category === 'salud' ? { color: '#FF9B9B' } : undefined}>
                  {it.time}
                </div>
                <div className="tl-card" style={{ borderLeftColor: categoryById(it.category).color }}>
                  <div style={{ flex: 1 }}>
                    <div className="tl-title">{it.title}</div>
                    <div className="tl-detail">{it.detail}</div>
                  </div>
                  {it.assignees.length > 0 && <AvatarStack ids={it.assignees} size={26} ring="#172238" />}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* COL 2 — Tasks */}
        <div className="col-stack">
          <section className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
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
                      checked={t.done}
                      onChange={() => onToggle(t.id, t.title, true)}
                      aria-label={`Completar ${t.title}`}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{t.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--d-muted)' }}>{categoryById(t.category).label}</div>
                    </div>
                    <span className="chip" style={{ color: m.color, background: `${m.color}24` }}>
                      {t.points} {t.points === 1 ? 'pt' : 'pts'}
                    </span>
                    <Avatar memberId={m.id} size={26} />
                  </label>
                )
              })}
              {pending.length === 0 && <p className="empty">¡Todo hecho por hoy! 🎉</p>}
            </div>
          </section>

          <section className="card" style={{ padding: '20px 22px' }}>
            <div className="card-head" style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: 16 }}>Completadas hoy</h2>
              <span className="chip chip-green">{completed.length} · +{completedPoints} pts</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {completed.map((t) => (
                <label className="done-row" key={t.id}>
                  <input
                    type="checkbox"
                    className="checkbox"
                    style={{ width: 20, height: 20, borderRadius: 6, ['--cb-fill' as string]: '#2DD4A7' }}
                    checked={t.done}
                    onChange={() => onToggle(t.id, t.title, false)}
                    aria-label={`Marcar ${t.title} como pendiente`}
                  />
                  <span className="done-title">{t.title}</span>
                  <Avatar memberId={t.assignees[0]} size={24} />
                </label>
              ))}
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
              {upcoming.map((e) => {
                const d = new Date(e.date + 'T00:00:00')
                return (
                  <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                    <div className="date-chip">
                      <div style={{ fontSize: 11, color: 'var(--d-muted)', fontWeight: 600 }}>{DOW[d.getDay()]}</div>
                      <div className="num" style={{ fontSize: 18, fontWeight: 700 }}>{d.getDate()}</div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{e.title}</div>
                      <div style={{ fontSize: 12, color: categoryById(e.category).color }}>
                        {categoryById(e.category).label} · {e.allDay ? 'Todo el día' : e.time}
                      </div>
                    </div>
                  </div>
                )
              })}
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
      {managing && <ManagementPanel onClose={() => setManaging(false)} />}
    </div>
  )
}
