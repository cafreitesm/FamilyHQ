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
  CategoryMeta,
  TelegramConfig,
  ShoppingItem,
} from './types'
import { MEMBERS, DEFAULT_CATEGORIES, TODAY } from './constants'
import { taskDoneOn } from './recurrence'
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
  dbUpdateTask,
  dbDeleteTask,
  dbInsertEvent,
  dbUpdateEvent,
  dbDeleteEvent,
  dbUpsertMember,
  dbDeleteMember,
  dbUpsertTelegram,
  dbUpdateFamilyName,
  dbEnsureOwner,
  dbUpsertCategory,
  dbDeleteCategory,
  dbUpsertBadge,
  dbDeleteBadge,
  dbUpsertReward,
  dbDeleteReward,
  dbUpsertShopping,
  dbDeleteShopping,
  type Snapshot,
} from './db'

type Status = 'seed' | 'loading' | 'ready' | 'error'

interface State {
  members: Member[]
  tasks: Task[]
  events: CalendarEvent[]
  rewards: Reward[]
  badges: Badge[]
  categories: CategoryMeta[]
  alerts: Alert[]
  telegram: TelegramConfig
  shopping: ShoppingItem[]
  familyName: string
  familyId: string
  currentUserId: string
  status: Status
}

type Action =
  | { type: 'HYDRATE'; snapshot: Snapshot }
  | { type: 'SET_STATUS'; status: Status }
  | { type: 'TOGGLE_TASK'; id: string }
  | { type: 'UPDATE_TASK'; task: Task }
  | { type: 'REMOVE_TASK'; id: string }
  | { type: 'ADD_TASK'; task: Task }
  | { type: 'ADD_EVENT'; event: CalendarEvent }
  | { type: 'UPDATE_EVENT'; event: CalendarEvent }
  | { type: 'REMOVE_EVENT'; id: string }
  | { type: 'ADD_MEMBER'; member: Member }
  | { type: 'UPDATE_MEMBER'; member: Member }
  | { type: 'REMOVE_MEMBER'; id: string }
  | { type: 'SET_TELEGRAM'; patch: Partial<TelegramConfig> }
  | { type: 'SET_FAMILY_NAME'; name: string }
  | { type: 'ADD_CATEGORY'; category: CategoryMeta }
  | { type: 'UPDATE_CATEGORY'; category: CategoryMeta }
  | { type: 'REMOVE_CATEGORY'; id: string }
  | { type: 'ADD_BADGE'; badge: Badge }
  | { type: 'UPDATE_BADGE'; badge: Badge }
  | { type: 'REMOVE_BADGE'; id: string }
  | { type: 'ADD_REWARD'; reward: Reward }
  | { type: 'UPDATE_REWARD'; reward: Reward }
  | { type: 'REMOVE_REWARD'; id: string }
  | { type: 'SET_CURRENT_USER'; id: string }
  | { type: 'UPSERT_SHOPPING'; item: ShoppingItem }
  | { type: 'REMOVE_SHOPPING'; id: string }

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
  categories: DEFAULT_CATEGORIES,
  alerts: SEED_ALERTS,
  telegram: DEFAULT_TELEGRAM,
  shopping: [],
  familyName: 'Mi familia',
  familyId: '',
  currentUserId: MEMBERS[0]?.id ?? '',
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
        badges: s.badges.length ? s.badges : state.badges,
        alerts: s.alerts,
        categories: s.categories.length ? s.categories : state.categories,
        telegram: s.telegram ?? state.telegram,
        shopping: s.shopping,
        familyName: s.familyName,
        familyId: s.familyId,
        status: 'ready',
      }
    }
    case 'SET_STATUS':
      return { ...state, status: action.status }
    case 'TOGGLE_TASK':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) }
    case 'UPDATE_TASK':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.task.id ? action.task : t)) }
    case 'REMOVE_TASK':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) }
    case 'ADD_TASK':
      return { ...state, tasks: [action.task, ...state.tasks] }
    case 'ADD_EVENT':
      return { ...state, events: [...state.events, action.event] }
    case 'UPDATE_EVENT':
      return { ...state, events: state.events.map((e) => (e.id === action.event.id ? action.event : e)) }
    case 'REMOVE_EVENT':
      return { ...state, events: state.events.filter((e) => e.id !== action.id) }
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
    case 'ADD_CATEGORY':
      return { ...state, categories: [...state.categories, action.category] }
    case 'UPDATE_CATEGORY':
      return { ...state, categories: state.categories.map((c) => (c.id === action.category.id ? action.category : c)) }
    case 'REMOVE_CATEGORY':
      return { ...state, categories: state.categories.filter((c) => c.id !== action.id) }
    case 'ADD_BADGE':
      return { ...state, badges: [...state.badges, action.badge] }
    case 'UPDATE_BADGE':
      return { ...state, badges: state.badges.map((b) => (b.id === action.badge.id ? action.badge : b)) }
    case 'REMOVE_BADGE':
      return { ...state, badges: state.badges.filter((b) => b.id !== action.id) }
    case 'ADD_REWARD':
      return { ...state, rewards: [...state.rewards, action.reward] }
    case 'UPDATE_REWARD':
      return { ...state, rewards: state.rewards.map((r) => (r.id === action.reward.id ? action.reward : r)) }
    case 'REMOVE_REWARD':
      return { ...state, rewards: state.rewards.filter((r) => r.id !== action.id) }
    case 'SET_CURRENT_USER':
      return { ...state, currentUserId: action.id }
    case 'UPSERT_SHOPPING':
      return {
        ...state,
        shopping: state.shopping.some((i) => i.id === action.item.id)
          ? state.shopping.map((i) => (i.id === action.item.id ? action.item : i))
          : [...state.shopping, action.item],
      }
    case 'REMOVE_SHOPPING':
      return { ...state, shopping: state.shopping.filter((i) => i.id !== action.id) }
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

/** orden incremental que cabe en int4 (Date.now() en ms lo desborda). */
const nextSort = () => Math.floor(Date.now() / 1000)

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
  /** los puntos se derivan de la categoría, no se pasan aquí */
  addTask: (task: Omit<Task, 'id' | 'done' | 'points'>) => void
  updateTask: (task: Task) => void
  deleteTask: (id: string) => void
  addEvent: (event: Omit<CalendarEvent, 'id'>) => void
  updateEvent: (event: CalendarEvent) => void
  deleteEvent: (id: string) => void
  addMember: (member: Omit<Member, 'id'>) => void
  updateMember: (member: Member) => void
  removeMember: (id: string) => void
  setTelegram: (patch: Partial<TelegramConfig>) => void
  setFamilyName: (name: string) => void
  addCategory: (category: Omit<CategoryMeta, 'id'>) => void
  updateCategory: (category: CategoryMeta) => void
  removeCategory: (id: string) => void
  addBadge: (badge: Omit<Badge, 'id' | 'earned'>) => void
  updateBadge: (badge: Badge) => void
  removeBadge: (id: string) => void
  addReward: (reward: Omit<Reward, 'id'>) => void
  updateReward: (reward: Reward) => void
  removeReward: (id: string) => void
  /** añade a la compra; si ya existía (tachado) lo reactiva y suma times */
  addShopping: (name: string) => void
  /** tacha / destacha un producto */
  toggleShopping: (id: string) => void
  deleteShopping: (id: string) => void
  /** vuelve a cargar el estado desde Supabase */
  refresh: () => void
  setCurrentUser: (id: string) => void
  memberById: (id: string) => Member
  categoryById: (id: string) => CategoryMeta
  currentUser: Member
  isAdmin: boolean
  balance: WeekBalance[]
  pointsByMember: Record<string, number>
  /** suma de los puntos semanales de toda la familia */
  familyPoints: number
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
    const categoryById = (id: string) =>
      state.categories.find((c) => c.id === id) ?? { id, label: id, color: '#B0B5C2', points: 1 }

    const earnedToday: Record<string, number> = {}
    for (const t of state.tasks) {
      if (!taskDoneOn(t, TODAY)) continue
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

    // insignias con 'earned' calculado según los puntos del usuario actual
    const myPoints = pointsByMember[state.currentUserId] ?? 0
    const badges = state.badges
      .slice()
      .sort((a, b) => a.threshold - b.threshold)
      .map((b) => ({ ...b, earned: myPoints >= b.threshold }))

    const familyPoints = Object.values(pointsByMember).reduce((s, p) => s + p, 0)

    return {
      ...state,
      badges,
      online: isSupabaseEnabled,
      memberById,
      categoryById,
      currentUser,
      isAdmin: currentUser.role === 'adulto',
      pointsByMember,
      balance,
      familyPoints,
      toggleTask: (id) => {
        const t = state.tasks.find((x) => x.id === id)
        if (!t) return
        if (t.repeat === 'daily') {
          const has = (t.doneDates ?? []).includes(TODAY)
          const doneDates = has ? (t.doneDates ?? []).filter((d) => d !== TODAY) : [...(t.doneDates ?? []), TODAY]
          dispatch({ type: 'UPDATE_TASK', task: { ...t, doneDates } })
          persist(dbSetTaskDone(id, false, doneDates))
        } else {
          dispatch({ type: 'TOGGLE_TASK', id })
          persist(dbSetTaskDone(id, !t.done))
        }
      },
      addTask: (task) => {
        const points = categoryById(task.category).points
        const full: Task = { ...task, points, id: newId('t'), done: false, doneDates: task.repeat === 'daily' ? [] : undefined }
        dispatch({ type: 'ADD_TASK', task: full })
        persist(dbInsertTask(full))
        const who = full.assignees.map((id) => memberById(id).name).filter((n) => n !== '—').join(', ')
        showBrowserNotification('Nueva tarea', who ? `${full.title} · ${who}` : full.title)
        if (state.telegram.connected && state.telegram.notify.tasks)
          notifyTelegram(`📋 <b>Nueva tarea</b>: ${full.title}${who ? ` · ${who}` : ''} (${full.points} pts)`)
      },
      updateTask: (task) => {
        const points = categoryById(task.category).points
        const full: Task = { ...task, points }
        dispatch({ type: 'UPDATE_TASK', task: full })
        persist(dbUpdateTask(full))
      },
      deleteTask: (id) => {
        dispatch({ type: 'REMOVE_TASK', id })
        persist(dbDeleteTask(id))
      },
      addEvent: (event) => {
        const full: CalendarEvent = { ...event, id: newId('e') }
        dispatch({ type: 'ADD_EVENT', event: full })
        persist(dbInsertEvent(full))
        showBrowserNotification('Nuevo evento', `${full.title} · ${full.date}${full.time ? ` ${full.time}` : ''}`)
        if (state.telegram.connected && state.telegram.notify.events)
          notifyTelegram(`📅 <b>Evento</b>: ${full.title} · ${full.date}${full.time ? ` ${full.time}` : ''}`)
      },
      updateEvent: (event) => {
        dispatch({ type: 'UPDATE_EVENT', event })
        persist(dbUpdateEvent(event))
      },
      deleteEvent: (id) => {
        dispatch({ type: 'REMOVE_EVENT', id })
        persist(dbDeleteEvent(id))
      },
      addMember: (member) => {
        const full: Member = { ...member, id: newId('m') }
        dispatch({ type: 'ADD_MEMBER', member: full })
        persist(dbUpsertMember(full, nextSort()))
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
      addCategory: (category) => {
        const full: CategoryMeta = { ...category, id: newId('c') }
        dispatch({ type: 'ADD_CATEGORY', category: full })
        persist(dbUpsertCategory(full, nextSort()))
      },
      updateCategory: (category) => {
        dispatch({ type: 'UPDATE_CATEGORY', category })
        persist(dbUpsertCategory(category))
      },
      removeCategory: (id) => {
        dispatch({ type: 'REMOVE_CATEGORY', id })
        persist(dbDeleteCategory(id))
      },
      addBadge: (badge) => {
        const full: Badge = { ...badge, id: newId('b'), earned: false }
        dispatch({ type: 'ADD_BADGE', badge: full })
        persist(dbUpsertBadge(full, nextSort()))
      },
      updateBadge: (badge) => {
        dispatch({ type: 'UPDATE_BADGE', badge })
        persist(dbUpsertBadge(badge))
      },
      removeBadge: (id) => {
        dispatch({ type: 'REMOVE_BADGE', id })
        persist(dbDeleteBadge(id))
      },
      addReward: (reward) => {
        const full: Reward = { ...reward, id: newId('r') }
        dispatch({ type: 'ADD_REWARD', reward: full })
        persist(dbUpsertReward(full))
      },
      updateReward: (reward) => {
        dispatch({ type: 'UPDATE_REWARD', reward })
        persist(dbUpsertReward(reward))
      },
      removeReward: (id) => {
        dispatch({ type: 'REMOVE_REWARD', id })
        persist(dbDeleteReward(id))
      },
      addShopping: (name) => {
        const clean = name.trim()
        if (!clean) return
        const prev = state.shopping.find((i) => i.name.toLowerCase() === clean.toLowerCase())
        if (prev && !prev.done) return
        const item: ShoppingItem = prev
          ? { ...prev, done: false, times: prev.times + 1 }
          : { id: newId('s'), name: clean, done: false, times: 1 }
        dispatch({ type: 'UPSERT_SHOPPING', item })
        persist(dbUpsertShopping(item))
      },
      toggleShopping: (id) => {
        const prev = state.shopping.find((i) => i.id === id)
        if (!prev) return
        const item: ShoppingItem = { ...prev, done: !prev.done, times: prev.done ? prev.times + 1 : prev.times }
        dispatch({ type: 'UPSERT_SHOPPING', item })
        persist(dbUpsertShopping(item))
      },
      deleteShopping: (id) => {
        dispatch({ type: 'REMOVE_SHOPPING', id })
        persist(dbDeleteShopping(id))
      },
      refresh: () => {
        if (!isSupabaseEnabled) return
        fetchSnapshot()
          .then((snapshot) => dispatch({ type: 'HYDRATE', snapshot }))
          .catch((e) => console.error('[FamilyHQ] no se pudo refrescar:', e))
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
