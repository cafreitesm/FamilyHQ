/** Thin wrapper around the Web Notifications API. */

export function browserNotifyAvailable(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function browserPermission(): NotificationPermission {
  return browserNotifyAvailable() ? Notification.permission : 'denied'
}

export async function requestBrowserPermission(): Promise<NotificationPermission> {
  if (!browserNotifyAvailable()) return 'denied'
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}

export function showBrowserNotification(title: string, body: string): void {
  if (!browserNotifyAvailable() || Notification.permission !== 'granted') return
  try {
    new Notification(title, { body, icon: '/favicon.ico', tag: 'familyhq' })
  } catch {
    /* ignore */
  }
}
