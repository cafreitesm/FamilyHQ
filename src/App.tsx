import { useEffect, useState } from 'react'
import { ToastProvider } from './ui/Toast'
import { useStore } from './data/store'
import { useMediaQuery } from './ui/useMediaQuery'
import { DashboardTablet } from './views/DashboardTablet'
import { MobileApp } from './views/mobile/MobileApp'

type View = 'auto' | 'tablet' | 'mobile'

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
      {resolved === 'tablet' ? <DashboardTablet /> : <MobileApp />}
      {isWide && <ViewSwitch view={view} resolved={resolved} onChange={setView} />}
    </ToastProvider>
  )
}

function Splash({ message }: { message: string }) {
  return (
    <div style={{
      minHeight: '100dvh', display: 'grid', placeContent: 'center', gap: 16,
      background: '#0A0F1C', color: '#EAF0FA', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    }}>
      <div style={{
        width: 46, height: 46, borderRadius: 14, margin: '0 auto',
        background: 'linear-gradient(135deg,#4C8DFF,#B57BFF)',
      }} />
      <div style={{ fontSize: 14, color: '#9AA8BF' }}>{message}</div>
    </div>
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
