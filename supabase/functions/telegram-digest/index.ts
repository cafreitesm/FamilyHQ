// Supabase Edge Function: telegram-digest
// Enviada por cron. Recorre todos los hogares con Telegram conectado y manda:
//   ?kind=daily   → eventos de HOY              (gateado por notify.dailySummary)
//   ?kind=weekly  → eventos de los próximos 7d  (gateado por notify.weeklySummary)
//
// Protegida con un secreto (no hay sesión de usuario):
//   supabase secrets set CRON_SECRET=<SECRETO>
// y se llama con  ...?kind=daily&secret=<SECRETO>
//
// Deploy:  supabase functions deploy telegram-digest --no-verify-jwt
//
// deno-lint-ignore-file no-explicit-any
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const todayISO = () => new Date().toISOString().slice(0, 10)
const addDaysISO = (iso: string, n: number) => {
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const weekdayOf = (iso: string) => new Date(iso + 'T00:00:00Z').getUTCDay()
const label = (iso: string) => `${DOW[weekdayOf(iso)]} ${Number(iso.slice(8, 10))}`
const parseChatIds = (raw: unknown): string[] =>
  String(raw ?? '').split(/[\s,]+/).map((s) => s.trim()).filter(Boolean)

const eventOccursOn = (e: any, iso: string) =>
  e.repeat_days?.length ? iso >= e.date && e.repeat_days.includes(weekdayOf(iso)) : e.date === iso

const fmtEvent = (e: any) => `• ${e.all_day ? 'Todo el día' : (e.time ?? '')} ${e.title}`.replace(/\s+/g, ' ').trim()

async function send(token: string, chatId: string, text: string) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
  })
  return res.ok
}

function dailyMessage(events: any[]): string {
  const today = todayISO()
  const list = events.filter((e) => eventOccursOn(e, today))
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  if (!list.length) return `📅 <b>Eventos de hoy · ${label(today)}</b>\nHoy no hay eventos 🎉`
  return `📅 <b>Eventos de hoy · ${label(today)}</b>\n` + list.map(fmtEvent).join('\n')
}

function weeklyMessage(events: any[]): string {
  const start = todayISO()
  const blocks: string[] = []
  for (let i = 0; i < 7; i++) {
    const iso = addDaysISO(start, i)
    const list = events.filter((e) => eventOccursOn(e, iso))
      .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
    if (list.length) blocks.push(`<b>${label(iso)}</b>\n` + list.map(fmtEvent).join('\n'))
  }
  if (!blocks.length) return '🗓️ <b>Eventos de la semana</b>\nEsta semana no hay eventos'
  return '🗓️ <b>Eventos de la semana</b>\n\n' + blocks.join('\n\n')
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url)
  const kind = (url.searchParams.get('kind') ?? '').toLowerCase()
  const secret = url.searchParams.get('secret') ?? req.headers.get('x-cron-secret')

  const expected = Deno.env.get('CRON_SECRET')
  if (expected && secret !== expected) return new Response('forbidden', { status: 403 })
  if (kind !== 'daily' && kind !== 'weekly') return new Response('kind must be daily|weekly', { status: 400 })

  const { data: integs } = await admin
    .from('integrations')
    .select('household_id, bot_token, chat_id, notify, connected')
    .eq('id', 'telegram')
    .eq('connected', true)

  let sent = 0
  for (const integ of integs ?? []) {
    const notify = integ.notify ?? {}
    if (kind === 'daily' && notify.dailySummary === false) continue
    if (kind === 'weekly' && notify.weeklySummary === false) continue
    const ids = parseChatIds(integ.chat_id)
    if (!integ.bot_token || !ids.length) continue

    const { data: events } = await admin.from('events').select('*').eq('household_id', integ.household_id)
    const text = kind === 'daily' ? dailyMessage(events ?? []) : weeklyMessage(events ?? [])
    for (const id of ids) { if (await send(integ.bot_token, id, text)) sent++ }
  }

  return new Response(JSON.stringify({ ok: true, kind, sent }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
