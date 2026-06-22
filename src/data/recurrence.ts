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

/** ¿La tarea ocurre en esa fecha? (diaria = todos los días desde su fecha de inicio) */
export function taskOccursOn(t: Task, dateISO: string): boolean {
  return t.repeat === 'daily' ? dateISO >= t.date : t.date === dateISO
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
