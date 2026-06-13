// Supabase Edge Function: telegram-notify
// Sends a message through the family's Telegram bot. The bot token never
// leaves the server — it's read from the `integrations` table with the
// service-role key. Requires a logged-in caller (verify_jwt is on by default).
//
// Deploy:  supabase functions deploy telegram-notify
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

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    const { data, error } = await admin
      .from('integrations')
      .select('connected, bot_token, chat_id')
      .eq('id', 'telegram')
      .maybeSingle()
    if (error) throw error

    if (!data?.connected || !data.bot_token || !data.chat_id) {
      return json({ ok: false, skipped: 'telegram not connected' })
    }

    const res = await fetch(`https://api.telegram.org/bot${data.bot_token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: data.chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    })
    const body: any = await res.json()
    return json({ ok: Boolean(body?.ok), result: body })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})
