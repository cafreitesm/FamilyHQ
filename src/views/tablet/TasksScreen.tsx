import { useStore } from '../../data/store'
import { taskOccursOn, taskDoneOn } from '../../data/recurrence'
import type { Task } from '../../data/types'
import { Avatar, AvatarStack } from '../../ui/Avatar'
import { PencilIcon } from '../../ui/extra-icons'
import { useToast } from '../../ui/Toast'
import { ShoppingPanel } from '../ShoppingPanel'

/** Tareas de hoy, recompensas con progreso y la lista de la compra. */
export function TasksScreen({ todayISO, onEdit }: { todayISO: string; onEdit: (t: Task) => void }) {
  const { tasks, rewards, toggleTask, categoryById, members, pointsByMember, familyPoints } = useStore()
  const toast = useToast()

  const today = tasks
    .filter((t) => taskOccursOn(t, todayISO))
    .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
  const pending = today.filter((t) => !taskDoneOn(t, todayISO))
  const done = today.filter((t) => taskDoneOn(t, todayISO))

  const onToggle = (t: Task, willComplete: boolean) => {
    toggleTask(t.id)
    if (willComplete) toast.show(`Completada: ${t.title}`, { actionLabel: 'Deshacer', onAction: () => toggleTask(t.id) })
  }

  const row = (t: Task, isDone: boolean) => (
    <div className={`fr-task${isDone ? ' is-done' : ''}`} key={t.id}>
      <button type="button" className="fr-task-main pressable" onClick={() => onToggle(t, !isDone)}
        aria-label={isDone ? `Marcar ${t.title} como pendiente` : `Completar ${t.title}`}>
        <span className="fr-task-check" style={{ borderColor: categoryById(t.category).color, background: isDone ? categoryById(t.category).color : undefined }}>
          {isDone && '✓'}
        </span>
        <span className="fr-task-text">
          <span className="fr-task-title">{t.title}</span>
          <span className="fr-task-sub">
            +{t.points} ⭐ · {categoryById(t.category).label}{t.time ? ` · ${t.time}` : ''}{t.repeat === 'daily' ? ' · cada día' : ''}
          </span>
        </span>
      </button>
      {t.assignees.length > 0 && <AvatarStack ids={t.assignees} size={30} />}
      <button type="button" className="fr-iconbtn pressable" aria-label={`Editar ${t.title}`} onClick={() => onEdit(t)}>
        <PencilIcon size={16} />
      </button>
    </div>
  )

  return (
    <div className="fr-tasks">
      <div className="fr-tasks-col">
        <section className="fr-card fr-tasks-today">
          <header className="fr-card-head">
            <span className="fr-card-icon" style={{ color: '#E0662B', background: '#FCE9DC' }}>✅</span>
            <h2>Tareas de hoy</h2>
            <span className="fr-count" style={{ color: '#E0662B', background: '#FCE9DC' }}>{pending.length}</span>
          </header>
          <div className="fr-sum-chips" style={{ marginBottom: 6 }}>
            {members.map((m) => (
              <span className="fr-chip" key={m.id} style={{ background: `${m.color}1f` }}>
                <Avatar memberId={m.id} size={24} />{m.name}<span>⭐ {pointsByMember[m.id] ?? 0}</span>
              </span>
            ))}
          </div>
          <div className="fr-task-list">
            {pending.map((t) => row(t, false))}
            {pending.length === 0 && <p className="fr-empty">¡Todo hecho por hoy! 🎉</p>}
            {done.length > 0 && <div className="fr-done-title">Hechas · {done.length}</div>}
            {done.map((t) => row(t, true))}
          </div>
        </section>

        {rewards.length > 0 && (
          <section className="fr-card fr-rewards">
            <header className="fr-card-head">
              <span className="fr-card-icon" style={{ color: '#8A4FD0', background: '#EFE4FA' }}>🎁</span>
              <h2>Recompensas</h2>
            </header>
            {rewards.map((r) => (
              <div className="fr-reward" key={r.id}>
                <div className="fr-reward-head">
                  <span className="fr-reward-emoji">{r.emoji}</span>
                  <span className="fr-reward-label">{r.label}</span>
                  <span className="fr-reward-cost">{r.cost} ⭐</span>
                </div>
                <div className="fr-reward-progress">
                  {(r.scope === 'familia' ? [{ id: 'fam', pts: familyPoints, color: 'var(--accent)', label: 'Familia' }] :
                    members.map((m) => ({ id: m.id, pts: pointsByMember[m.id] ?? 0, color: m.color, label: m.initials }))
                  ).map((p) => {
                    const left = Math.max(0, r.cost - p.pts)
                    return (
                      <span className="fr-prog" key={p.id}>
                        {p.id === 'fam' ? <b>{p.label}</b> : <Avatar memberId={p.id} size={24} />}
                        <span className="fr-prog-track"><span style={{ width: `${Math.min(100, (p.pts / r.cost) * 100)}%`, background: p.color }} /></span>
                        <span className="fr-prog-left">{left ? `faltan ${left}` : '¡lista!'}</span>
                      </span>
                    )
                  })}
                </div>
              </div>
            ))}
          </section>
        )}
      </div>

      <section className="fr-card fr-tasks-shop">
        <ShoppingPanel />
      </section>
    </div>
  )
}
