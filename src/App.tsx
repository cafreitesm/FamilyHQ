import { useEffect, useState } from 'react'
import { ToastProvider } from './ui/Toast'
import { StoreProvider, useStore } from './data/store'
import { useAuth } from './data/auth'
import { useMediaQuery } from './ui/useMediaQuery'
import { Splash } from './ui/Splash'
import { Login } from './views/Login'
import { DashboardTablet } from './views/DashboardTablet'
import { MobileApp } from './views/mobile/MobileApp'

type View = 'auto' | 'tablet' | 'mobile'

/** Auth gate: login → mounts the store only once authenticated. */
export function Gate() {
  const { ready, needsAuth } = useAuth()
  if (!ready) return <Splash message="Cargando…" />
  if (needsAuth) return <Login />
  return (
    <StoreProvider>
      <App />
    </StoreProvider>
  )
}

export function App() {
  const { status } = useStore()
  const isWide = useMediaQuery('(min-width: 1024px)')
  const [view, setView] = useState<View>('auto')

  const resolved: 'tablet' | 'mobile' =
    view === 'auto' ? (isWide ? 'tablet' : 'mobile') : view

  // keep theme-color in sync with the visible surface
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', resolved === 'tablet' ? '#0A0F1C' : '#F4F5F8')
  }, [resolved])

  if (status === 'loading') return <Splash message="Cargando tu hogar…" />

  return (
    <ToastProvider>
      {status === 'error' && (
        <div role="alert" style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1100,
          background: '#FF5A5A', color: '#fff', textAlign: 'center',
          fontSize: 13, fontWeight: 600, padding: '8px 12px',
        }}>
          No se pudo conectar con Supabase — mostrando datos locales. Revisa las variables de entorno.
        </div>
      )}
      {resolved === 'tablet' ? <DashboardTablet view={view} onChangeView={setView} /> : <MobileApp />}
      {isWide && resolved === 'mobile' && <ViewSwitch view={view} resolved={resolved} onChange={setView} />}
    </ToastProvider>
  )
}

function ViewSwitch({
  view,
  resolved,
  onChange,
}: {
  view: View
  resolved: 'tablet' | 'mobile'
  onChange: (v: View) => void
}) {
  return (
    <div
      role="group"
      aria-label="Cambiar vista"
      style={{
        position: 'fixed',
        top: 16,
        right: 16,
        zIndex: 800,
        display: 'flex',
        gap: 4,
        background: 'rgba(255,255,255,0.9)',
        backdropFilter: 'blur(8px)',
        borderRadius: 12,
        padding: 4,
        boxShadow: '0 6px 18px rgba(20,24,40,0.18)',
      }}
    >
      {(['tablet', 'mobile'] as const).map((v) => (
        <button
          key={v}
          type="button"
          className="pressable"
          aria-pressed={resolved === v}
          onClick={() => onChange(v)}
          style={{
            fontSize: 12,
            fontWeight: 700,
            padding: '7px 12px',
            borderRadius: 9,
            color: resolved === v ? '#fff' : '#6B7280',
            background: resolved === v ? '#1A1D26' : 'transparent',
          }}
        >
          {v === 'tablet' ? 'Tablet' : 'Móvil'}
        </button>
      ))}
      <button
        type="button"
        className="pressable"
        onClick={() => onChange('auto')}
        title="Volver a automático según el tamaño de pantalla"
        style={{
          fontSize: 12,
          fontWeight: 700,
          padding: '7px 10px',
          borderRadius: 9,
          color: view === 'auto' ? '#B57BFF' : '#B0B5C2',
        }}
      >
        Auto
      </button>
    </div>
  )
}
