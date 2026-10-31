import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../../data/store'
import type { CalendarEvent } from '../../data/types'
import { WEEKDAYS } from '../../data/recurrence'
import { Avatar } from '../../ui/Avatar'
import { CloseIcon } from '../../ui/Icon'
import { PencilIcon } from '../../ui/extra-icons'
import { cap } from './util'

/** Aviso al tocar un evento: título entero, cuándo, quién y descripción. */
export function EventSheet({ event, date, onClose, onEdit }: {
  event: CalendarEvent
  /** fecha de la ocurrencia tocada (ISO) */
  date: string
  onClose: () => void
  onEdit: () => void
}) {
  const { categoryById, memberById } = useStore()
  const cat = categoryById(event.category)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const when = cap(new Date(date + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))
  const repeat = event.repeatDays?.length
    ? WEEKDAYS.filter((w) => event.repeatDays!.includes(w.value)).map((w) => w.label).join(' ')
    : ''

  return createPortal(
    <div className="scrim" onClick={onClose}>
      <div className="sheet ev-sheet" role="dialog" aria-modal="true" aria-label={event.title}
        onClick={(e) => e.stopPropagation()} style={{ borderTop: `8px solid ${cat.color}` }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <span className="ev-cat" style={{ color: cat.color, background: `${cat.color}1f` }}>{cat.label}</span>
            <h2 className="ev-title">{event.title}</h2>
          </div>
          <button type="button" className="ev-btn pressable" aria-label="Cerrar" onClick={onClose}>
            <CloseIcon size={22} />
          </button>
        </div>
        <p className="ev-when">
          {when} · <b>{event.allDay || !event.time ? 'Todo el día' : event.time}</b>
          {repeat && <span> · cada semana ({repeat})</span>}
        </p>
        {event.assignees.length > 0 && (
          <div className="ev-who">
            {event.assignees.map((id) => (
              <span key={id} className="ev-person"><Avatar memberId={id} size={26} />{memberById(id).name}</span>
            ))}
          </div>
        )}
        {event.detail && <p className="ev-detail">{event.detail}</p>}
        <button type="button" className="btn-primary pressable" style={{ marginTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          onClick={onEdit}>
          <PencilIcon size={18} /> Editar
        </button>
      </div>
    </div>,
    document.body,
  )
}
