import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import type {
  Task,
  CalendarEvent,
  Reward,
  Badge,
  Alert,
  Member,
  TelegramConfig,
} from './types'
import { MEMBERS } from './constants'
import {
  SEED_TASKS,
  SEED_EVENTS,
  SEED_REWARDS,
  SEED_BADGES,
  SEED_ALERTS,
  WEEK_BASE_POINTS,
} from './seed'
import { isSupabaseEnabled } from './supabase'
import { useAuth } from './auth'
import { notifyTelegram } from './telegram'
import { showBrowserNotification } from '../ui/notifications'
import {
  fetchSnapshot,
  dbInsertTask,
  dbSetTaskDone,
  dbInsertEvent,
  dbUpsertMember,
  dbDeleteMember,
  dbUpsertTelegram,
  dbUpdateFamilyName,
  dbEnsureOwner,
  type Snapshot,
} from './db'

type Status = 'seed' | 'loading' | 'ready' | 'error'

interface State {
  members: Member[]
  tasks: Task[]
  events: CalendarEvent[]
  rewards: Reward[]
  badges: Badge[]
  alerts: Alert[]
  telegram: TelegramConfig
  familyName: string
  currentUserId: string
  status: Status
}

type Action =
  | { type: 'HYDRATE'; snapshot: Snapshot }
  | { type: 'SET_STATUS'; status: Status }
  | { type: 'TOGGLE_TASK'; id: string }
  | { type: 'ADD_TASK'; task: Task }
  | { type: 'ADD_EVENT'; event: CalendarEvent }
  | { type: 'ADD_MEMBER'; member: Member }
  | { type: 'UPDATE_MEMBER'; member: Member }
  | { type: 'REMOVE_MEMBER'; id: string }
  | { type: 'SET_TELEGRAM'; patch: Partial<TelegramConfig> }
  | { type: 'SET_FAMILY_NAME'; name: string }
  | { type: 'SET_CURRENT_USER'; id: string }

const DEFAULT_TELEGRAM: TelegramConfig = {
  connected: false,
  botToken: '',
  chatId: '',
  notify: { events: true, tasks: true, overdue: true, dailySummary: true, weeklySummary: false },
}

const initialState: State = {
  members: MEMBERS,
  tasks: SEED_TASKS,
  events: SEED_EVENTS,
  rewards: SEED_REWARDS,
  badges: SEED_BADGES,
  alerts: SEED_ALERTS,
  telegram: DEFAULT_TELEGRAM,
  familyName: 'Mi familia',
  currentUserId: 'karina',
  status: isSupabaseEnabled ? 'loading' : 'seed',
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'HYDRATE': {
      const s = action.snapshot
      return {
        ...state,
        members: s.members,
        tasks: s.tasks,
        events: s.events,
        rewards: s.rewards,
        badges: s.badges,
        alerts: s.alerts,
        telegram: s.telegram ?? state.telegram,
        familyName: s.familyName,
        status: 'ready',
      }
    }
    case 'SET_STATUS':
      return { ...state, status: action.status }
    case 'TOGGLE_TASK':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) }
    case 'ADD_TASK':
      return { ...state, tasks: [action.task, ...state.tasks] }
    case 'ADD_EVENT':
      return { ...state, events: [...state.events, action.event] }
    case 'ADD_MEMBER':
      return { ...state, members: [...state.members, action.member] }
    case 'UPDATE_MEMBER':
      return { ...state, members: state.members.map((m) => (m.id === action.member.id ? action.member : m)) }
    case 'REMOVE_MEMBER':
      return { ...state, members: state.members.filter((m) => m.id !== action.id) }
    case 'SET_TELEGRAM':
      return { ...state, telegram: { ...state.telegram, ...action.patch } }
    case 'SET_FAMILY_NAME':
      return { ...state, familyName: action.name }
    case 'SET_CURRENT_USER':
      return { ...state, currentUserId: action.id }
    default:
      return state
  }
}

export interface WeekBalance {
  memberId: string
  points: number
  ratio: number
}

const PLACEHOLDER: Member = { id: '?', name: '—', initials: '?', color: '#B0B5C2', role: 'invitado' }
const newId = (p: string) =>
  (globalThis.crypto?.randomUUID?.() ? `${p}_${crypto.randomUUID()}` : `${p}${Date.now()}`)

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  const s = parts[0] ?? ''
  return (s[0]?.toUpperCase() ?? '?') + (s[1]?.toLowerCase() ?? '')
}

const persist = (p: Promise<unknown>) =>
  p.catch((e) => console.error('[FamilyHQ] persistencia falló:', e))

interface StoreValue extends State {
  online: boolean
  toggleTask: (id: string) => void
  addTask: (task: Omit<Task, 'id' | 'done'>) => void
  addEvent: (event: Omit<CalendarEvent, 'id'>) => void
  addMember: (member: Omit<Member, 'id'>) => void
  updateMember: (member: Member) => void
  removeMember: (id: string) => void
  setTelegram: (patch: Partial<TelegramConfig>) => void
  setFamilyName: (name: string) => void
  setCurrentUser: (id: string) => void
  memberById: (id: string) => Member
  currentUser: Member
  isAdmin: boolean
  balance: WeekBalance[]
  pointsByMember: Record<string, number>
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const { user } = useAuth()

  useEffect(() => {
    if (!isSupabaseEnabled || !user) return
    let alive = true
    dispatch({ type: 'SET_CURRENT_USER', id: user.id })
    fetchSnapshot()
      .then((snapshot) => {
        if (!alive) return
        dispatch({ type: 'HYDRATE', snapshot })
        // Cuentas creadas antes del trigger: garantiza el perfil del dueño.
        if (!snapshot.members.some((m) => m.id === user.id)) {
          const name = (user.user_metadata?.full_name as string) || user.email?.split('@')[0] || 'Yo'
          const owner: Member = { id: user.id, name, initials: initialsFrom(name), color: '#7C5CFF', role: 'adulto' }
          dispatch({ type: 'ADD_MEMBER', member: owner })
          persist(dbEnsureOwner(owner))
        }
      })
      .catch((e) => {
        console.error('[FamilyHQ] no se pudo cargar desde Supabase:', e)
        if (alive) dispatch({ type: 'SET_STATUS', status: 'error' })
      })
    return () => {
      alive = false
    }
  }, [user])

  const value = useMemo<StoreValue>(() => {
    const memberById = (id: string) => state.members.find((m) => m.id === id) ?? PLACEHOLDER

    const earnedToday: Record<string, number> = {}
    for (const t of state.tasks) {
      if (!t.done) continue
      const share = t.points / Math.max(t.assignees.length, 1)
      for (const a of t.assignees) earnedToday[a] = (earnedToday[a] ?? 0) + share
    }

    const pointsByMember: Record<string, number> = {}
    for (const m of state.members) {
      pointsByMember[m.id] = Math.round((WEEK_BASE_POINTS[m.id] ?? 0) + (earnedToday[m.id] ?? 0))
    }

    const max = Math.max(1, ...Object.values(pointsByMember))
    const balance: WeekBalance[] = state.members
      .map((m) => ({ memberId: m.id, points: pointsByMember[m.id], ratio: pointsByMember[m.id] / max }))
      .sort((a, b) => b.points - a.points)

    const currentUser = memberById(state.currentUserId)

    return {
      ...state,
      online: isSupabaseEnabled,
      memberById,
      currentUser,
      isAdmin: currentUser.role === 'adulto',
      pointsByMember,
      balance,
      toggleTask: (id) => {
        const next = !state.tasks.find((t) => t.id === id)?.done
        dispatch({ type: 'TOGGLE_TASK', id })
        persist(dbSetTaskDone(id, next))
      },
      addTask: (task) => {
        const full: Task = { ...task, id: newId('t'), done: false }
        dispatch({ type: 'ADD_TASK', task: full })
        persist(dbInsertTask(full))
        const who = full.assignees.map((id) => memberById(id).name).filter((n) => n !== '—').join(', ')
        showBrowserNotification('Nueva tarea', who ? `${full.title} · ${who}` : full.title)
        if (state.telegram.connected && state.telegram.notify.tasks)
          notifyTelegram(`📋 <b>Nueva tarea</b>: ${full.title}${who ? ` · ${who}` : ''} (${full.points} pts)`)
      },
      addEvent: (event) => {
        const full: CalendarEvent = { ...event, id: newId('e') }
        dispatch({ type: 'ADD_EVENT', event: full })
        persist(dbInsertEvent(full))
        showBrowserNotification('Nuevo evento', `${full.title} · ${full.date}${full.time ? ` ${full.time}` : ''}`)
        if (state.telegram.connected && state.telegram.notify.events)
          notifyTelegram(`📅 <b>Evento</b>: ${full.title} · ${full.date}${full.time ? ` ${full.time}` : ''}`)
      },
      addMember: (member) => {
        const full: Member = { ...member, id: newId('m') }
        dispatch({ type: 'ADD_MEMBER', member: full })
        persist(dbUpsertMember(full, Date.now()))
      },
      updateMember: (member) => {
        dispatch({ type: 'UPDATE_MEMBER', member })
        persist(dbUpsertMember(member))
      },
      removeMember: (id) => {
        dispatch({ type: 'REMOVE_MEMBER', id })
        persist(dbDeleteMember(id))
      },
      setTelegram: (patch) => {
        const next = { ...state.telegram, ...patch }
        dispatch({ type: 'SET_TELEGRAM', patch })
        persist(dbUpsertTelegram(next))
      },
      setFamilyName: (name) => {
        dispatch({ type: 'SET_FAMILY_NAME', name })
        persist(dbUpdateFamilyName(name))
      },
      setCurrentUser: (id) => dispatch({ type: 'SET_CURRENT_USER', id }),
    }
  }, [state])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
