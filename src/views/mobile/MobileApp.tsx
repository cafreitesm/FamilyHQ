import { useState } from 'react'
import { HomeIcon, CalendarIcon, TasksIcon, UserIcon, PlusIcon, CartIcon } from '../../ui/Icon'
import { Hoy } from './Hoy'
import { Calendario } from './Calendario'
import { Tareas } from './Tareas'
import { Perfil } from './Perfil'
import { ShoppingPanel } from '../ShoppingPanel'
import { AddEntryModal } from './AddEntryModal'
import { ManagementPanel } from '../ManagementPanel'
import { useStore } from '../../data/store'
import './mobile.css'

export type Tab = 'hoy' | 'calendario' | 'tareas' | 'compra' | 'perfil'

const TABS: { id: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { id: 'hoy', label: 'Hoy', Icon: HomeIcon },
  { id: 'calendario', label: 'Calendario', Icon: CalendarIcon },
  { id: 'tareas', label: 'Tareas', Icon: TasksIcon },
  { id: 'compra', label: 'Compra', Icon: CartIcon },
  { id: 'perfil', label: 'Perfil', Icon: UserIcon },
]

export function MobileApp() {
  const { isAdmin } = useStore()
  const [tab, setTab] = useState<Tab>('hoy')
  const [adding, setAdding] = useState(false)
  const [managing, setManaging] = useState(false)

  return (
    <div className="m-app">
      <div className="m-shell">
        <main className={`m-scroll${tab === 'hoy' ? ' m-screen-bg-grad' : ''}`}>
          {tab === 'hoy' && (
            <Hoy onSeeTasks={() => setTab('tareas')} onManage={isAdmin ? () => setManaging(true) : undefined} />
          )}
          {tab === 'calendario' && <Calendario />}
          {tab === 'tareas' && <Tareas />}
          {tab === 'compra' && <div className="m-card" style={{ padding: 18, minHeight: '70dvh', display: 'flex' }}><ShoppingPanel /></div>}
          {tab === 'perfil' && <Perfil />}
        </main>

        <nav className="m-nav" aria-label="Navegación principal">
          {TABS.slice(0, 2).map((t) => (
            <NavButton key={t.id} {...t} active={tab === t.id} onClick={() => setTab(t.id)} />
          ))}
          <button type="button" className="m-fab pressable" aria-label="Crear tarea" onClick={() => setAdding(true)}>
            <PlusIcon size={26} strokeWidth={2.4} />
          </button>
          {TABS.slice(2).map((t) => (
            <NavButton key={t.id} {...t} active={tab === t.id} onClick={() => setTab(t.id)} />
          ))}
        </nav>
      </div>

      {adding && <AddEntryModal onClose={() => setAdding(false)} />}
      {managing && <ManagementPanel onClose={() => setManaging(false)} />}
    </div>
  )
}

function NavButton({
  label,
  Icon,
  active,
  onClick,
}: {
  label: string
  Icon: typeof HomeIcon
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className="m-nav-btn pressable"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
    >
      <Icon size={24} />
      <span>{label}</span>
    </button>
  )
}
