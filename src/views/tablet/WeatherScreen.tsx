import type { Weather } from '../../ui/useWeather'
import { weatherEmoji, weatherLabel } from '../../ui/useWeather'
import { DOW_SHORT, isoOf } from './util'

/** Tiempo: ahora, próximas 24 h y los próximos 14 días. */
export function WeatherScreen({ now, weather }: { now: Date; weather: Weather | null }) {
  if (!weather) return <div className="fr-wx-loading">Cargando el tiempo…</div>

  const todayISO = isoOf(now)
  const today = weather.days.find((d) => d.date === todayISO)
  const days = weather.days.slice(0, 14)
  const lo = Math.min(...days.map((d) => d.min))
  const hi = Math.max(...days.map((d) => d.max))
  const span = Math.max(1, hi - lo)

  return (
    <div className="fr-weather">
      <section className="fr-card fr-wx-hero">
        <div className="fr-wx-place">{weather.place || 'Tu ubicación'}</div>
        <div className="fr-wx-hero-main">
          <span className="fr-wx-hero-emoji">{weatherEmoji(weather.code, weather.isDay)}</span>
          <span className="fr-wx-hero-temp">{weather.temp}°</span>
        </div>
        <div className="fr-wx-hero-label">{weather.label}</div>
        <div className="fr-wx-stats">
          {today && <span><small>Mín / Máx</small>{today.min}° / {today.max}°</span>}
          {today && <span><small>Lluvia</small>💧 {today.rain} %</span>}
          <span><small>Humedad</small>{weather.humidity} %</span>
          <span><small>Viento</small>{weather.wind} km/h</span>
        </div>
      </section>

      <section className="fr-card fr-wx-hours">
        <h2 className="fr-card-title">Próximas 24 horas</h2>
        <div className="fr-hours">
          {weather.hours.slice(0, 24).map((h, i) => (
            <div className="fr-hour" key={h.time}>
              <span className="fr-hour-t">{i === 0 ? 'Ahora' : `${h.time.slice(11, 13)} h`}</span>
              <span className="fr-hour-e">{weatherEmoji(h.code, +h.time.slice(11, 13) >= 7 && +h.time.slice(11, 13) < 21)}</span>
              <span className="fr-hour-temp">{h.temp}°</span>
              <span className="fr-hour-rain">{h.rain > 0 ? `💧${h.rain}%` : ' '}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="fr-card fr-wx-days">
        <h2 className="fr-card-title">Próximos 14 días</h2>
        <div className="fr-days">
          {days.map((d) => {
            const date = new Date(d.date + 'T00:00:00')
            return (
              <div className="fr-dayrow" key={d.date}>
                <span className="fr-dayrow-name">{d.date === todayISO ? 'Hoy' : `${DOW_SHORT[date.getDay()]} ${date.getDate()}`}</span>
                <span className="fr-dayrow-e" title={weatherLabel(d.code)}>{weatherEmoji(d.code)}</span>
                <span className="fr-dayrow-rain">{d.rain > 0 ? `💧 ${d.rain} %` : ''}</span>
                <span className="fr-dayrow-min">{d.min}°</span>
                <span className="fr-range">
                  <span style={{ left: `${((d.min - lo) / span) * 100}%`, right: `${100 - ((d.max - lo) / span) * 100}%` }} />
                </span>
                <span className="fr-dayrow-max">{d.max}°</span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
