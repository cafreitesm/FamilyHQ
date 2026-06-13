import { useEffect, useId, useRef, useState } from 'react'
import { useStore } from '../../data/store'
import { CATEGORIES, TODAY } from '../../data/constants'
import type { Category } from '../../data/types'
import { CloseIcon } from '../../ui/Icon'
import { useToast } from '../../ui/Toast'

type Kind = 'tarea' | 'evento'

export function AddEntryModal({
  onClose,
  initialKind = 'tarea',
}: {
  onClose: () => void
  initialKind?: Kind
}) {
  const { addTask, addEvent, members } = useStore()
  const toast = useToast()
  const uid = useId()
  const titleRef = useRef<HTMLInputElement>(null)

  const [kind, setKind] = useState<Kind>(initialKind)
  const [title, setTitle] = useState('')
  const [assignees, setAssignees] = useState<string[]>([members[0]?.id].filter(Boolean) as string[])
  const [category, setCategory] = useState<Category>('hogar')
  const [points, setPoints] = useState(1)
  const [date, setDate] = useState(TODAY)
  const [time, setTime] = useState('')
  const [allDay, setAllDay] = useState(false)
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
      addTask({ title: title.trim(), category, points, assignees, date, time: time || undefined })
      toast.show(`Tarea creada: ${title.trim()}`)
    } else {
      addEvent({
        title: title.trim(),
        category,
        date,
        time: allDay ? undefined : time || undefined,
        allDay: allDay || undefined,
        assignees,
        detail: CATEGORIES[category].label,
      })
      toast.show(`Evento añadido: ${title.trim()}`)
    }
    onClose()
  }

  return (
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
          <h2 id={`${uid}-h`} style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Nueva entrada</h2>
          <button type="button" className="pressable" aria-label="Cerrar" onClick={onClose}
            style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeContent: 'center', color: 'var(--text-faint)', background: '#F0F1F4' }}>
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="segmented" role="group" aria-label="Tipo de entrada" style={{ marginBottom: 18 }}>
          <button type="button" aria-pressed={kind === 'tarea'} onClick={() => setKind('tarea')}>Tarea</button>
          <button type="button" aria-pressed={kind === 'evento'} onClick={() => setKind('evento')}>Evento</button>
        </div>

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
                    border: `1.5px solid ${on ? m.color : '#E1E3EB'}`,
                    background: on ? `${m.color}1f` : '#fff',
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
              {Object.values(CATEGORIES).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          {kind === 'tarea' ? (
            <div>
              <label className="field-label" htmlFor={`${uid}-pts`}>Puntos</label>
              <input id={`${uid}-pts`} className="field-input" type="number" inputMode="numeric" min={1} max={10}
                value={points} onChange={(e) => setPoints(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} />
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
              <input type="checkbox" className="checkbox" style={{ width: 22, height: 22, ['--cb-fill' as string]: '#B57BFF' }} checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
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

        <button type="submit" className="btn-primary pressable">
          {kind === 'tarea' ? 'Crear tarea' : 'Añadir al calendario'}
        </button>
      </form>
    </div>
  )
}
