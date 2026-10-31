import { useEffect, useState } from 'react'

export interface WeatherDay {
  /** ISO yyyy-mm-dd */
  date: string
  code: number
  max: number
  min: number
  /** probabilidad máxima de lluvia (%) */
  rain: number
}

export interface WeatherHour {
  /** ISO local yyyy-mm-ddTHH:mm */
  time: string
  temp: number
  code: number
  rain: number
}

export interface Weather {
  temp: number
  code: number
  label: string
  place: string
  isDay: boolean
  humidity: number
  wind: number
  /** previsión diaria (hoy + 15 días) */
  days: WeatherDay[]
  /** próximas 48 h */
  hours: WeatherHour[]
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

export function weatherEmoji(code: number, isDay = true): string {
  if (!isDay && code <= 1) return '🌙'
  return describe(code).emoji
}

export function weatherLabel(code: number): string {
  return describe(code).label
}

async function fetchFor(lat: number, lon: number, place?: string): Promise<Weather> {
  const wRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      '&current=temperature_2m,weather_code,is_day,relative_humidity_2m,wind_speed_10m' +
      '&hourly=temperature_2m,weather_code,precipitation_probability' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=auto&forecast_days=16',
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
  const code = w?.current?.weather_code ?? 0
  const d = w?.daily ?? {}
  const h = w?.hourly ?? {}
  const nowKey = (w?.current?.time as string | undefined)?.slice(0, 13) ?? ''
  const startH = Math.max(0, (h.time ?? []).findIndex((t: string) => t.slice(0, 13) === nowKey))
  return {
    temp: Math.round(w?.current?.temperature_2m ?? 0),
    code,
    label: describe(code).label,
    place: place || '',
    isDay: (w?.current?.is_day ?? 1) === 1,
    humidity: Math.round(w?.current?.relative_humidity_2m ?? 0),
    wind: Math.round(w?.current?.wind_speed_10m ?? 0),
    days: (d.time ?? []).map((date: string, i: number) => ({
      date,
      code: d.weather_code?.[i] ?? 0,
      max: Math.round(d.temperature_2m_max?.[i] ?? 0),
      min: Math.round(d.temperature_2m_min?.[i] ?? 0),
      rain: d.precipitation_probability_max?.[i] ?? 0,
    })),
    hours: (h.time ?? []).slice(startH, startH + 48).map((time: string, j: number) => ({
      time,
      temp: Math.round(h.temperature_2m?.[startH + j] ?? 0),
      code: h.weather_code?.[startH + j] ?? 0,
      rain: h.precipitation_probability?.[startH + j] ?? 0,
    })),
  }
}

/** Fallback sin permiso: ubicación por IP (funciona en Silk/Echo Show). */
async function loadByIp(): Promise<Weather> {
  const res = await fetch('https://ipapi.co/json/')
  const j = await res.json()
  if (typeof j.latitude !== 'number' || typeof j.longitude !== 'number') throw new Error('sin ubicación')
  return fetchFor(j.latitude, j.longitude, j.city || '')
}

function load(): Promise<Weather> {
  if (!('geolocation' in navigator)) return loadByIp()
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => fetchFor(coords.latitude, coords.longitude).then(resolve, reject),
      () => loadByIp().then(resolve, reject), // permiso denegado / no disponible → IP
      { timeout: 8000, maximumAge: 600_000 },
    )
  })
}

// Compartido entre pantallas: una sola petición cada 30 min.
const TTL = 30 * 60_000
let cache: { at: number; p: Promise<Weather> } | null = null
function getWeather(): Promise<Weather> {
  if (!cache || Date.now() - cache.at > TTL) {
    const p = load()
    cache = { at: Date.now(), p }
    p.catch(() => { cache = null })
  }
  return cache.p
}

/** Clima real según la ubicación del navegador. null mientras carga o si falla. */
export function useWeather(): Weather | null {
  const [weather, setWeather] = useState<Weather | null>(null)

  useEffect(() => {
    let alive = true
    const run = () => getWeather().then((w) => alive && setWeather(w)).catch(() => { /* sin clima */ })
    run()
    const id = setInterval(run, TTL)
    return () => { alive = false; clearInterval(id) }
  }, [])

  return weather
}
