import { useEffect, useRef, useState } from 'react'
import { useStore } from '../data/store'
import type { Task, CalendarEvent } from '../data/types'
import {
  TodayIcon, CalendarIcon, ThermometerIcon, TasksIcon, PlusIcon, RefreshIcon,
  FullscreenIcon, FullscreenExitIcon, SettingsIcon, MoonIcon, PhoneIcon,
} from '../ui/Icon'
import { useClock } from '../ui/useClock'
import { useWeather } from '../ui/useWeather'
import { AddEntryModal } from './mobile/AddEntryModal'
import { ManagementPanel } from './ManagementPanel'
import { HoyScreen } from './tablet/HoyScreen'
import { CalendarScreen } from './tablet/CalendarScreen'
import { WeatherScreen } from './tablet/WeatherScreen'
import { TasksScreen } from './tablet/TasksScreen'
import { EventSheet } from './tablet/EventSheet'
import { cap, isoOf } from './tablet/util'
import './dashboard.css'

export type ViewMode = 'auto' | 'tablet' | 'mobile'
type Tab = 'hoy' | 'calendario' | 'tiempo' | 'tareas'

const TABS: { id: Tab; label: string; Icon: typeof TodayIcon }[] = [
  { id: 'hoy', label: 'Hoy', Icon: TodayIcon },
  { id: 'calendario', label: 'Calendario', Icon: CalendarIcon },
  { id: 'tiempo', label: 'Tiempo', Icon: ThermometerIcon },
  { id: 'tareas', label: 'Tareas', Icon: TasksIcon },
]

export function DashboardTablet({ onChangeView }: { view?: ViewMode; onChangeView?: (v: ViewMode) => void }) {
  const { isAdmin, refresh } = useStore()
  const now = useClock(15_000)
  const weather = useWeather()
  const todayISO = isoOf(now)

  const [tab, setTab] = useState<Tab>('hoy')
  const [night, setNight] = useState(false)
  const [adding, setAdding] = useState(false)
  const [managing, setManaging] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [editEvent, setEditEvent] = useState<CalendarEvent | null>(null)
  const [openEvent, setOpenEvent] = useState<{ event: CalendarEvent; date: string } | null>(null)

  const [isFull, setIsFull] = useState(false)
  useEffect(() => {
    const onFs = () => setIsFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }

  // El tablet (modo panel) se autorrefresca cada minuto.
  const refreshRef = useRef(refresh)
  refreshRef.current = refresh
  useEffect(() => {
    const id = setInterval(() => refreshRef.current(), 60_000)
    return () => clearInterval(id)
  }, [])

  // Recarga completa cada 15 min, salvo con el reloj nocturno o un formulario abierto.
  const busyRef = useRef(false)
  busyRef.current = night || adding || managing || !!editTask || !!editEvent
  useEffect(() => {
    const id = setInterval(() => { if (!busyRef.current) window.location.reload() }, 15 * 60_000)
    return () => clearInterval(id)
  }, [])

  // Tras 3 min sin tocar nada, vuelve a la portada.
  useEffect(() => {
    if (tab === 'hoy') return
    let t = window.setTimeout(() => setTab('hoy'), 3 * 60_000)
    const reset = () => { window.clearTimeout(t); t = window.setTimeout(() => setTab('hoy'), 3 * 60_000) }
    window.addEventListener('pointerdown', reset)
    return () => { window.clearTimeout(t); window.removeEventListener('pointerdown', reset) }
  }, [tab])

  const onOpen = (event: CalendarEvent, date: string) => setOpenEvent({ event, date })
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')

  if (night) {
    return (
      <button type="button" className="fr-night" onClick={() => setNight(false)} aria-label="Salir del reloj nocturno">
        <span className="fr-night-clock">{hh}:{mm}</span>
        <span className="fr-night-date">{cap(now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))}</span>
        {weather && <span className="fr-night-date">{weather.temp}° · {weather.label}</span>}
      </button>
    )
  }

  return (
    <div className="fr">
      <main className={`fr-main fr-main-${tab}`}>
        {tab === 'hoy' && <HoyScreen now={now} weather={weather} onOpen={onOpen} onGo={setTab} />}
        {tab === 'calendario' && <CalendarScreen now={now} weather={weather} onOpen={onOpen} />}
        {tab === 'tiempo' && <WeatherScreen now={now} weather={weather} />}
        {tab === 'tareas' && <TasksScreen todayISO={todayISO} onEdit={setEditTask} />}
      </main>

      <nav className="fr-side" aria-label="Navegación">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" className="fr-nav pressable" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon size={30} /><span>{label}</span>
          </button>
        ))}
        <button type="button" className="fr-nav pressable" onClick={() => setAdding(true)}>
          <PlusIcon size={30} /><span>Añadir</span>
        </button>
        <button type="button" className="fr-nav pressable" onClick={() => { refresh(); window.location.reload() }}>
          <RefreshIcon size={30} /><span>Actualizar</span>
        </button>
        <button type="button" className="fr-nav pressable" onClick={toggleFullscreen}>
          {isFull ? <FullscreenExitIcon size={30} /> : <FullscreenIcon size={30} />}<span>Pantalla</span>
        </button>
        {isAdmin && (
          <button type="button" className="fr-nav pressable" onClick={() => setManaging(true)}>
            <SettingsIcon size={30} /><span>Ajustes</span>
          </button>
        )}
        {onChangeView && (
          <button type="button" className="fr-nav pressable" onClick={() => onChangeView('mobile')}>
            <PhoneIcon size={30} /><span>Móvil</span>
          </button>
        )}
        <button type="button" className="fr-nav pressable" onClick={() => setNight(true)}>
          <MoonIcon size={30} /><span>Dormir</span>
        </button>
        <div className="fr-side-clock" aria-hidden="true"><span>{hh}</span><span>{mm}</span></div>
      </nav>

      {openEvent && (
        <EventSheet event={openEvent.event} date={openEvent.date} onClose={() => setOpenEvent(null)}
          onEdit={() => { setEditEvent(openEvent.event); setOpenEvent(null) }} />
      )}
      {adding && <AddEntryModal onClose={() => setAdding(false)} />}
      {editTask && <AddEntryModal editTask={editTask} onClose={() => setEditTask(null)} />}
      {editEvent && <AddEntryModal editEvent={editEvent} onClose={() => setEditEvent(null)} />}
      {managing && <ManagementPanel onClose={() => setManaging(false)} />}
    </div>
  )
}
