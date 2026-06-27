import { supabase, isSupabaseEnabled } from './supabase'

/**
 * Sends a message through the Telegram bot via the `telegram-notify` Edge
 * Function (the bot token stays server-side). No-op when Supabase is disabled.
 * Returns true if the send was accepted by Telegram.
 */
export async function notifyTelegram(text: string): Promise<boolean> {
  return (await sendTelegram(text)).ok
}

/** Como notifyTelegram pero devuelve el motivo del fallo (para la prueba). */
export async function sendTelegram(text: string): Promise<{ ok: boolean; reason?: string }> {
  if (!isSupabaseEnabled || !supabase) return { ok: false, reason: 'Supabase no configurado' }
  try {
    const { data, error } = await supabase.functions.invoke('telegram-notify', { body: { text } })
    if (error) throw error
    const d = data as { ok?: boolean; description?: string; skipped?: string; error?: string } | null
    return { ok: Boolean(d?.ok), reason: d?.description ?? d?.skipped ?? d?.error }
  } catch (e) {
    console.error('[FamilyHQ] envío de Telegram falló:', e)
    return { ok: false, reason: String(e) }
  }
}
