import type { Task, CalendarEvent, Reward, Badge, Alert } from './types'

export const SEED_TASKS: Task[] = []

/** puntos ya acumulados de días previos (vacío: empezamos de cero) */
export const WEEK_BASE_POINTS: Record<string, number> = {}

export const SEED_EVENTS: CalendarEvent[] = []

export const SEED_REWARDS: Reward[] = [
  { id: 'r1', label: 'Noche de peli', detail: 'Eliges la película del viernes', emoji: '🎬', cost: 50, scope: 'familia' },
  { id: 'r2', label: 'Elegir la cena', detail: 'Tú decides el menú', emoji: '🍕', cost: 30, scope: 'miembro' },
]

export const SEED_BADGES: Badge[] = [
  { id: 'b1', label: 'Primeros 10', emoji: '🔥', gradient: ['#F4A23B', '#FF5C8A'], threshold: 10, earned: false },
  { id: 'b2', label: 'Racha 25', emoji: '⭐', gradient: ['#2DD4A7', '#4C8DFF'], threshold: 25, earned: false },
  { id: 'b3', label: 'Medio centenar', emoji: '📚', gradient: ['#B57BFF', '#7C5CFF'], threshold: 50, earned: false },
  { id: 'b4', label: '100 puntos', emoji: '💯', gradient: ['#FF8A5C', '#C44FD0'], threshold: 100, earned: false },
]

export const SEED_ALERTS: Alert[] = []
