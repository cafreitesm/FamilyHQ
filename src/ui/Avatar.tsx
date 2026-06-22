import { useStore } from '../data/store'

interface AvatarProps {
  memberId: string
  size?: number
  ring?: string
  /** show initials text (default true) */
  showInitials?: boolean
}

export function Avatar({ memberId, size = 26, ring, showInitials = true }: AvatarProps) {
  const { memberById } = useStore()
  const m = memberById(memberId)
  return (
    <span
      title={m.name}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: m.color,
        backgroundImage: m.photo ? `url(${m.photo})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: Math.round(size * 0.38),
        fontWeight: 700,
        color: '#fff',
        flexShrink: 0,
        border: ring ? `2px solid ${ring}` : undefined,
        boxSizing: 'border-box',
      }}
    >
      {!m.photo && showInitials ? m.initials : null}
    </span>
  )
}

/** Overlapping avatar stack */
export function AvatarStack({
  ids,
  size = 26,
  ring = '#172238',
  showInitials = true,
}: {
  ids: string[]
  size?: number
  ring?: string
  showInitials?: boolean
}) {
  return (
    <span style={{ display: 'inline-flex' }}>
      {ids.map((id, i) => (
        <span key={id} style={{ marginLeft: i === 0 ? 0 : -Math.round(size * 0.35) }}>
          <Avatar memberId={id} size={size} ring={ring} showInitials={showInitials} />
        </span>
      ))}
    </span>
  )
}
