import { useStore } from '../../data/store'
import { taskOccursOn, taskDoneOn } from '../../data/recurrence'
import type { CalendarEvent } from '../../data/types'
import type { Weather } from '../../ui/useWeather'
import { weatherEmoji } from '../../ui/useWeather'
import { Avatar } from '../../ui/Avatar'
import { DayColumn } from './DayColumn'
import { DOW_SHORT, addDays, cap, countdown, isoOf, nextEvent, relDay } from './util'

/** Color del "cielo" según la hora: noche, amanecer/atardecer o día. */
function skyClass(h: number): string {
  if (h < 7 || h >= 21) return 'sky-night'
  if (h < 9 || h >= 19) return 'sky-dusk'
  return 'sky-day'
}

export function HoyScreen({ now, weather, onOpen, onGo }: {
  now: Date
  weather: Weather | null
  onOpen: (e: CalendarEvent, iso: string) => void
  onGo: (tab: 'tareas') => void
}) {
  const { tasks, events, shopping, balance, memberById, pointsByMember } = useStore()
  const todayISO = isoOf(now)
  const next = nextEvent(events, now)

  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const weekday = cap(now.toLocaleDateString('es-ES', { weekday: 'long' }))
  const dayMonth = now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })

  const today = weather?.days.find((d) => d.date === todayISO)
  const nextDays = weather?.days.filter((d) => d.date > todayISO).slice(0, 5) ?? []

  const pending = tasks.filter((t) => taskOccursOn(t, todayISO) && !taskDoneOn(t, todayISO))
  const pendingBy = new Map<string, number>()
  for (const t of pending) for (const a of t.assignees) pendingBy.set(a, (pendingBy.get(a) ?? 0) + 1)
  const shop = shopping.filter((i) => !i.done)

  return (
    <div className="fr-hoy">
      <div className="fr-top">
        <section className={`fr-sky ${skyClass(now.getHours())}`}>
          <div className="fr-sky-clock">
            <div className="fr-clock">{hh}:{mm}</div>
            <div className="fr-date"><b>{weekday}</b> <span>{dayMonth}</span></div>
          </div>
          {weather && (
            <div className="fr-sky-wx">
              <div className="fr-wx-now">
                <span className="fr-wx-emoji">{weatherEmoji(weather.code, weather.isDay)}</span>
                <span className="fr-wx-temp">{weather.temp}°</span>
                {today && <span className="fr-wx-mm">{today.min}° / {today.max}°</span>}
                {today && <span className="fr-wx-rain">💧 {today.rain} %</span>}
              </div>
              {nextDays.map((d) => (
                <div className="fr-wx-day" key={d.date}>
                  <span className="fr-wx-dow">{DOW_SHORT[new Date(d.date + 'T00:00:00').getDay()]}</span>
                  <span className="fr-wx-ico">{weatherEmoji(d.code)}</span>
                  <span className="fr-wx-max">{d.max}°</span>
                  <span className="fr-wx-min">{d.min}°</span>
                  <span className="fr-wx-rain">💧 {d.rain} %</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <button type="button" className="fr-next pressable" disabled={!next}
          onClick={() => next && onOpen(next.event, next.date)}>
          {next ? (
            <>
              <div className="fr-next-head">
                <span className="fr-next-label">{next.now ? 'Ahora' : 'Lo próximo'}</span>
                {!next.now && <span className="fr-next-count">{countdown(next.start.getTime() - now.getTime())}</span>}
              </div>
              <div className="fr-next-title">{next.event.title}</div>
              <div className="fr-next-when">{relDay(next.date, todayISO)} · {next.event.time}</div>
            </>
          ) : (
            <>
              <div className="fr-next-head"><span className="fr-next-label">Lo próximo</span></div>
              <div className="fr-next-title">Nada a la vista</div>
              <div className="fr-next-when">Sin eventos en los próximos 30 días</div>
            </>
          )}
        </button>
      </div>

      <div className="fr-week">
        {Array.from({ length: 7 }, (_, i) => {
          const d = addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), i)
          return <DayColumn key={i} date={d} todayISO={todayISO} onOpen={onOpen} />
        })}
      </div>

      <div className="fr-bottom">
        <button type="button" className="fr-sum pressable" onClick={() => onGo('tareas')}>
          <div className="fr-sum-label" style={{ color: '#E0662B' }}>✅ Tareas de hoy</div>
          <div className="fr-sum-big">
            {pending.length ? `${pending.length} ${pending.length === 1 ? 'tarea' : 'tareas'} por hacer` : '¡Todo hecho! 🎉'}
          </div>
          <div className="fr-sum-chips">
            {balance.map((b) => (
              <span className="fr-chip" key={b.memberId} style={{ background: `${memberById(b.memberId).color}1f` }}>
                <Avatar memberId={b.memberId} size={22} />
                {memberById(b.memberId).name}
                <span>⭐ {pointsByMember[b.memberId] ?? 0}</span>
                {pendingBy.get(b.memberId) ? <span className="muted">· {pendingBy.get(b.memberId)}</span> : null}
              </span>
            ))}
          </div>
        </button>

        <button type="button" className="fr-sum pressable" onClick={() => onGo('tareas')}>
          <div className="fr-sum-label" style={{ color: 'var(--accent)' }}>🛒 Compra</div>
          <div className="fr-sum-big">{shop.length ? `${shop.length} ${shop.length === 1 ? 'cosa' : 'cosas'}` : 'No falta nada'}</div>
          <div className="fr-sum-text">{shop.slice(0, 6).map((i) => i.name).join(' · ')}</div>
        </button>

        <button type="button" className="fr-sum pressable" onClick={() => onGo('tareas')}>
          <div className="fr-sum-label" style={{ color: '#C98A12' }}>⭐ Equilibrio de la semana</div>
          <div className="fr-sum-bars">
            {balance.map((b) => {
              const m = memberById(b.memberId)
              return (
                <div className="fr-bar-row" key={b.memberId}>
                  <span className="fr-bar-name">{m.name}</span>
                  <span className="fr-bar-track"><span style={{ width: `${Math.round(b.ratio * 100)}%`, background: m.color }} /></span>
                  <span className="fr-bar-pts">{b.points}</span>
                </div>
              )
            })}
          </div>
        </button>
      </div>
    </div>
  )
}
