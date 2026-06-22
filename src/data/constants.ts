import type { Member, CategoryMeta, Category } from './types'

/** Family — Adolfo & Karina (adultos), Antonella & Alessandro (niños) */
export const MEMBERS: Member[] = [
  { id: 'adolfo', name: 'Adolfo', initials: 'Ad', color: '#4C8DFF', role: 'adulto' },
  { id: 'karina', name: 'Karina', initials: 'Ka', color: '#FF5C8A', role: 'adulto' },
  { id: 'antonella', name: 'Antonella', initials: 'An', color: '#B57BFF', role: 'nino', age: 9 },
  { id: 'alessandro', name: 'Alessandro', initials: 'Al', color: '#2DD4A7', role: 'nino', age: 7 },
]

export const CATEGORIES: Record<Category, CategoryMeta> = {
  colegio: { id: 'colegio', label: 'Colegio', color: '#F4A23B', points: 2 },
  salud: { id: 'salud', label: 'Salud', color: '#FF5A5A', points: 2 },
  hogar: { id: 'hogar', label: 'Hogar', color: '#2DD4A7', points: 2 },
  cumpleanos: { id: 'cumpleanos', label: 'Cumpleaños', color: '#E879F9', points: 1 },
  actividad: { id: 'actividad', label: 'Actividad', color: '#4C8DFF', points: 1 },
}

/** Categorías por defecto (para modo local y siembra de nuevos hogares). */
export const DEFAULT_CATEGORIES: CategoryMeta[] = Object.values(CATEGORIES)

export const memberById = (id: string): Member =>
  MEMBERS.find((m) => m.id === id) ?? MEMBERS[0]

/** Fecha de hoy en ISO local (YYYY-MM-DD). */
export const todayISO = (): string => new Date().toLocaleDateString('en-CA')

/** Hoy (se evalúa al cargar el módulo). */
export const TODAY = todayISO()
