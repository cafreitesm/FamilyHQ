// Supabase Edge Function: telegram-webhook
// Recibe las actualizaciones (mensajes) del bot de Telegram y permite:
//   · /hoy            → resumen de tareas y eventos del día
//   · /tarea  ...     → crear una tarea
//   · /evento ...     → crear un evento
//   · /completar ...  → marcar una tarea como hecha (editar)
//   · /borrar ...     → eliminar una tarea o evento (editar)
//   · /ayuda          → ayuda
//
// La familia se identifica por el chat_id del mensaje (tabla integrations).
// Usa la service-role key, por lo que salta RLS: escribe solo en el hogar
// cuyo chat_id coincide con el del mensaje entrante.
//
// Deploy (sin verificación de JWT, Telegram no envía token de Supabase):
//   supabase functions deploy telegram-webhook --no-verify-jwt
//
// Registrar el webhook en Telegram (una vez por bot):
//   https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=<SUPABASE_URL>/functions/v1/telegram-webhook&secret_token=<SECRET>
// y define el secreto en la función:  supabase secrets set TELEGRAM_WEBHOOK_SECRET=<SECRET>
//
// deno-lint-ignore-file no-explicit-any
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ok = () => new Response('ok', { status: 200 })
const uuid = () => crypto.randomUUID()
const todayISO = () => new Date().toISOString().slice(0, 10)
const addDaysISO = (iso: string, n: number) => {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const weekday = (iso: string) => new Date(iso + 'T00:00:00Z').getUTCDay() // 0=Dom
/** Lista de chat ids permitidos (uno o varios separados por comas/espacios). */
const parseChatIds = (raw: unknown): string[] =>
  String(raw ?? '').split(/[\s,]+/).map((s) => s.trim()).filter(Boolean)

const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

async function send(token: string, chatId: string | number, text: string) {
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
  })
}

/** Resuelve una fecha escrita por el usuario a ISO (hoy/mañana/YYYY-MM-DD). */
function resolveDate(token: string): string | null {
  const t = token.toLowerCase().trim()
  if (t === 'hoy') return todayISO()
  if (t === 'mañana' || t === 'manana') return addDaysISO(todayISO(), 1)
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t
  return null
}

const HELP = [
  '🤖 <b>Comandos</b>',
  '• <code>/hoy</code> — resumen del día',
  '• <code>/tarea</code> Título ; categoría ; fecha ; hora ; responsable',
  '• <code>/evento</code> Título ; categoría ; fecha ; hora ; responsable',
  '• <code>/completar</code> texto de la tarea',
  '• <code>/borrar</code> texto de la tarea o evento',
  '',
  'Todo lo que va tras el título es opcional. Fecha: <code>hoy</code>, <code>mañana</code> o <code>AAAA-MM-DD</code>. Hora: <code>HH:MM</code>.',
].join('\n')

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return ok()

  // Verificación opcional del secreto del webhook.
  const secret = Deno.env.get('TELEGRAM_WEBHOOK_SECRET')
  if (secret && req.headers.get('x-telegram-bot-api-secret-token') !== secret) return ok()

  let update: any
  try { update = await req.json() } catch { return ok() }

  const msg = update?.message ?? update?.edited_message
  const text: string = (msg?.text ?? '').trim()
  const chatId = msg?.chat?.id
  if (!text || chatId == null) return ok()

  // Hogar dueño de este chat: alguno de sus chat_id permitidos coincide.
  const { data: integRows } = await admin
    .from('integrations')
    .select('household_id, bot_token, connected, chat_id')
    .eq('id', 'telegram')
    .eq('connected', true)
  const integ = (integRows ?? []).find((r: any) => parseChatIds(r.chat_id).includes(String(chatId)))

  console.log(`[tg] chat_id=${chatId} text=${JSON.stringify(text)} matched=${!!integ}`)

  if (!integ?.connected || !integ.bot_token || !integ.household_id) {
    console.log('[tg] sin integración conectada para este chat_id — configúralo en Gestión → Integraciones')
    return ok()
  }
  const hid = integ.household_id as string
  const token = integ.bot_token as string
  const reply = (t: string) => send(token, chatId, t)

  // ---- parseo del comando ----
  const m = text.match(/^\/?(\w+)(?:@\w+)?\s*([\s\S]*)$/)
  const cmd = (m?.[1] ?? '').toLowerCase()
  const rest = (m?.[2] ?? '').trim()

  try {
    if (cmd === 'start' || cmd === 'ayuda' || cmd === 'help') {
      await reply(HELP)
    } else if (cmd === 'hoy' || cmd === 'resumen') {
      await reply(await summary(hid))
    } else if (cmd === 'tarea' || cmd === 'tareas') {
      await reply(await addTask(hid, rest))
    } else if (cmd === 'evento' || cmd === 'eventos') {
      await reply(await addEvent(hid, rest))
    } else if (cmd === 'completar' || cmd === 'hecho' || cmd === 'completada') {
      await reply(await completeTask(hid, rest))
    } else if (cmd === 'borrar' || cmd === 'eliminar') {
      await reply(await removeItem(hid, rest))
    } else {
      await reply(HELP)
    }
  } catch (e) {
    await reply('⚠️ Ups, algo falló: ' + String(e))
  }
  return ok()
})

// ---------- acciones ----------

async function loadRefs(hid: string) {
  const [cats, members] = await Promise.all([
    admin.from('categories').select('id,label,color,points').eq('household_id', hid),
    admin.from('members').select('id,name').eq('household_id', hid),
  ])
  return { cats: cats.data ?? [], members: members.data ?? [] }
}

/** Clasifica los campos tras el título (separados por ';'). */
function parseFields(rest: string, cats: any[], members: any[]) {
  const parts = rest.split(';').map((s) => s.trim()).filter(Boolean)
  const title = parts.shift() ?? ''
  let date: string | null = null
  let time: string | null = null
  let category: any = null
  const assignees: string[] = []

  for (const p of parts) {
    const d = resolveDate(p)
    if (d) { date = d; continue }
    if (/^\d{1,2}:\d{2}$/.test(p)) { time = p.padStart(5, '0'); continue }
    const cat = cats.find((c) => c.id.toLowerCase() === p.toLowerCase() || c.label.toLowerCase().includes(p.toLowerCase()))
    if (cat && !category) { category = cat; continue }
    const mem = members.find((mb) => mb.name.toLowerCase().includes(p.toLowerCase()))
    if (mem) { assignees.push(mem.id); continue }
  }
  return { title, date, time, category, assignees }
}

async function addTask(hid: string, rest: string): Promise<string> {
  const { cats, members } = await loadRefs(hid)
  const f = parseFields(rest, cats, members)
  if (!f.title) return 'Escribe el título: <code>/tarea Sacar la basura ; hogar ; hoy ; 20:00 ; Adolfo</code>'
  const category = f.category ?? cats[0]
  if (!category) return 'No hay categorías configuradas en la app.'
  const date = f.date ?? todayISO()
  const { error } = await admin.from('tasks').insert({
    household_id: hid, id: 't_' + uuid(), title: f.title, category: category.id,
    points: category.points ?? 1, assignees: f.assignees, done: false, date,
    time: f.time, repeat: null, done_dates: [],
  })
  if (error) throw error
  const who = f.assignees.length ? ` · ${members.filter((m) => f.assignees.includes(m.id)).map((m) => m.name).join(', ')}` : ''
  return `✅ Tarea creada: <b>${f.title}</b> (${category.label}, ${category.points ?? 1} pts)${who} · ${date}${f.time ? ' ' + f.time : ''}`
}

async function addEvent(hid: string, rest: string): Promise<string> {
  const { cats, members } = await loadRefs(hid)
  const f = parseFields(rest, cats, members)
  if (!f.title) return 'Escribe el título: <code>/evento Pediatra ; salud ; mañana ; 10:30 ; Antonella</code>'
  const category = f.category ?? cats[0]
  if (!category) return 'No hay categorías configuradas en la app.'
  const date = f.date ?? todayISO()
  const { error } = await admin.from('events').insert({
    household_id: hid, id: 'e_' + uuid(), title: f.title, category: category.id,
    date, time: f.time, all_day: !f.time, assignees: f.assignees,
    detail: category.label, repeat_days: [],
  })
  if (error) throw error
  return `📅 Evento añadido: <b>${f.title}</b> (${category.label}) · ${date}${f.time ? ' ' + f.time : ' · todo el día'}`
}

async function completeTask(hid: string, rest: string): Promise<string> {
  const q = rest.trim().toLowerCase()
  if (!q) return 'Indica qué tarea: <code>/completar limpiar cocina</code>'
  const { data } = await admin.from('tasks').select('*').eq('household_id', hid)
  const t = (data ?? []).find((x: any) => x.title.toLowerCase().includes(q))
  if (!t) return `No encontré ninguna tarea que contenga “${rest.trim()}”.`
  if (t.repeat === 'daily') {
    const today = todayISO()
    const dd: string[] = t.done_dates ?? []
    if (!dd.includes(today)) dd.push(today)
    await admin.from('tasks').update({ done_dates: dd }).eq('household_id', hid).eq('id', t.id)
  } else {
    await admin.from('tasks').update({ done: true }).eq('household_id', hid).eq('id', t.id)
  }
  return `✅ Completada: <b>${t.title}</b>`
}

async function removeItem(hid: string, rest: string): Promise<string> {
  const q = rest.trim().toLowerCase()
  if (!q) return 'Indica qué borrar: <code>/borrar pediatra</code>'
  const [{ data: tasks }, { data: events }] = await Promise.all([
    admin.from('tasks').select('id,title').eq('household_id', hid),
    admin.from('events').select('id,title').eq('household_id', hid),
  ])
  const t = (tasks ?? []).find((x: any) => x.title.toLowerCase().includes(q))
  if (t) { await admin.from('tasks').delete().eq('household_id', hid).eq('id', t.id); return `🗑️ Tarea eliminada: <b>${t.title}</b>` }
  const e = (events ?? []).find((x: any) => x.title.toLowerCase().includes(q))
  if (e) { await admin.from('events').delete().eq('household_id', hid).eq('id', e.id); return `🗑️ Evento eliminado: <b>${e.title}</b>` }
  return `No encontré nada que contenga “${rest.trim()}”.`
}

async function summary(hid: string): Promise<string> {
  const today = todayISO()
  const wd = weekday(today)
  const [{ data: tasks }, { data: events }] = await Promise.all([
    admin.from('tasks').select('*').eq('household_id', hid),
    admin.from('events').select('*').eq('household_id', hid),
  ])

  const todayTasks = (tasks ?? []).filter((t: any) => t.repeat === 'daily' ? (today >= t.date && (!t.repeat_days?.length || t.repeat_days.includes(wd))) : t.date === today)
  const isDone = (t: any) => t.repeat === 'daily' ? (t.done_dates ?? []).includes(today) : t.done
  const todayEvents = (events ?? [])
    .filter((e: any) => (e.repeat_days?.length ? today >= e.date && e.repeat_days.includes(wd) : e.date === today))
    .sort((a: any, b: any) => (a.time ?? '').localeCompare(b.time ?? ''))

  const pend = todayTasks.filter((t: any) => !isDone(t))
  const done = todayTasks.filter(isDone)

  const lines: string[] = [`🏠 <b>Resumen de hoy</b> · ${today}`, '']

  lines.push(`📅 <b>Eventos</b> (${todayEvents.length})`)
  if (todayEvents.length) {
    for (const e of todayEvents) lines.push(`• ${e.all_day ? 'Todo el día' : (e.time ?? '')} ${e.title}`)
  } else lines.push('• Nada en la agenda')
  lines.push('')

  lines.push(`📋 <b>Tareas pendientes</b> (${pend.length})`)
  if (pend.length) {
    for (const t of pend) lines.push(`• ${t.title}${t.time ? ' · ' + t.time : ''} (${t.points} pts)`)
  } else lines.push('• ¡Todo hecho! 🎉')

  if (done.length) lines.push('', `✅ Completadas: ${done.length}`)
  return lines.join('\n')
}
