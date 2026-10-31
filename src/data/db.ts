import { supabase } from './supabase'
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

export interface Snapshot {
  members: Member[]
  tasks: Task[]
  events: CalendarEvent[]
  rewards: Reward[]
  badges: Badge[]
  categories: CategoryMeta[]
  alerts: Alert[]
  telegram: TelegramConfig | null
  shopping: ShoppingItem[]
  familyName: string
  familyId: string
}

const DEFAULT_NOTIFY: TelegramConfig['notify'] = {
  events: true, tasks: true, overdue: true, dailySummary: true, weeklySummary: false,
}

/** id de la familia del usuario actual (puede diferir de su uid si se unió a otra).
 *  Se lee de household_users (RLS permite ver la propia membresía) — sin depender
 *  de permisos especiales sobre la función current_household(). */
let _household: string | null = null
async function householdId(): Promise<string> {
  if (_household) return _household
  // limit(1) en vez de maybeSingle: tolera membresías duplicadas sin lanzar error.
  const { data, error } = await supabase!
    .from('household_users')
    .select('household_id')
    .limit(1)
  if (error) throw error
  const id = data?.[0]?.household_id
  if (!id) throw new Error('El usuario no pertenece a ninguna familia')
  _household = id as string
  return _household
}

/** Limpia la familia cacheada (al cerrar sesión / cambiar de usuario). */
export function resetHouseholdCache() {
  _household = null
}

/** Load the full state from Supabase. Throws if any query fails. */
export async function fetchSnapshot(): Promise<Snapshot> {
  if (!supabase) throw new Error('Supabase not configured')

  const [members, tasks, events, rewards, badges, categories, alerts, integ, household, shopping] = await Promise.all([
    supabase.from('members').select('*').order('sort'),
    supabase.from('tasks').select('*').order('created_at'),
    supabase.from('events').select('*').order('date').order('time'),
    supabase.from('rewards').select('*'),
    supabase.from('badges').select('*').order('sort'),
    supabase.from('categories').select('*').order('sort'),
    supabase.from('alerts').select('*'),
    supabase.from('integrations').select('*').eq('id', 'telegram').limit(1),
    supabase.from('households').select('id,name').limit(1),
    supabase.from('shopping_items').select('*').order('updated_at'),
  ])

  const err = members.error || tasks.error || events.error || rewards.error || badges.error || categories.error || alerts.error || integ.error || household.error
  if (err) throw err

  // ID de la familia: de households, o del household_id de cualquier fila cargada,
  // o vía current_household() (cada fuente es independiente del RLS de households).
  const householdRow = household.data?.[0]
  const integRow = integ.data?.[0]
  let familyId: string = householdRow?.id ?? members.data?.[0]?.household_id ?? tasks.data?.[0]?.household_id ?? ''
  if (!familyId) { try { familyId = await householdId() } catch { /* sin familia */ } }

  return {
    members: (members.data ?? []).map((m): Member => ({
      id: m.id, name: m.name, initials: m.initials, color: m.color, role: m.role,
      age: m.age ?? undefined, photo: m.photo ?? undefined,
    })),
    tasks: (tasks.data ?? []).map((t): Task => ({
      id: t.id, title: t.title, category: t.category, points: t.points,
      assignees: t.assignees ?? [], done: t.done, date: t.date, time: t.time ?? undefined,
      repeat: t.repeat === 'daily' ? 'daily' : undefined, repeatDays: t.repeat_days ?? [],
      doneDates: t.done_dates ?? [],
    })),
    events: (events.data ?? []).map((e): CalendarEvent => ({
      id: e.id, title: e.title, category: e.category, date: e.date, time: e.time ?? undefined,
      allDay: e.all_day ?? undefined, assignees: e.assignees ?? [], detail: e.detail ?? undefined,
      repeatDays: e.repeat_days ?? [],
    })),
    rewards: (rewards.data ?? []).map((r): Reward => ({
      id: r.id, label: r.label, detail: r.detail, emoji: r.emoji, cost: r.cost,
      scope: r.scope === 'miembro' ? 'miembro' : 'familia',
    })),
    badges: (badges.data ?? []).map((b): Badge => ({
      id: b.id, label: b.label, emoji: b.emoji,
      gradient: [b.gradient?.[0] ?? '#E1E3EB', b.gradient?.[1] ?? '#E1E3EB'],
      threshold: b.threshold ?? 0, earned: false,
    })),
    categories: (categories.data ?? []).map((c): CategoryMeta => ({
      id: c.id, label: c.label, color: c.color, points: c.points ?? 1,
    })),
    alerts: (alerts.data ?? []).map((a): Alert => ({ id: a.id, title: a.title, detail: a.detail })),
    // tolerante: si aún no se ejecutó supabase/shopping.sql, la lista queda vacía
    shopping: shopping.error ? [] : (shopping.data ?? []).map((i): ShoppingItem => ({
      id: i.id, name: i.name, done: i.done, times: i.times ?? 1,
    })),
    familyName: householdRow?.name ?? 'Mi familia',
    familyId,
    telegram: integRow
      ? {
          connected: integRow.connected,
          botToken: integRow.bot_token ?? '',
          chatId: integRow.chat_id ?? '',
          notify: { ...DEFAULT_NOTIFY, ...(integRow.notify ?? {}) },
        }
      : null,
  }
}

// ---------- Writes (no-op when Supabase is disabled) ----------

export async function dbInsertTask(t: Task) {
  if (!supabase) return
  const { error } = await supabase.from('tasks').insert({
    id: t.id, title: t.title, category: t.category, points: t.points,
    assignees: t.assignees, done: t.done, date: t.date, time: t.time ?? null,
    repeat: t.repeat ?? null, repeat_days: t.repeatDays ?? [], done_dates: t.doneDates ?? [],
  })
  if (error) throw error
}

export async function dbSetTaskDone(id: string, done: boolean, doneDates?: string[]) {
  if (!supabase) return
  const patch: Record<string, unknown> = { done }
  if (doneDates) patch.done_dates = doneDates
  const { error } = await supabase.from('tasks').update(patch).eq('id', id)
  if (error) throw error
}

export async function dbUpdateTask(t: Task) {
  if (!supabase) return
  const { error } = await supabase.from('tasks').update({
    title: t.title, category: t.category, points: t.points, assignees: t.assignees,
    date: t.date, time: t.time ?? null, repeat: t.repeat ?? null, repeat_days: t.repeatDays ?? [],
  }).eq('id', t.id)
  if (error) throw error
}

export async function dbDeleteTask(id: string) {
  if (!supabase) return
  const { error } = await supabase.from('tasks').delete().eq('id', id)
  if (error) throw error
}

export async function dbInsertEvent(e: CalendarEvent) {
  if (!supabase) return
  const { error } = await supabase.from('events').insert({
    id: e.id, title: e.title, category: e.category, date: e.date, time: e.time ?? null,
    all_day: e.allDay ?? false, assignees: e.assignees, detail: e.detail ?? null,
    repeat_days: e.repeatDays ?? [],
  })
  if (error) throw error
}

export async function dbUpdateEvent(e: CalendarEvent) {
  if (!supabase) return
  const { error } = await supabase.from('events').update({
    title: e.title, category: e.category, date: e.date, time: e.time ?? null,
    all_day: e.allDay ?? false, assignees: e.assignees, detail: e.detail ?? null,
    repeat_days: e.repeatDays ?? [],
  }).eq('id', e.id)
  if (error) throw error
}

export async function dbDeleteEvent(id: string) {
  if (!supabase) return
  const { error } = await supabase.from('events').delete().eq('id', id)
  if (error) throw error
}

export async function dbUpsertMember(m: Member, sort?: number) {
  if (!supabase) return
  const row: Record<string, unknown> = {
    household_id: await householdId(),
    id: m.id, name: m.name, initials: m.initials, color: m.color, role: m.role,
    age: m.age ?? null, photo: m.photo ?? null,
  }
  if (sort != null) row.sort = sort
  const { error } = await supabase.from('members').upsert(row, { onConflict: 'household_id,id' })
  if (error) throw error
}

export async function dbDeleteMember(id: string) {
  if (!supabase) return
  const { error } = await supabase.from('members').delete().eq('id', id)
  if (error) throw error
  // Si el miembro era un usuario real, quítale también la membresía (lo expulsa).
  await supabase.from('household_users').delete().eq('user_id', id)
}

export async function dbUpsertCategory(c: CategoryMeta, sort?: number) {
  if (!supabase) return
  const row: Record<string, unknown> = {
    household_id: await householdId(),
    id: c.id, label: c.label, color: c.color, points: c.points,
  }
  if (sort != null) row.sort = sort
  const { error } = await supabase.from('categories').upsert(row, { onConflict: 'household_id,id' })
  if (error) throw error
}

export async function dbDeleteCategory(id: string) {
  if (!supabase) return
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) throw error
}

export async function dbUpsertBadge(b: Badge, sort?: number) {
  if (!supabase) return
  const row: Record<string, unknown> = {
    household_id: await householdId(),
    id: b.id, label: b.label, emoji: b.emoji, gradient: b.gradient, threshold: b.threshold,
  }
  if (sort != null) row.sort = sort
  const { error } = await supabase.from('badges').upsert(row, { onConflict: 'household_id,id' })
  if (error) throw error
}

export async function dbDeleteBadge(id: string) {
  if (!supabase) return
  const { error } = await supabase.from('badges').delete().eq('id', id)
  if (error) throw error
}

export async function dbUpsertReward(r: Reward) {
  if (!supabase) return
  const { error } = await supabase.from('rewards').upsert(
    { household_id: await householdId(), id: r.id, label: r.label, detail: r.detail, emoji: r.emoji, cost: r.cost, scope: r.scope },
    { onConflict: 'household_id,id' },
  )
  if (error) throw error
}

export async function dbDeleteReward(id: string) {
  if (!supabase) return
  const { error } = await supabase.from('rewards').delete().eq('id', id)
  if (error) throw error
}

export async function dbUpdateFamilyName(name: string) {
  if (!supabase) return
  const { error } = await supabase.from('households').upsert(
    { id: await householdId(), name },
    { onConflict: 'id' },
  )
  if (error) throw error
}

/** Asegura que exista el perfil del dueño (cuentas creadas antes del trigger). */
export async function dbEnsureOwner(m: Member) {
  if (!supabase) return
  const hid = await householdId()
  const { error } = await supabase.from('members').upsert(
    { household_id: hid, id: hid, name: m.name, initials: m.initials, color: m.color, role: m.role, sort: 0 },
    { onConflict: 'household_id,id', ignoreDuplicates: true },
  )
  if (error) throw error
}

export async function dbUpsertTelegram(t: TelegramConfig) {
  if (!supabase) return
  const { error } = await supabase.from('integrations').upsert({
    household_id: await householdId(),
    id: 'telegram', connected: t.connected, bot_token: t.botToken, chat_id: t.chatId, notify: t.notify,
  }, { onConflict: 'household_id,id' })
  if (error) throw error
}

export async function dbUpsertShopping(i: ShoppingItem) {
  if (!supabase) return
  const { error } = await supabase.from('shopping_items').upsert(
    { household_id: await householdId(), id: i.id, name: i.name, done: i.done, times: i.times, updated_at: new Date().toISOString() },
    { onConflict: 'household_id,id' },
  )
  if (error) throw error
}

export async function dbDeleteShopping(id: string) {
  if (!supabase) return
  const { error } = await supabase.from('shopping_items').delete().eq('id', id)
  if (error) throw error
}
