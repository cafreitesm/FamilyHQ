import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number; title?: string }

function Base({ size = 24, title, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  )
}

export const HomeIcon = (p: IconProps) => (
  <Base {...p}><path d="M3 11 12 4l9 7" /><path d="M5 10v9h14v-9" /></Base>
)
export const CalendarIcon = (p: IconProps) => (
  <Base {...p}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 9h18M8 3v4M16 3v4" /></Base>
)
export const TasksIcon = (p: IconProps) => (
  <Base {...p}><path d="M4 7h16M4 12h16M4 17h10" /></Base>
)
export const UserIcon = (p: IconProps) => (
  <Base {...p}><circle cx="12" cy="8" r="4" /><path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" /></Base>
)
export const PlusIcon = (p: IconProps) => (
  <Base {...p}><path d="M12 5v14M5 12h14" /></Base>
)
export const CheckIcon = (p: IconProps) => (
  <Base {...p}><path d="M20 6 9 17l-5-5" /></Base>
)
export const FilterIcon = (p: IconProps) => (
  <Base {...p}><path d="M3 6h18M6 12h12M10 18h4" /></Base>
)
export const AlertIcon = (p: IconProps) => (
  <Base {...p}><path d="M12 3 2 20h20L12 3z" /><path d="M12 10v4M12 17h.01" /></Base>
)
export const ChevronLeftIcon = (p: IconProps) => (
  <Base {...p}><path d="m15 18-6-6 6-6" /></Base>
)
export const ChevronRightIcon = (p: IconProps) => (
  <Base {...p}><path d="m9 18 6-6-6-6" /></Base>
)
export const CloseIcon = (p: IconProps) => (
  <Base {...p}><path d="M18 6 6 18M6 6l12 12" /></Base>
)
export const SettingsIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </Base>
)
export const BackIcon = (p: IconProps) => (
  <Base {...p}><path d="M19 12H5M12 19l-7-7 7-7" /></Base>
)
export const SunIcon = ({ size = 24, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...rest}>
    <circle cx="12" cy="12" r="5" fill="#FFC53D" />
    <g stroke="#FFC53D" strokeWidth="2" strokeLinecap="round">
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
    </g>
  </svg>
)
export const HouseLogoIcon = ({ size = 24, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...rest}>
    <path d="M3 11.2 12 4l9 7.2" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 10v9.2c0 .5.4.8.8.8H18.2c.4 0 .8-.3.8-.8V10" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="9.6" y="13.2" width="4.8" height="6.8" rx="1" fill="#fff" />
  </svg>
)

export const RefreshIcon = ({ size, ...rest }: IconProps) => (
  <Base size={size} {...rest}>
    <path d="M21 12a9 9 0 1 1-2.64-6.36M21 4v5h-5" />
  </Base>
)
export const FullscreenIcon = ({ size, ...rest }: IconProps) => (
  <Base size={size} {...rest}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M3 16v3a2 2 0 0 0 2 2h3" />
  </Base>
)
export const FullscreenExitIcon = ({ size, ...rest }: IconProps) => (
  <Base size={size} {...rest}>
    <path d="M8 3v3a2 2 0 0 1-2 2H3M16 3v3a2 2 0 0 0 2 2h3M16 21v-3a2 2 0 0 1 2-2h3M8 21v-3a2 2 0 0 0-2-2H3" />
  </Base>
)

/** Degradado de marca FamilyHQ (atardecer coral→magenta). */
export const FAMILY_GRADIENT = 'linear-gradient(150deg,#FF8A5C 0%,#FF5C8A 55%,#C44FD0 100%)'

/** Glifo de marca: techo (hogar/HQ) + familia reunida bajo el mismo techo. */
export const FamilyHQGlyph = ({ size = 24, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden {...rest}>
    <path d="M16 50 L50 22 L84 50" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle cx="38" cy="64" r="9" fill="#fff" />
    <circle cx="62" cy="64" r="9" fill="rgba(255,255,255,.6)" />
    <path d="M24 84 C24 75 30 70 38 70 C46 70 52 75 52 84" fill="#fff" />
    <path d="M48 84 C48 75 54 70 62 70 C70 70 76 75 76 84" fill="rgba(255,255,255,.6)" />
  </svg>
)

/** Marca completa: cuadrado redondeado con degradado + glifo. */
export const BrandLogo = ({ size = 46, radius }: { size?: number; radius?: number }) => (
  <div
    aria-hidden
    style={{
      width: size, height: size, flexShrink: 0,
      borderRadius: radius ?? Math.round(size * 0.3),
      background: FAMILY_GRADIENT,
      display: 'grid', placeContent: 'center',
      boxShadow: '0 8px 18px rgba(220,90,140,.3)',
    }}
  >
    <FamilyHQGlyph size={Math.round(size * 0.62)} />
  </div>
)

/** Wordmark "FamilyHQ" con HQ en degradado. */
export const FamilyHQWordmark = ({ size = 18, light = false }: { size?: number; light?: boolean }) => (
  <span style={{ fontFamily: "'Geist', system-ui, sans-serif", fontWeight: 700, fontSize: size, letterSpacing: -0.5 }}>
    <span style={{ color: light ? '#fff' : '#26221E' }}>Family</span>
    <span style={{ background: 'linear-gradient(135deg,#FF8A5C,#C44FD0)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>HQ</span>
  </span>
)

// ---- iconos del dashboard tablet (estilo marco) ----
export const TodayIcon = (p: IconProps) => (
  <Base {...p}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /><rect x="8" y="13" width="4" height="4" rx="0.5" /></Base>
)
export const ThermometerIcon = (p: IconProps) => (
  <Base {...p}><path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z" /></Base>
)
export const MoonIcon = (p: IconProps) => (
  <Base {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /></Base>
)
export const CartIcon = (p: IconProps) => (
  <Base {...p}><path d="M3 4h2l2.4 11h10.2L20 8H6.3" /><circle cx="9" cy="19" r="1.4" /><circle cx="17" cy="19" r="1.4" /></Base>
)
export const PhoneIcon = (p: IconProps) => (
  <Base {...p}><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></Base>
)
