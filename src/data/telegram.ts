import { supabase, isSupabaseEnabled } from './supabase'

/**
 * Sends a message through the Telegram bot via the `telegram-notify` Edge
 * Function (the bot token stays server-side). No-op when Supabase is disabled.
 * Returns true if the send was accepted by Telegram.
 */
export async function notifyTelegram(text: string): Promise<boolean> {
  if (!isSupabaseEnabled || !supabase) return false
  try {
    const { data, error } = await supabase.functions.invoke('telegram-notify', { body: { text } })
    if (error) throw error
    return Boolean((data as { ok?: boolean } | null)?.ok)
  } catch (e) {
    console.error('[FamilyHQ] envío de Telegram falló:', e)
    return false
  }
}
