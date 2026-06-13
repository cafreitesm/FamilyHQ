export function Splash({ message }: { message: string }) {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeContent: 'center',
        gap: 16,
        background: '#0A0F1C',
        color: '#EAF0FA',
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: 46,
          height: 46,
          borderRadius: 14,
          margin: '0 auto',
          background: 'linear-gradient(135deg,#4C8DFF,#B57BFF)',
        }}
      />
      <div style={{ fontSize: 14, color: '#9AA8BF' }}>{message}</div>
    </div>
  )
}
