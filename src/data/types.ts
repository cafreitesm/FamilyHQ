export type Role = 'adulto' | 'nino' | 'invitado'

export interface Member {
  id: string
  name: string
  initials: string
  color: string
  role: Role
  age?: number
}

export type Category = 'colegio' | 'salud' | 'hogar' | 'cumpleanos' | 'actividad'

export interface CategoryMeta {
  id: Category
  label: string
  color: string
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

export interface Reward {
  id: string
  label: string
  detail: string
  emoji: string
  cost: number
}

export interface Badge {
  id: string
  label: string
  emoji: string
  gradient: [string, string]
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
