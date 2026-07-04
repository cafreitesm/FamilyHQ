import type { Task, CalendarEvent } from './types'

/** Días de la semana para la UI (lunes primero); value = Date.getDay() (0=Dom). */
export const WEEKDAYS: { value: number; label: string }[] = [
  { value: 1, label: 'L' },
  { value: 2, label: 'M' },
  { value: 3, label: 'X' },
  { value: 4, label: 'J' },
  { value: 5, label: 'V' },
  { value: 6, label: 'S' },
  { value: 0, label: 'D' },
]

const weekdayOf = (dateISO: string) => new Date(dateISO + 'T00:00:00').getDay()

/** ¿La tarea ocurre en esa fecha? (diaria = desde su inicio, en los días elegidos o todos) */
export function taskOccursOn(t: Task, dateISO: string): boolean {
  if (t.repeat !== 'daily') return t.date === dateISO
  if (dateISO < t.date) return false
  return t.repeatDays && t.repeatDays.length
    ? t.repeatDays.includes(weekdayOf(dateISO))
    : true
}

/** ¿La tarea está completada en esa fecha? */
export function taskDoneOn(t: Task, dateISO: string): boolean {
  return t.repeat === 'daily' ? (t.doneDates ?? []).includes(dateISO) : t.done
}

/** ¿El evento ocurre en esa fecha? (recurrente = coincide el día de la semana) */
export function eventOccursOn(e: CalendarEvent, dateISO: string): boolean {
  return e.repeatDays && e.repeatDays.length
    ? dateISO >= e.date && e.repeatDays.includes(weekdayOf(dateISO))
    : e.date === dateISO
}

/** Próximas ocurrencias (puntuales y recurrentes) a partir del día siguiente a `fromISO`. */
export function upcomingOccurrences(
  events: CalendarEvent[],
  fromISO: string,
  limit = 3,
  horizonDays = 60,
): { event: CalendarEvent; date: string }[] {
  const out: { event: CalendarEvent; date: string }[] = []
  const start = new Date(fromISO + 'T00:00:00')
  for (let i = 0; i <= horizonDays && out.length < limit; i++) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    const iso = d.toLocaleDateString('en-CA')
    for (const e of events) {
      if (eventOccursOn(e, iso)) out.push({ event: e, date: iso })
      if (out.length >= limit) break
    }
  }
  return out
}
