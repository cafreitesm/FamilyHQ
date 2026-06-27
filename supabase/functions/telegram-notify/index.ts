// Supabase Edge Function: telegram-notify
// Sends a message through the family's Telegram bot. The bot token never
// leaves the server — it's read from the `integrations` table with the
// service-role key.
//
// La función valida la sesión por sí misma (getUser con el token del navegador),
// por lo que se despliega SIN verify_jwt de la plataforma. Con verify_jwt activado
// el preflight CORS (OPTIONS) es rechazado por el gateway y el navegador da error.
//
// Deploy:  supabase functions deploy telegram-notify --no-verify-jwt
//
// deno-lint-ignore-file no-explicit-any
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const { text } = await req.json().catch(() => ({ text: '' }))
    if (!text || typeof text !== 'string') return json({ error: 'missing text' }, 400)

    const url = Deno.env.get('SUPABASE_URL')!
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!

    // Hogar del usuario que llama (cada hogar tiene su propia fila 'telegram').
    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    })
    const { data: userData } = await userClient.auth.getUser()
    const uid = userData.user?.id
    if (!uid) return json({ ok: false, error: 'no auth' }, 401)

    const admin = createClient(url, service)
    const { data: hu } = await admin
      .from('household_users')
      .select('household_id')
      .eq('user_id', uid)
      .limit(1)
    const hid = hu?.[0]?.household_id
    if (!hid) return json({ ok: false, error: 'sin familia' })

    const { data: rows, error } = await admin
      .from('integrations')
      .select('connected, bot_token, chat_id')
      .eq('household_id', hid)
      .eq('id', 'telegram')
      .limit(1)
    if (error) throw error
    const data = rows?.[0]

    const ids = String(data?.chat_id ?? '').split(/[\s,]+/).map((s) => s.trim()).filter(Boolean)
    if (!data?.connected || !data.bot_token || !ids.length) {
      return json({ ok: false, skipped: 'telegram not connected' })
    }

    // Envía a todos los chat ids configurados.
    const results = await Promise.all(ids.map(async (chatId) => {
      const res = await fetch(`https://api.telegram.org/bot${data.bot_token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      })
      const body: any = await res.json()
      if (!body?.ok) console.log(`[tg] sendMessage ${chatId} error:`, body?.error_code, body?.description)
      return { chatId, ok: Boolean(body?.ok), description: body?.description }
    }))

    const okAny = results.some((r) => r.ok)
    const failed = results.filter((r) => !r.ok)
    const description = failed.map((r) => `${r.chatId}: ${r.description}`).join(' · ') || undefined
    return json({ ok: okAny, description, results })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})
