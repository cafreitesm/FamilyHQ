import type { CalendarEvent } from '../../data/types'
import { eventOccursOn } from '../../data/recurrence'

export const DOW_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const isoOf = (d: Date) => d.toLocaleDateString('en-CA')

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

/** Lunes de la semana de `d`. */
export function mondayOf(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  return addDays(x, -((x.getDay() + 6) % 7))
}

/** Eventos de un día, separados en todo-el-día y con hora (ordenados). */
export function dayEvents(events: CalendarEvent[], iso: string) {
  const list = events.filter((e) => eventOccursOn(e, iso))
  return {
    allDay: list.filter((e) => e.allDay || !e.time),
    timed: list.filter((e) => !e.allDay && e.time).sort((a, b) => a.time!.localeCompare(b.time!)),
  }
}

/** Siguiente evento con hora (o el que está en curso, hasta 1 h después de empezar). */
export function nextEvent(events: CalendarEvent[], now: Date, horizonDays = 30) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  for (let i = 0; i <= horizonDays; i++) {
    const day = addDays(today, i)
    const iso = isoOf(day)
    for (const e of dayEvents(events, iso).timed) {
      const [h, m] = e.time!.split(':').map(Number)
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m)
      const diff = start.getTime() - now.getTime()
      if (diff > -60 * 60_000) return { event: e, date: iso, start, now: diff <= 0 }
    }
  }
  return null
}

/** "en 5 h 14 min" / "en 3 días" */
export function countdown(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60_000))
  if (min < 60) return `en ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `en ${h} h ${min % 60} min`
  const d = Math.round(h / 24)
  return d === 1 ? 'mañana' : `en ${d} días`
}

/** Etiqueta relativa de un día: Hoy / Mañana / Jue 23 oct */
export function relDay(iso: string, todayISO: string): string {
  if (iso === todayISO) return 'Hoy'
  const d = new Date(iso + 'T00:00:00')
  if (iso === isoOf(addDays(new Date(todayISO + 'T00:00:00'), 1))) return 'Mañana'
  return cap(d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }))
}
