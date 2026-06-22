export type Role = 'adulto' | 'nino' | 'invitado'

export interface Member {
  id: string
  name: string
  initials: string
  color: string
  role: Role
  age?: number
  /** foto de perfil (data URL base64) */
  photo?: string
}

/** id de categoría (libre: las categorías son editables por el usuario). */
export type Category = string

export interface CategoryMeta {
  id: Category
  label: string
  color: string
  /** puntos que otorga una tarea de esta categoría */
  points: number
}

export interface Task {
  id: string
  title: string
  category: Category
  points: number
  /** member ids responsible */
  assignees: string[]
  done: boolean
  /** ISO date (yyyy-mm-dd) the task is due */
  date: string
  /** optional HH:mm */
  time?: string
}

export interface CalendarEvent {
  id: string
  title: string
  category: Category
  /** ISO date (yyyy-mm-dd) */
  date: string
  time?: string
  allDay?: boolean
  assignees: string[]
  detail?: string
}

/** A quién aplica la recompensa: a los puntos de toda la familia o de cada miembro. */
export type RewardScope = 'familia' | 'miembro'

export interface Reward {
  id: string
  label: string
  detail: string
  emoji: string
  /** puntos (semanales) necesarios para canjearla */
  cost: number
  scope: RewardScope
}

export interface Badge {
  id: string
  label: string
  emoji: string
  gradient: [string, string]
  /** puntos necesarios para desbloquearla (ponderación) */
  threshold: number
  /** calculado por miembro: puntos del miembro ≥ threshold */
  earned: boolean
}

export interface Alert {
  id: string
  title: string
  detail: string
}

export interface TelegramConfig {
  connected: boolean
  botToken: string
  chatId: string
  notify: {
    events: boolean
    tasks: boolean
    overdue: boolean
    dailySummary: boolean
    weeklySummary: boolean
  }
}
