import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../../data/store'
import { TODAY } from '../../data/constants'
import { WEEKDAYS } from '../../data/recurrence'
import type { Category, Task, CalendarEvent } from '../../data/types'
import { CloseIcon } from '../../ui/Icon'
import { TrashIcon } from '../../ui/extra-icons'
import { useToast } from '../../ui/Toast'

type Kind = 'tarea' | 'evento'

export function AddEntryModal({
  onClose,
  initialKind = 'tarea',
  editTask,
  editEvent,
}: {
  onClose: () => void
  initialKind?: Kind
  editTask?: Task
  editEvent?: CalendarEvent
}) {
  const { addTask, updateTask, deleteTask, addEvent, updateEvent, deleteEvent, members, categories, categoryById } = useStore()
  const toast = useToast()
  const uid = useId()
  const titleRef = useRef<HTMLInputElement>(null)

  const isEdit = !!(editTask || editEvent)
  const [kind, setKind] = useState<Kind>(editTask ? 'tarea' : editEvent ? 'evento' : initialKind)
  const [title, setTitle] = useState(editTask?.title ?? editEvent?.title ?? '')
  const [assignees, setAssignees] = useState<string[]>(
    editTask?.assignees ?? editEvent?.assignees ?? ([members[0]?.id].filter(Boolean) as string[]),
  )
  const [category, setCategory] = useState<Category>(editTask?.category ?? editEvent?.category ?? categories[0]?.id ?? '')
  const [date, setDate] = useState(editTask?.date ?? editEvent?.date ?? TODAY)
  const [time, setTime] = useState(editTask?.time ?? editEvent?.time ?? '')
  const [allDay, setAllDay] = useState(editEvent?.allDay ?? false)
  const [daily, setDaily] = useState(editTask?.repeat === 'daily')
  const [repeatDays, setRepeatDays] = useState<number[]>(editTask?.repeatDays ?? editEvent?.repeatDays ?? [])
  const [error, setError] = useState('')

  useEffect(() => {
    titleRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const toggleAssignee = (id: string) =>
    setAssignees((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Escribe un nombre')
      titleRef.current?.focus()
      return
    }
    if (kind === 'tarea') {
      if (assignees.length === 0) {
        setError('Asigna la tarea a alguien')
        return
      }
      const fields = { title: title.trim(), category, assignees, date, time: time || undefined, repeat: (daily ? 'daily' : undefined) as 'daily' | undefined, repeatDays: daily && repeatDays.length ? repeatDays : undefined }
      if (editTask) {
        updateTask({ ...editTask, ...fields })
        toast.show(`Tarea actualizada: ${fields.title}`)
      } else {
        addTask(fields)
        toast.show(`Tarea creada: ${fields.title}`)
      }
    } else {
      const fields = {
        title: title.trim(),
        category,
        date,
        time: allDay ? undefined : time || undefined,
        allDay: allDay || undefined,
        assignees,
        detail: categoryById(category).label,
        repeatDays: repeatDays.length ? repeatDays : undefined,
      }
      if (editEvent) {
        updateEvent({ ...editEvent, ...fields })
        toast.show(`Evento actualizado: ${fields.title}`)
      } else {
        addEvent(fields)
        toast.show(`Evento añadido: ${fields.title}`)
      }
    }
    onClose()
  }

  const onDelete = () => {
    if (editTask && window.confirm(`¿Eliminar la tarea "${editTask.title}"?`)) {
      deleteTask(editTask.id)
      toast.show('Tarea eliminada')
      onClose()
    } else if (editEvent && window.confirm(`¿Eliminar el evento "${editEvent.title}"?`)) {
      deleteEvent(editEvent.id)
      toast.show('Evento eliminado')
      onClose()
    }
  }

  return createPortal(
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-h`}
        onSubmit={submit}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 id={`${uid}-h`} style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>
            {isEdit ? (kind === 'tarea' ? 'Editar tarea' : 'Editar evento') : 'Nueva entrada'}
          </h2>
          <button type="button" className="pressable" aria-label="Cerrar" onClick={onClose}
            style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeContent: 'center', color: 'var(--text-faint)', background: 'var(--surface-2)' }}>
            <CloseIcon size={20} />
          </button>
        </div>

        {!isEdit && (
          <div className="segmented" role="group" aria-label="Tipo de entrada" style={{ marginBottom: 18 }}>
            <button type="button" aria-pressed={kind === 'tarea'} onClick={() => setKind('tarea')}>Tarea</button>
            <button type="button" aria-pressed={kind === 'evento'} onClick={() => setKind('evento')}>Evento</button>
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label className="field-label" htmlFor={`${uid}-t`}>{kind === 'tarea' ? 'Tarea' : 'Evento'} *</label>
          <input
            id={`${uid}-t`}
            ref={titleRef}
            className="field-input"
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (error) setError('') }}
            placeholder={kind === 'tarea' ? 'p. ej. Sacar la basura' : 'p. ej. Pediatra — Antonella'}
            aria-invalid={!!error}
            aria-describedby={error ? `${uid}-err` : undefined}
          />
          {error && <div className="field-error" id={`${uid}-err`} role="alert">{error}</div>}
        </div>

        <div style={{ marginBottom: 16 }}>
          <span className="field-label">{kind === 'tarea' ? 'Responsable(s)' : 'Personas'}</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {members.map((m) => {
              const on = assignees.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  className="pressable"
                  aria-pressed={on}
                  onClick={() => toggleAssignee(m.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 7, padding: '7px 12px', borderRadius: 99,
                    fontSize: 13, fontWeight: 600, minHeight: 36,
                    border: `1.5px solid ${on ? m.color : '#E2D5C4'}`,
                    background: on ? `${m.color}1f` : 'var(--surface)',
                    color: on ? m.color : 'var(--text-faint)',
                  }}
                >
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: m.color, color: '#fff', fontSize: 9, fontWeight: 700, display: 'grid', placeContent: 'center' }}>{m.initials}</span>
                  {m.name}
                </button>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
          <div>
            <label className="field-label" htmlFor={`${uid}-cat`}>Categoría</label>
            <select id={`${uid}-cat`} className="field-select" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          {kind === 'tarea' ? (
            <div>
              <span className="field-label">Puntos</span>
              <div className="field-input" style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', background: '#F6F7F9' }}>
                {categoryById(category).points} {categoryById(category).points === 1 ? 'punto' : 'puntos'} · según categoría
              </div>
            </div>
          ) : (
            <div>
              <label className="field-label" htmlFor={`${uid}-date`}>Fecha</label>
              <input id={`${uid}-date`} className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 22 }}>
          {kind === 'tarea' ? (
            <div>
              <label className="field-label" htmlFor={`${uid}-date2`}>Fecha</label>
              <input id={`${uid}-date2`} className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          ) : (
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, alignSelf: 'end', minHeight: 48 }}>
              <input type="checkbox" className="checkbox" style={{ width: 22, height: 22, ['--cb-fill' as string]: '#2E9E5B' }} checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
              <span style={{ fontSize: 14, fontWeight: 600 }}>Todo el día</span>
            </label>
          )}
          {!(kind === 'evento' && allDay) && (
            <div>
              <label className="field-label" htmlFor={`${uid}-time`}>Hora {kind === 'tarea' ? '(opcional)' : ''}</label>
              <input id={`${uid}-time`} className="field-input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          )}
        </div>

        {kind === 'tarea' ? (
          <div style={{ marginBottom: 22 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" className="checkbox" style={{ width: 22, height: 22, ['--cb-fill' as string]: '#2DD4A7' }}
                checked={daily} onChange={(e) => setDaily(e.target.checked)} />
              <span style={{ fontSize: 14, fontWeight: 600 }}>Repetir cada día</span>
            </label>
            {daily && (
              <div style={{ marginTop: 12 }}>
                <span className="field-label">Días que aplica</span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {WEEKDAYS.map((d) => {
                    const on = repeatDays.includes(d.value)
                    return (
                      <button key={d.value} type="button" className="pressable" aria-pressed={on}
                        onClick={() => setRepeatDays((r) => on ? r.filter((x) => x !== d.value) : [...r, d.value])}
                        style={{
                          width: 38, height: 38, borderRadius: 11, fontSize: 13, fontWeight: 700,
                          border: `1.5px solid ${on ? '#2DD4A7' : '#E2D5C4'}`,
                          background: on ? 'rgba(45,212,167,.14)' : 'var(--surface)',
                          color: on ? '#16A085' : 'var(--text-faint)',
                        }}>
                        {d.label}
                      </button>
                    )
                  })}
                </div>
                <div className="field-help">Déjalo vacío para que aplique todos los días.</div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ marginBottom: 22 }}>
            <span className="field-label">Repetir (días de la semana)</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {WEEKDAYS.map((d) => {
                const on = repeatDays.includes(d.value)
                return (
                  <button key={d.value} type="button" className="pressable" aria-pressed={on}
                    onClick={() => setRepeatDays((r) => on ? r.filter((x) => x !== d.value) : [...r, d.value])}
                    style={{
                      width: 38, height: 38, borderRadius: 11, fontSize: 13, fontWeight: 700,
                      border: `1.5px solid ${on ? '#2E9E5B' : '#E2D5C4'}`,
                      background: on ? 'rgba(46,158,91,.12)' : 'var(--surface)',
                      color: on ? '#2E9E5B' : 'var(--text-faint)',
                    }}>
                    {d.label}
                  </button>
                )
              })}
            </div>
            <div className="field-help">Déjalo vacío para un evento puntual en la fecha elegida.</div>
          </div>
        )}

        <button type="submit" className="btn-primary pressable">
          {isEdit ? 'Guardar cambios' : kind === 'tarea' ? 'Crear tarea' : 'Añadir al calendario'}
        </button>
        {isEdit && (
          <button type="button" className="btn-ghost pressable" style={{ width: '100%', marginTop: 10, color: 'var(--c-salud)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} onClick={onDelete}>
            <TrashIcon size={18} /> Eliminar {kind === 'tarea' ? 'tarea' : 'evento'}
          </button>
        )}
      </form>
    </div>,
    document.body,
  )
}
