import { useStore } from '../../data/store'
import { TODAY } from '../../data/constants'
import { Avatar } from '../../ui/Avatar'
import { SettingsIcon } from '../../ui/Icon'

export function Hoy({ onSeeTasks, onManage }: { onSeeTasks: () => void; onManage?: () => void }) {
  const { tasks, events, balance, memberById, categoryById, currentUserId, currentUser, familyName } = useStore()
  const ME = currentUserId

  const myTasks = tasks.filter((t) => t.date === TODAY && t.assignees.includes(ME))
  const myDone = myTasks.filter((t) => t.done)
  const remainingPts = myTasks.filter((t) => !t.done).reduce((s, t) => s + t.points, 0)
  const pct = myTasks.length ? Math.round((myDone.length / myTasks.length) * 100) : 0

  const myEvents = events
    .filter((e) => e.date === TODAY && e.assignees.includes(ME))
    .sort((a, b) => (b.time ?? '').localeCompare(a.time ?? ''))

  return (
    <>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>{familyName}</div>
          <h1 className="m-h1">Hola, {currentUser.name}</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
              {myTasks.length} {myTasks.length === 1 ? 'tarea' : 'tareas'}
            </div>
            <div style={{ fontSize: 13, opacity: 0.92, marginTop: 4 }}>
              {myDone.length} hechas · {remainingPts} pts por ganar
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
        <span className="m-section-title">Mi día</span>
        <button type="button" className="m-link pressable" onClick={onSeeTasks}>Ver todo</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        {myEvents.map((e) => {
          const cat = categoryById(e.category)
          const color = cat.color
          return (
            <div className="m-row" key={e.id}>
              <div className="m-row-bar" style={{ background: color }} />
              <div className="m-time m-num" style={{ color }}>{e.time}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{e.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{e.detail ?? cat.label}</div>
              </div>
            </div>
          )
        })}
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
                <div className="m-bar-bg" style={{ background: `${m.color}29` }}>
                  <div className="m-bar-fill" style={{ height: `${Math.round(b.ratio * 100)}%`, background: m.color }} />
                </div>
                <span className="m-bar-label">{m.initials} {b.points}</span>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}
