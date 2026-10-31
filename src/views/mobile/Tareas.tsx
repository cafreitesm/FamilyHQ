import { useState } from 'react'
import { useStore } from '../../data/store'
import { TODAY } from '../../data/constants'
import { taskDoneOn } from '../../data/recurrence'
import type { Task } from '../../data/types'
import { Avatar } from '../../ui/Avatar'
import { PencilIcon } from '../../ui/extra-icons'
import { AddEntryModal } from './AddEntryModal'
import { useToast } from '../../ui/Toast'

type Filter = 'pendientes' | 'completadas' | 'mias'

export function Tareas() {
  const { tasks, balance, toggleTask, memberById, categoryById, currentUserId: ME } = useStore()
  const toast = useToast()
  const [filter, setFilter] = useState<Filter>('pendientes')
  const [editing, setEditing] = useState<Task | null>(null)

  const total = balance.reduce((s, b) => s + b.points, 0) || 1

  const visible = tasks.filter((t) => {
    if (filter === 'pendientes') return !taskDoneOn(t, TODAY)
    if (filter === 'completadas') return taskDoneOn(t, TODAY)
    return t.assignees.includes(ME)
  })

  const onToggle = (id: string, title: string, willComplete: boolean) => {
    toggleTask(id)
    if (willComplete) {
      toast.show(`Completada: ${title}`, { actionLabel: 'Deshacer', onAction: () => toggleTask(id) })
    }
  }

  return (
    <>
      <header style={{ marginBottom: 16 }}>
        <h1 className="m-h1">Tareas</h1>
      </header>

      <section className="m-card" style={{ padding: 18, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>Reparto de la semana</span>
          <span className="m-badge-ok">Justo</span>
        </div>
        <div style={{ display: 'flex', height: 14, borderRadius: 99, overflow: 'hidden', marginBottom: 12 }}>
          {balance.map((b) => (
            <div key={b.memberId} style={{ width: `${(b.points / total) * 100}%`, background: memberById(b.memberId).color }} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          {balance.map((b) => {
            const m = memberById(b.memberId)
            return (
              <div key={b.memberId} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: m.color }} />
                <span style={{ fontSize: 12, color: 'var(--text-faint)', fontWeight: 600 }}>
                  {m.role === 'adulto' ? m.name : m.initials} {b.points}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <div className="segmented" role="group" aria-label="Filtrar tareas" style={{ marginBottom: 16 }}>
        <button type="button" aria-pressed={filter === 'pendientes'} onClick={() => setFilter('pendientes')}>Pendientes</button>
        <button type="button" aria-pressed={filter === 'completadas'} onClick={() => setFilter('completadas')}>Completadas</button>
        <button type="button" aria-pressed={filter === 'mias'} onClick={() => setFilter('mias')}>Mías</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        {visible.map((t) => {
          const m = memberById(t.assignees[0])
          const cat = categoryById(t.category)
          const done = taskDoneOn(t, TODAY)
          return (
            <label className={`m-task pressable${done ? ' done' : ''}`} key={t.id}>
              <input
                type="checkbox"
                className="checkbox"
                style={{ ['--cb-fill' as string]: cat.color }}
                checked={done}
                onChange={() => onToggle(t.id, t.title, !done)}
                aria-label={done ? `Marcar ${t.title} como pendiente` : `Completar ${t.title}`}
              />
              <div style={{ flex: 1 }}>
                <div className="m-task-title">{t.title}</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                  <span className="m-chip" style={{ color: cat.color, background: `${cat.color}22` }}>{cat.label}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {t.repeat === 'daily' ? 'Cada día' : 'Hoy'}{t.time ? ` ${t.time}` : ''}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <span className="m-chip m-num" style={{ color: m.color, background: `${m.color}22`, padding: '3px 9px', borderRadius: 8 }}>
                  {t.points} {t.points === 1 ? 'pt' : 'pts'}
                </span>
                <Avatar memberId={m.id} size={26} />
              </div>
              <button type="button" className="pressable" aria-label={`Editar ${t.title}`}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditing(t) }}
                style={{ width: 34, height: 34, borderRadius: 10, display: 'grid', placeContent: 'center', color: 'var(--text-faint)', background: 'var(--surface-2)', flexShrink: 0 }}>
                <PencilIcon size={16} />
              </button>
            </label>
          )
        })}
        {visible.length === 0 && (
          <p className="m-link" style={{ textAlign: 'center', padding: '24px 0' }}>
            {filter === 'pendientes' ? '¡No quedan tareas pendientes! 🎉' : 'Nada por aquí todavía'}
          </p>
        )}
      </div>

      {editing && <AddEntryModal editTask={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
