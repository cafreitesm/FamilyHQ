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
        background: '#F6EEE3',
        color: '#26221E',
        fontFamily: "'Geist', system-ui, sans-serif",
      }}
    >
      <BrandLogo size={64} radius={18} />
      <FamilyHQWordmark size={24} />
      <div style={{ fontSize: 14, color: '#6E6459' }}>{message}</div>
    </div>
  )
}
