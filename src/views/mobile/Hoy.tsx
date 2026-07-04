import { useStore } from '../../data/store'
import { TODAY } from '../../data/constants'
import { taskOccursOn, taskDoneOn, upcomingOccurrences } from '../../data/recurrence'
import { Avatar, AvatarStack } from '../../ui/Avatar'
import { SettingsIcon, RefreshIcon } from '../../ui/Icon'
import { useToast } from '../../ui/Toast'

const DOW = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']

export function Hoy({ onSeeTasks, onManage }: { onSeeTasks: () => void; onManage?: () => void }) {
  const { tasks, events, balance, toggleTask, memberById, categoryById, currentUserId, currentUser, familyName, refresh } = useStore()
  const toast = useToast()
  const ME = currentUserId

  const upcoming = upcomingOccurrences(events, TODAY, 4)

  // Toda la familia, no solo el usuario actual.
  const todayTasks = tasks
    .filter((t) => taskOccursOn(t, TODAY))
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  const doneCount = todayTasks.filter((t) => taskDoneOn(t, TODAY)).length
  const remainingPts = todayTasks.filter((t) => !taskDoneOn(t, TODAY)).reduce((s, t) => s + t.points, 0)
  const pct = todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 0

  return (
    <>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>{familyName}</div>
          <h1 className="m-h1">Hola, {currentUser.name}</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="m-card pressable" aria-label="Actualizar"
            onClick={() => { refresh(); toast.show('Actualizando…') }}
            style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeContent: 'center', color: 'var(--text-faint)' }}>
            <RefreshIcon size={22} />
          </button>
          {onManage && (
            <button type="button" className="m-card pressable" aria-label="Panel de gestión" onClick={onManage}
              style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeContent: 'center', color: 'var(--text-faint)' }}>
              <SettingsIcon size={22} />
            </button>
          )}
          <Avatar memberId={ME} size={44} />
        </div>
      </header>

      <section className="m-hero" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 13, opacity: 0.9, fontWeight: 600 }}>Hoy te toca</div>
            <div className="m-num" style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.05, marginTop: 4 }}>
              {todayTasks.length} {todayTasks.length === 1 ? 'tarea' : 'tareas'}
            </div>
            <div style={{ fontSize: 13, opacity: 0.92, marginTop: 4 }}>
              {doneCount} hechas · {remainingPts} pts por ganar
            </div>
          </div>
          <div
            className="m-ring"
            role="img"
            aria-label={`Progreso ${pct}%`}
            style={{ background: `conic-gradient(#fff 0 ${pct}%, rgba(255,255,255,.28) ${pct}% 100%)` }}
          >
            <div className="m-ring-inner m-num">{pct}%</div>
          </div>
        </div>
      </section>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span className="m-section-title">Tareas de hoy</span>
        <button type="button" className="m-link pressable" onClick={onSeeTasks}>Ver todo</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        {todayTasks.map((t) => {
          const cat = categoryById(t.category)
          const color = cat.color
          const done = taskDoneOn(t, TODAY)
          return (
            <button type="button" className={`m-row pressable${done ? ' done' : ''}`} key={t.id}
              onClick={() => toggleTask(t.id)} style={{ textAlign: 'left', width: '100%' }}
              aria-pressed={done} aria-label={`${done ? 'Marcar pendiente' : 'Completar'}: ${t.title}`}>
              <div className="m-row-bar" style={{ background: color }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, textDecoration: done ? 'line-through' : undefined, opacity: done ? 0.6 : 1 }}>
                  {t.title}{t.repeat === 'daily' ? ' · cada día' : ''}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{cat.label} · {t.points} pts</div>
              </div>
              {t.assignees.length > 0 && <AvatarStack ids={t.assignees} size={26} ring="#fff" />}
            </button>
          )
        })}
        {todayTasks.length === 0 && (
          <p className="m-link" style={{ textAlign: 'center', padding: '16px 0' }}>No hay tareas para hoy</p>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span className="m-section-title">Próximos eventos</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        {upcoming.map(({ event: e, date }) => {
          const cat = categoryById(e.category)
          const d = new Date(date + 'T00:00:00')
          return (
            <div className="m-row" key={`${e.id}-${date}`}>
              <div style={{ width: 42, textAlign: 'center', flexShrink: 0 }}>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>{DOW[d.getDay()]}</div>
                <div className="m-num" style={{ fontSize: 17, fontWeight: 800, color: cat.color }}>{d.getDate()}</div>
              </div>
              <div className="m-row-bar" style={{ height: 30, width: 3, background: cat.color }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{e.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {cat.label}{e.allDay ? ' · Todo el día' : e.time ? ` · ${e.time}` : ''}{e.repeatDays && e.repeatDays.length ? ' · cada semana' : ''}
                </div>
              </div>
              {e.assignees.length > 0 && <AvatarStack ids={e.assignees} size={24} ring="#fff" />}
            </div>
          )
        })}
        {upcoming.length === 0 && (
          <p className="m-link" style={{ textAlign: 'center', padding: '14px 0' }}>No hay eventos próximos</p>
        )}
      </div>

      <section className="m-card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>Equilibrio familiar</span>
          <span className="m-badge-ok">Equilibrado</span>
        </div>
        <div className="m-bars">
          {balance.map((b) => {
            const m = memberById(b.memberId)
            return (
              <div className="m-bar-col" key={b.memberId}>
                <div className="m-bar-bg" style={{ background: `${m.color}29`, position: 'relative' }}>
                  <div className="m-bar-fill" style={{ height: `${Math.round(b.ratio * 100)}%`, background: m.color }} />
                  <span style={{ position: 'absolute', top: 6, left: 0, right: 0, textAlign: 'center', fontSize: 12, fontWeight: 800, color: 'var(--text)' }}>{b.points}</span>
                </div>
                <span
                  aria-label={m.name}
                  style={{
                    width: 36, height: 36, borderRadius: '50%', display: 'grid', placeContent: 'center',
                    fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0,
                    border: '2px solid #fff', boxShadow: '0 1px 4px rgba(0,0,0,.12)',
                    background: m.photo ? `center/cover no-repeat url(${m.photo})` : m.color,
                  }}
                >
                  {!m.photo && m.initials}
                </span>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}
