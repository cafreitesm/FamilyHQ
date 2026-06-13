import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number }

export function LockIcon({ size = 20, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...rest}>
      <rect x="5" y="11" width="14" height="9" rx="2" stroke="#B0B5C2" strokeWidth="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="#B0B5C2" strokeWidth="2" />
    </svg>
  )
}

function Stroke({ size = 20, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
      {children}
    </svg>
  )
}

export const PencilIcon = (p: P) => (
  <Stroke {...p}><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></Stroke>
)
export const TrashIcon = (p: P) => (
  <Stroke {...p}><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></Stroke>
)
export const PlusUserIcon = (p: P) => (
  <Stroke {...p}><circle cx="9" cy="8" r="4" /><path d="M3 20c0-3.3 2.7-6 6-6 1.5 0 2.9.5 4 1.4" /><path d="M19 14v6M16 17h6" /></Stroke>
)

export function TelegramIcon({ size = 24, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...rest}>
      <path d="M21.9 4.6 18.6 20c-.2 1-.9 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.25.25-.45.45-.9.45l.32-4.6 8.4-7.6c.36-.32-.08-.5-.56-.18l-10.4 6.5-4.5-1.4c-1-.3-1-1 .2-1.45l17.6-6.8c.8-.3 1.5.2 1.24 1.43Z" />
    </svg>
  )
}
