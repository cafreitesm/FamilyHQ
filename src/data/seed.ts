import type { Task, CalendarEvent, Reward, Badge, Alert } from './types'

export const SEED_TASKS: Task[] = [
  { id: 't1', title: 'Limpiar cocina', category: 'hogar', points: 4, assignees: ['karina'], done: false, date: '2025-06-13', time: '18:00' },
  { id: 't2', title: 'Poner la lavadora', category: 'hogar', points: 2, assignees: ['adolfo'], done: false, date: '2025-06-13' },
  { id: 't3', title: 'Hacer los deberes', category: 'colegio', points: 2, assignees: ['antonella'], done: false, date: '2025-06-13', time: '17:00' },
  { id: 't4', title: 'Ordenar habitación', category: 'hogar', points: 1, assignees: ['alessandro'], done: false, date: '2025-06-13' },
  { id: 't5', title: 'Sacar la basura', category: 'hogar', points: 1, assignees: ['adolfo'], done: false, date: '2025-06-13', time: '20:00' },
  // already completed today
  { id: 't6', title: 'Preparar desayuno', category: 'hogar', points: 3, assignees: ['karina'], done: true, date: '2025-06-13', time: '08:00' },
  { id: 't7', title: 'Pasear al perro', category: 'hogar', points: 2, assignees: ['alessandro'], done: true, date: '2025-06-13', time: '09:00' },
  { id: 't8', title: 'Tender la ropa', category: 'hogar', points: 2, assignees: ['adolfo'], done: true, date: '2025-06-13' },
]

/** points already banked this week from previous days (so totals match the design) */
export const WEEK_BASE_POINTS: Record<string, number> = {
  karina: 35,
  adolfo: 30,
  antonella: 21,
  alessandro: 16,
}

export const SEED_EVENTS: CalendarEvent[] = [
  { id: 'e1', title: 'Cole — entrada', category: 'colegio', date: '2025-06-13', time: '08:00', assignees: ['antonella', 'alessandro'], detail: 'Colegio · School' },
  { id: 'e2', title: 'Reunión de trabajo', category: 'actividad', date: '2025-06-13', time: '09:30', assignees: ['adolfo'], detail: '09:30–10:30' },
  { id: 'e3', title: 'Comida en familia', category: 'hogar', date: '2025-06-13', time: '13:00', assignees: ['adolfo', 'karina', 'antonella', 'alessandro'], detail: 'Hogar · Todos' },
  { id: 'e4', title: 'Pediatra — Antonella', category: 'salud', date: '2025-06-13', time: '16:30', assignees: ['antonella', 'karina'], detail: 'Salud · Centro médico' },
  { id: 'e5', title: 'Fútbol — Alessandro', category: 'actividad', date: '2025-06-13', time: '18:00', assignees: ['alessandro'], detail: 'Actividad · Polideportivo' },
  { id: 'e6', title: 'Cumpleaños de la abuela', category: 'cumpleanos', date: '2025-06-14', time: '17:00', assignees: [], detail: 'Cumpleaños' },
  { id: 'e7', title: 'Dentista — Adolfo', category: 'salud', date: '2025-06-16', time: '09:00', assignees: ['adolfo'], detail: 'Salud' },
  { id: 'e8', title: 'Excursión del colegio', category: 'colegio', date: '2025-06-18', allDay: true, assignees: ['antonella', 'alessandro'], detail: 'Todo el día' },
]

export const SEED_REWARDS: Reward[] = [
  { id: 'r1', label: 'Noche de peli', detail: 'Eliges la película del viernes', emoji: '🎬', cost: 50 },
  { id: 'r2', label: 'Elegir la cena', detail: 'Tú decides el menú', emoji: '🍕', cost: 30 },
]

export const SEED_BADGES: Badge[] = [
  { id: 'b1', label: 'Racha 7 días', emoji: '🔥', gradient: ['#F4A23B', '#FF5C8A'], earned: true },
  { id: 'b2', label: 'Madrugadora', emoji: '⭐', gradient: ['#2DD4A7', '#4C8DFF'], earned: true },
  { id: 'b3', label: 'Deberes pro', emoji: '📚', gradient: ['#B57BFF', '#7C5CFF'], earned: true },
  { id: 'b4', label: 'Chef junior', emoji: '👨‍🍳', gradient: ['#E1E3EB', '#E1E3EB'], earned: false },
  { id: 'b5', label: '100 puntos', emoji: '💯', gradient: ['#E1E3EB', '#E1E3EB'], earned: false },
  { id: 'b6', label: 'Súper ayudante', emoji: '🦸', gradient: ['#E1E3EB', '#E1E3EB'], earned: false },
]

export const SEED_ALERTS: Alert[] = [
  { id: 'a1', title: 'Renovar pasaporte de Antonella', detail: 'Aviso importante · vence en 5 días' },
]
