import { useStore } from '../../data/store'
import type { CalendarEvent } from '../../data/types'
import type { WeatherDay } from '../../ui/useWeather'
import { weatherEmoji } from '../../ui/useWeather'
import { DOW_SHORT, dayEvents, isoOf } from './util'

/** Columna de un día (portada y calendario de pared). */
export function DayColumn({ date, todayISO, weather, onOpen }: {
  date: Date
  todayISO: string
  weather?: WeatherDay
  onOpen: (e: CalendarEvent, iso: string) => void
}) {
  const { events, categoryById } = useStore()
  const iso = isoOf(date)
  const isToday = iso === todayISO
  const past = iso < todayISO
  const { allDay, timed } = dayEvents(events, iso)
  const first = date.getDate() === 1

  return (
    <div className={`fr-day${isToday ? ' is-today' : ''}${past ? ' is-past' : ''}`}>
      <div className="fr-day-head">
        <span className="fr-day-dow">{isToday ? 'Hoy' : DOW_SHORT[date.getDay()]}</span>
        <span className="fr-day-num">
          {first && <small>{date.toLocaleDateString('es-ES', { month: 'short' })} </small>}
          {date.getDate()}
        </span>
      </div>
      {weather && (
        <div className="fr-day-wx">
          <span>{weatherEmoji(weather.code)}</span>
          <span>{weather.max}° <span className="muted">{weather.min}°</span></span>
          <span className="fr-day-rain">💧{weather.rain}%</span>
        </div>
      )}
      {allDay.map((e) => (
        <button type="button" key={e.id} className="fr-pill pressable" style={{ background: categoryById(e.category).color }}
          onClick={() => onOpen(e, iso)}>
          {e.title}
        </button>
      ))}
      <div className="fr-day-sep" />
      <div className="fr-day-events">
        {timed.map((e) => (
          <button type="button" key={e.id} className="fr-ev pressable" style={{ borderLeftColor: categoryById(e.category).color }}
            onClick={() => onOpen(e, iso)}>
            <span className="fr-ev-time">{e.time}</span>
            <span className="fr-ev-title">{e.title}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
