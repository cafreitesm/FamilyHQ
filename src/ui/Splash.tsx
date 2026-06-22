import { BrandLogo, FamilyHQWordmark } from './Icon'

export function Splash({ message }: { message: string }) {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeContent: 'center',
        justifyItems: 'center',
        gap: 16,
        background: '#0A0F1C',
        color: '#EAF0FA',
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      }}
    >
      <BrandLogo size={64} radius={18} />
      <FamilyHQWordmark size={24} light />
      <div style={{ fontSize: 14, color: '#9AA8BF' }}>{message}</div>
    </div>
  )
}
