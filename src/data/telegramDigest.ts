import type { Task, CalendarEvent, CategoryMeta, TelegramConfig } from './types'
import { TODAY } from './constants'
import { taskOccursOn, taskDoneOn, eventOccursOn, upcomingOccurrences } from './recurrence'

const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const fmtDate = (iso: string) => {
  const d = new Date(iso + 'T00:00:00')
  return `${DOW[d.getDay()]} ${d.getDate()}`
}

export interface DigestData {
  notify: TelegramConfig['notify']
  tasks: Task[]
  events: CalendarEvent[]
  balance: { memberId: string; points: number }[]
  memberName: (id: string) => string
  categoryById: (id: string) => CategoryMeta
  familyName: string
}

function eventsMsg(d: DigestData): string {
  const up = upcomingOccurrences(d.events, TODAY, 6)
  if (!up.length) return '📅 <b>Próximos eventos</b>\n• Nada próximamente'
  return '📅 <b>Próximos eventos</b>\n' + up.map(({ event: e, date }) =>
    `• ${fmtDate(date)} ${e.allDay ? '' : (e.time ?? '')} — ${e.title}`.replace(/\s+—/, ' —')).join('\n')
}

function tasksMsg(d: DigestData): string {
  const today = d.tasks.filter((t) => taskOccursOn(t, TODAY) && !taskDoneOn(t, TODAY))
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  if (!today.length) return '📋 <b>Tareas de hoy</b>\n• ¡Todo hecho! 🎉'
  return '📋 <b>Tareas de hoy</b>\n' + today.map((t) => {
    const who = t.assignees.map(d.memberName).filter(Boolean).join(', ')
    return `• ${t.title}${t.time ? ' · ' + t.time : ''} (${t.points} pts)${who ? ' — ' + who : ''}`
  }).join('\n')
}

function overdueMsg(d: DigestData): string {
  const over = d.tasks.filter((t) => !t.repeat && !t.done && t.date < TODAY)
    .sort((a, b) => a.date.localeCompare(b.date))
  if (!over.length) return '⏰ <b>Tareas vencidas</b>\n• Ninguna 👍'
  return '⏰ <b>Tareas vencidas</b>\n' + over.map((t) => {
    const who = t.assignees.map(d.memberName).filter(Boolean).join(', ')
    return `• ${t.title} · venció ${fmtDate(t.date)}${who ? ' — ' + who : ''}`
  }).join('\n')
}

function dailyMsg(d: DigestData): string {
  const events = d.events.filter((e) => eventOccursOn(e, TODAY))
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  const todayTasks = d.tasks.filter((t) => taskOccursOn(t, TODAY))
  const pend = todayTasks.filter((t) => !taskDoneOn(t, TODAY))
  const done = todayTasks.filter((t) => taskDoneOn(t, TODAY))
  const lines = [`🏠 <b>${d.familyName} · resumen de hoy</b>`, '']
  lines.push(`📅 Eventos (${events.length})`)
  lines.push(events.length ? events.map((e) => `• ${e.allDay ? 'Todo el día' : (e.time ?? '')} ${e.title}`).join('\n') : '• Nada en la agenda')
  lines.push('', `📋 Tareas pendientes (${pend.length})`)
  lines.push(pend.length ? pend.map((t) => `• ${t.title}${t.time ? ' · ' + t.time : ''}`).join('\n') : '• ¡Todo hecho! 🎉')
  if (done.length) lines.push('', `✅ Completadas hoy: ${done.length}`)
  return lines.join('\n')
}

function weeklyMsg(d: DigestData): string {
  const ranking = [...d.balance].sort((a, b) => b.points - a.points)
  const total = ranking.reduce((s, b) => s + b.points, 0)
  const lines = [`📊 <b>Resumen semanal · ${d.familyName}</b>`, `Puntos en total: <b>${total}</b>`, '']
  for (const b of ranking) lines.push(`• ${d.memberName(b.memberId) || '—'}: ${b.points} pts`)
  return lines.join('\n')
}

/** Construye los mensajes de las notificaciones activadas (para probarlas ahora). */
export function buildEnabledDigests(d: DigestData): { key: string; label: string; text: string }[] {
  const out: { key: string; label: string; text: string }[] = []
  if (d.notify.events) out.push({ key: 'events', label: 'Eventos próximos', text: eventsMsg(d) })
  if (d.notify.tasks) out.push({ key: 'tasks', label: 'Tareas próximas', text: tasksMsg(d) })
  if (d.notify.overdue) out.push({ key: 'overdue', label: 'Tareas vencidas', text: overdueMsg(d) })
  if (d.notify.dailySummary) out.push({ key: 'dailySummary', label: 'Resumen diario', text: dailyMsg(d) })
  if (d.notify.weeklySummary) out.push({ key: 'weeklySummary', label: 'Resumen semanal', text: weeklyMsg(d) })
  return out
}
