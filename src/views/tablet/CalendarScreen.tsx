import type { CalendarEvent } from '../../data/types'
import type { Weather } from '../../ui/useWeather'
import { DayColumn } from './DayColumn'
import { addDays, isoOf, mondayOf } from './util'

const WEEKS = 13

/** Calendario de pared: ~3 meses de lunes a domingo, con el tiempo de cada día. */
export function CalendarScreen({ now, weather, onOpen }: {
  now: Date
  weather: Weather | null
  onOpen: (e: CalendarEvent, iso: string) => void
}) {
  const todayISO = isoOf(now)
  const start = mondayOf(now)
  const wx = new Map(weather?.days.map((d) => [d.date, d]) ?? [])

  return (
    <div className="fr-cal">
      {Array.from({ length: WEEKS }, (_, w) => (
        <div className="fr-cal-week" key={w}>
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(start, w * 7 + i)
            const iso = isoOf(d)
            return <DayColumn key={iso} date={d} todayISO={todayISO} weather={iso >= todayISO ? wx.get(iso) : undefined} onOpen={onOpen} />
          })}
        </div>
      ))}
    </div>
  )
}
