import { useEffect, useState } from 'react'

export interface Weather {
  temp: number
  code: number
  label: string
  place: string
}

/** Texto/emoji por código WMO de Open-Meteo (resumido). */
function describe(code: number): { label: string; emoji: string } {
  if (code === 0) return { label: 'Despejado', emoji: '☀️' }
  if (code <= 2) return { label: 'Parcialmente nublado', emoji: '🌤️' }
  if (code === 3) return { label: 'Nublado', emoji: '☁️' }
  if (code <= 48) return { label: 'Niebla', emoji: '🌫️' }
  if (code <= 67) return { label: 'Lluvia', emoji: '🌧️' }
  if (code <= 77) return { label: 'Nieve', emoji: '🌨️' }
  if (code <= 82) return { label: 'Chubascos', emoji: '🌦️' }
  if (code <= 99) return { label: 'Tormenta', emoji: '⛈️' }
  return { label: '—', emoji: '🌡️' }
}

export function weatherEmoji(code: number): string {
  return describe(code).emoji
}

/** Clima real según la ubicación del navegador. null mientras carga o si falla. */
export function useWeather(): Weather | null {
  const [weather, setWeather] = useState<Weather | null>(null)

  useEffect(() => {
    let alive = true

    async function loadFor(lat: number, lon: number, place?: string) {
      try {
        const wRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`,
        )
        const w = await wRes.json()
        if (place == null) {
          try {
            const gRes = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=es`,
            )
            const g = await gRes.json()
            place = g.city || g.locality || g.principalSubdivision || ''
          } catch { place = '' }
        }
        if (!alive) return
        const code = w?.current?.weather_code ?? 0
        setWeather({
          temp: Math.round(w?.current?.temperature_2m ?? 0),
          code,
          label: describe(code).label,
          place: place || '',
        })
      } catch { /* sin clima */ }
    }

    /** Fallback sin permiso: ubicación por IP (funciona en Silk/Echo Show). */
    async function loadByIp() {
      try {
        const res = await fetch('https://ipapi.co/json/')
        const j = await res.json()
        if (typeof j.latitude === 'number' && typeof j.longitude === 'number') {
          await loadFor(j.latitude, j.longitude, j.city || '')
        }
      } catch { /* sin clima */ }
    }

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => loadFor(coords.latitude, coords.longitude),
        () => loadByIp(),   // permiso denegado / no disponible → IP
        { timeout: 8000, maximumAge: 600_000 },
      )
    } else {
      loadByIp()
    }

    return () => { alive = false }
  }, [])

  return weather
}
