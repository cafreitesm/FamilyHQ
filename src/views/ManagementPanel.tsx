import { useEffect, useId, useState } from 'react'
import { useStore } from '../data/store'
import { useAuth } from '../data/auth'
import type { Member, Role, CategoryMeta, Badge } from '../data/types'
import { Avatar } from '../ui/Avatar'
import { BackIcon, CloseIcon } from '../ui/Icon'
import { PencilIcon, TrashIcon, PlusUserIcon, TelegramIcon } from '../ui/extra-icons'
import { useToast } from '../ui/Toast'
import { notifyTelegram } from '../data/telegram'
import { browserPermission, requestBrowserPermission, showBrowserNotification, browserNotifyAvailable } from '../ui/notifications'
import './management.css'

type Tab = 'perfiles' | 'categorias' | 'integraciones'

const ROLE_LABEL: Record<Role, string> = { adulto: 'Adulto', nino: 'Niño/a', invitado: 'Invitado' }
const SWATCHES = ['#4C8DFF', '#FF5C8A', '#B57BFF', '#2DD4A7', '#F4A23B', '#FF5A5A', '#E879F9', '#22B8CF', '#FFB020', '#7C5CFF']

export function ManagementPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('perfiles')
  const { session, signOut } = useAuth()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="mg-overlay" role="dialog" aria-modal="true" aria-label="Panel de gestión">
      <div className="mg-topbar">
        <button type="button" className="mg-iconbtn pressable" aria-label="Volver" onClick={onClose}>
          <BackIcon size={22} />
        </button>
        <h1 style={{ flex: 1 }}>Gestión</h1>
      </div>

      <div className="mg-body">
        <div className="segmented" role="group" aria-label="Sección" style={{ marginBottom: 20 }}>
          <button type="button" aria-pressed={tab === 'perfiles'} onClick={() => setTab('perfiles')}>Perfiles</button>
          <button type="button" aria-pressed={tab === 'categorias'} onClick={() => setTab('categorias')}>Categorías</button>
          <button type="button" aria-pressed={tab === 'integraciones'} onClick={() => setTab('integraciones')}>Integraciones</button>
        </div>

        {tab === 'perfiles' ? <Perfiles /> : tab === 'categorias' ? <CategoriasYBadges /> : <Integraciones />}

        {session && (
          <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
              Sesión: <b style={{ color: 'var(--text)' }}>{session.user.email}</b>
            </div>
            <button type="button" className="btn-ghost pressable" style={{ width: '100%', color: 'var(--c-salud)' }} onClick={() => signOut()}>
              Cerrar sesión
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function Perfiles() {
  const { members, removeMember, familyName, setFamilyName, familyId, currentUserId } = useStore()
  const toast = useToast()
  const [editing, setEditing] = useState<Member | 'new' | null>(null)
  const [fam, setFam] = useState(familyName)

  const onDelete = (m: Member) => {
    if (m.id === currentUserId) { toast.show('No puedes eliminar tu propio perfil'); return }
    if (window.confirm(`¿Eliminar el perfil de ${m.name}? Esta acción no se puede deshacer.`)) {
      removeMember(m.id)
      toast.show(`Perfil eliminado: ${m.name}`)
    }
  }

  const saveFamily = () => {
    const v = fam.trim()
    if (!v || v === familyName) return
    setFamilyName(v)
    toast.show('Nombre de familia actualizado')
  }

  const copyId = async () => {
    try { await navigator.clipboard.writeText(familyId); toast.show('ID de familia copiado') }
    catch { toast.show('No se pudo copiar') }
  }

  return (
    <>
      <div className="mg-section-title">Nombre de la familia</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
        <input className="field-input" value={fam} onChange={(e) => setFam(e.target.value)}
          onBlur={saveFamily} placeholder="Familia Freites" style={{ flex: 1 }} aria-label="Nombre de la familia" />
        <button type="button" className="btn-primary pressable" style={{ width: 'auto', padding: '0 18px' }} onClick={saveFamily}>
          Guardar
        </button>
      </div>

      {familyId && (
        <>
          <div className="mg-section-title">Invitar a la familia</div>
          <div className="field-help" style={{ marginTop: -4, marginBottom: 10 }}>
            Comparte este ID. Al registrarse, la otra persona elige “Unirme” y lo pega.
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
            <input className="field-input" readOnly value={familyId} aria-label="ID de la familia"
              onFocus={(e) => e.currentTarget.select()} style={{ flex: 1, fontFamily: 'monospace', fontSize: 12 }} />
            <button type="button" className="btn-primary pressable" style={{ width: 'auto', padding: '0 18px' }} onClick={copyId}>
              Copiar
            </button>
          </div>
        </>
      )}

      <div className="mg-section-title">Miembros de la familia · {members.length}</div>
      <button type="button" className="mg-add-btn pressable" onClick={() => setEditing('new')}>
        <PlusUserIcon size={20} /> Añadir perfil
      </button>

      {members.map((m) => (
        <div className="mg-member" key={m.id}>
          <Avatar memberId={m.id} size={46} />
          <div style={{ flex: 1 }}>
            <div className="mg-member-name">{m.name}</div>
            <div className="mg-member-meta">
              <span className="mg-role-tag" style={{ color: m.color, background: `${m.color}1f` }}>{ROLE_LABEL[m.role]}</span>
              {m.age != null ? ` · ${m.age} años` : ''}
            </div>
          </div>
          <div className="mg-row-actions">
            <button type="button" className="mg-row-btn pressable" aria-label={`Editar ${m.name}`} onClick={() => setEditing(m)}>
              <PencilIcon size={18} />
            </button>
            <button type="button" className="mg-row-btn danger pressable" aria-label={`Eliminar ${m.name}`} onClick={() => onDelete(m)}>
              <TrashIcon size={18} />
            </button>
          </div>
        </div>
      ))}

      {editing && <MemberEditModal member={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  const s = parts[0] ?? ''
  return (s[0]?.toUpperCase() ?? '') + (s[1]?.toLowerCase() ?? '')
}

function MemberEditModal({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const { addMember, updateMember } = useStore()
  const toast = useToast()
  const uid = useId()

  const [name, setName] = useState(member?.name ?? '')
  const [role, setRole] = useState<Role>(member?.role ?? 'nino')
  const [age, setAge] = useState<string>(member?.age != null ? String(member.age) : '')
  const [color, setColor] = useState(member?.color ?? SWATCHES[0])
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { setError('Escribe un nombre'); return }
    const base = {
      name: name.trim(),
      initials: initialsFrom(name),
      color,
      role,
      age: age ? Number(age) : undefined,
    }
    if (member) {
      updateMember({ ...member, ...base })
      toast.show(`Perfil actualizado: ${base.name}`)
    } else {
      addMember(base)
      toast.show(`Perfil creado: ${base.name}`)
    }
    onClose()
  }

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-labelledby={`${uid}-h`} onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <h2 id={`${uid}-h`} style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{member ? 'Editar perfil' : 'Nuevo perfil'}</h2>
          <button type="button" className="pressable" aria-label="Cerrar" onClick={onClose}
            style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeContent: 'center', color: 'var(--text-faint)', background: '#F0F1F4' }}>
            <CloseIcon size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span aria-hidden style={{ width: 56, height: 56, borderRadius: '50%', background: color, color: '#fff', fontSize: 18, fontWeight: 700, display: 'grid', placeContent: 'center', flexShrink: 0 }}>
            {initialsFrom(name) || '?'}
          </span>
          <div style={{ flex: 1 }}>
            <label className="field-label" htmlFor={`${uid}-n`}>Nombre *</label>
            <input id={`${uid}-n`} className="field-input" value={name} autoFocus
              onChange={(e) => { setName(e.target.value); if (error) setError('') }}
              aria-invalid={!!error} aria-describedby={error ? `${uid}-e` : undefined} />
            {error && <div className="field-error" id={`${uid}-e`} role="alert">{error}</div>}
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <span className="field-label">Rol</span>
          <div className="segmented" role="group" aria-label="Rol">
            {(['adulto', 'nino', 'invitado'] as Role[]).map((r) => (
              <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)} style={{ ['--seg-active' as string]: color }}>
                {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
          <div className="field-help">
            {role === 'adulto' ? 'Puede crear, editar y reasignar tareas y gestionar la familia.' : role === 'nino' ? 'Puede ver y marcar sus tareas como completadas.' : 'Acceso de solo lectura.'}
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="field-label" htmlFor={`${uid}-age`}>Edad (opcional)</label>
          <input id={`${uid}-age`} className="field-input" type="number" inputMode="numeric" min={0} max={120}
            value={age} onChange={(e) => setAge(e.target.value)} style={{ maxWidth: 140 }} />
        </div>

        <div style={{ marginBottom: 24 }}>
          <span className="field-label">Color</span>
          <div className="mg-swatches">
            {SWATCHES.map((c) => (
              <button key={c} type="button" className="mg-swatch pressable" aria-pressed={color === c} aria-label={`Color ${c}`} onClick={() => setColor(c)} style={{ background: c }} />
            ))}
          </div>
        </div>

        <button type="submit" className="btn-primary pressable">{member ? 'Guardar cambios' : 'Crear perfil'}</button>
      </form>
    </div>
  )
}

function CategoriasYBadges() {
  const { categories, removeCategory, badges, removeBadge } = useStore()
  const toast = useToast()
  const [editCat, setEditCat] = useState<CategoryMeta | 'new' | null>(null)
  const [editBadge, setEditBadge] = useState<Badge | 'new' | null>(null)

  const onDeleteCat = (c: CategoryMeta) => {
    if (window.confirm(`¿Eliminar la categoría "${c.label}"? Las tareas existentes la conservarán.`)) {
      removeCategory(c.id)
      toast.show(`Categoría eliminada: ${c.label}`)
    }
  }
  const onDeleteBadge = (b: Badge) => {
    if (window.confirm(`¿Eliminar la insignia "${b.label}"?`)) {
      removeBadge(b.id)
      toast.show(`Insignia eliminada: ${b.label}`)
    }
  }

  return (
    <>
      <div className="mg-section-title">Categorías · {categories.length}</div>
      <div className="field-help" style={{ marginTop: -4, marginBottom: 12 }}>
        Los puntos de cada tarea se asignan automáticamente según su categoría.
      </div>
      <button type="button" className="mg-add-btn pressable" onClick={() => setEditCat('new')}>
        <PlusUserIcon size={20} /> Añadir categoría
      </button>
      {categories.map((c) => (
        <div className="mg-member" key={c.id}>
          <span aria-hidden style={{ width: 34, height: 34, borderRadius: 10, background: c.color, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div className="mg-member-name">{c.label}</div>
            <div className="mg-member-meta">{c.points} {c.points === 1 ? 'punto' : 'puntos'} por tarea</div>
          </div>
          <div className="mg-row-actions">
            <button type="button" className="mg-row-btn pressable" aria-label={`Editar ${c.label}`} onClick={() => setEditCat(c)}><PencilIcon size={18} /></button>
            <button type="button" className="mg-row-btn danger pressable" aria-label={`Eliminar ${c.label}`} onClick={() => onDeleteCat(c)}><TrashIcon size={18} /></button>
          </div>
        </div>
      ))}

      <div className="mg-section-title" style={{ marginTop: 26 }}>Insignias · {badges.length}</div>
      <div className="field-help" style={{ marginTop: -4, marginBottom: 12 }}>
        Cada insignia se desbloquea al alcanzar sus puntos (ponderación) en la semana.
      </div>
      <button type="button" className="mg-add-btn pressable" onClick={() => setEditBadge('new')}>
        <PlusUserIcon size={20} /> Añadir insignia
      </button>
      {badges.map((b) => (
        <div className="mg-member" key={b.id}>
          <span aria-hidden style={{ width: 34, height: 34, borderRadius: '50%', background: `linear-gradient(135deg,${b.gradient[0]},${b.gradient[1]})`, display: 'grid', placeContent: 'center', fontSize: 17, flexShrink: 0 }}>{b.emoji}</span>
          <div style={{ flex: 1 }}>
            <div className="mg-member-name">{b.label}</div>
            <div className="mg-member-meta">{b.threshold} puntos</div>
          </div>
          <div className="mg-row-actions">
            <button type="button" className="mg-row-btn pressable" aria-label={`Editar ${b.label}`} onClick={() => setEditBadge(b)}><PencilIcon size={18} /></button>
            <button type="button" className="mg-row-btn danger pressable" aria-label={`Eliminar ${b.label}`} onClick={() => onDeleteBadge(b)}><TrashIcon size={18} /></button>
          </div>
        </div>
      ))}

      {editCat && <CategoryEditModal category={editCat === 'new' ? null : editCat} onClose={() => setEditCat(null)} />}
      {editBadge && <BadgeEditModal badge={editBadge === 'new' ? null : editBadge} onClose={() => setEditBadge(null)} />}
    </>
  )
}

function CategoryEditModal({ category, onClose }: { category: CategoryMeta | null; onClose: () => void }) {
  const { addCategory, updateCategory } = useStore()
  const toast = useToast()
  const uid = useId()
  const [label, setLabel] = useState(category?.label ?? '')
  const [color, setColor] = useState(category?.color ?? SWATCHES[0])
  const [points, setPoints] = useState<string>(category ? String(category.points) : '2')
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!label.trim()) { setError('Escribe un nombre'); return }
    const pts = Math.max(0, Math.min(99, Number(points) || 0))
    if (category) {
      updateCategory({ ...category, label: label.trim(), color, points: pts })
      toast.show(`Categoría actualizada: ${label.trim()}`)
    } else {
      addCategory({ label: label.trim(), color, points: pts })
      toast.show(`Categoría creada: ${label.trim()}`)
    }
    onClose()
  }

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-labelledby={`${uid}-h`} onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <h2 id={`${uid}-h`} style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{category ? 'Editar categoría' : 'Nueva categoría'}</h2>
          <button type="button" className="pressable" aria-label="Cerrar" onClick={onClose} style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeContent: 'center', color: 'var(--text-faint)', background: '#F0F1F4' }}>
            <CloseIcon size={20} />
          </button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="field-label" htmlFor={`${uid}-l`}>Nombre *</label>
          <input id={`${uid}-l`} className="field-input" value={label} autoFocus
            onChange={(e) => { setLabel(e.target.value); if (error) setError('') }}
            aria-invalid={!!error} aria-describedby={error ? `${uid}-e` : undefined} />
          {error && <div className="field-error" id={`${uid}-e`} role="alert">{error}</div>}
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="field-label" htmlFor={`${uid}-p`}>Puntos por tarea</label>
          <input id={`${uid}-p`} className="field-input" type="number" inputMode="numeric" min={0} max={99}
            value={points} onChange={(e) => setPoints(e.target.value)} style={{ maxWidth: 140 }} />
        </div>

        <div style={{ marginBottom: 24 }}>
          <span className="field-label">Color</span>
          <div className="mg-swatches">
            {SWATCHES.map((c) => (
              <button key={c} type="button" className="mg-swatch pressable" aria-pressed={color === c} aria-label={`Color ${c}`} onClick={() => setColor(c)} style={{ background: c }} />
            ))}
          </div>
        </div>

        <button type="submit" className="btn-primary pressable">{category ? 'Guardar cambios' : 'Crear categoría'}</button>
      </form>
    </div>
  )
}

function BadgeEditModal({ badge, onClose }: { badge: Badge | null; onClose: () => void }) {
  const { addBadge, updateBadge } = useStore()
  const toast = useToast()
  const uid = useId()
  const [label, setLabel] = useState(badge?.label ?? '')
  const [emoji, setEmoji] = useState(badge?.emoji ?? '🏅')
  const [color, setColor] = useState(badge?.gradient[0] ?? SWATCHES[2])
  const [threshold, setThreshold] = useState<string>(badge ? String(badge.threshold) : '50')
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!label.trim()) { setError('Escribe un nombre'); return }
    const th = Math.max(0, Math.min(9999, Number(threshold) || 0))
    const gradient: [string, string] = [color, color]
    if (badge) {
      updateBadge({ ...badge, label: label.trim(), emoji: emoji.trim() || '🏅', gradient, threshold: th })
      toast.show(`Insignia actualizada: ${label.trim()}`)
    } else {
      addBadge({ label: label.trim(), emoji: emoji.trim() || '🏅', gradient, threshold: th })
      toast.show(`Insignia creada: ${label.trim()}`)
    }
    onClose()
  }

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-labelledby={`${uid}-h`} onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <h2 id={`${uid}-h`} style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{badge ? 'Editar insignia' : 'Nueva insignia'}</h2>
          <button type="button" className="pressable" aria-label="Cerrar" onClick={onClose} style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeContent: 'center', color: 'var(--text-faint)', background: '#F0F1F4' }}>
            <CloseIcon size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span aria-hidden style={{ width: 56, height: 56, borderRadius: '50%', background: `linear-gradient(135deg,${color},${color})`, display: 'grid', placeContent: 'center', fontSize: 26, flexShrink: 0 }}>{emoji || '🏅'}</span>
          <div style={{ flex: 1 }}>
            <label className="field-label" htmlFor={`${uid}-e2`}>Emoji</label>
            <input id={`${uid}-e2`} className="field-input" value={emoji} maxLength={2}
              onChange={(e) => setEmoji(e.target.value)} style={{ maxWidth: 90 }} />
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="field-label" htmlFor={`${uid}-l`}>Nombre *</label>
          <input id={`${uid}-l`} className="field-input" value={label}
            onChange={(e) => { setLabel(e.target.value); if (error) setError('') }}
            aria-invalid={!!error} aria-describedby={error ? `${uid}-er` : undefined} />
          {error && <div className="field-error" id={`${uid}-er`} role="alert">{error}</div>}
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="field-label" htmlFor={`${uid}-t`}>Puntos para desbloquear (ponderación)</label>
          <input id={`${uid}-t`} className="field-input" type="number" inputMode="numeric" min={0} max={9999}
            value={threshold} onChange={(e) => setThreshold(e.target.value)} style={{ maxWidth: 160 }} />
        </div>

        <div style={{ marginBottom: 24 }}>
          <span className="field-label">Color</span>
          <div className="mg-swatches">
            {SWATCHES.map((c) => (
              <button key={c} type="button" className="mg-swatch pressable" aria-pressed={color === c} aria-label={`Color ${c}`} onClick={() => setColor(c)} style={{ background: c }} />
            ))}
          </div>
        </div>

        <button type="submit" className="btn-primary pressable">{badge ? 'Guardar cambios' : 'Crear insignia'}</button>
      </form>
    </div>
  )
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch pressable" onClick={() => onChange(!checked)} />
  )
}

function Integraciones() {
  const { telegram, setTelegram } = useStore()
  const toast = useToast()
  const [botToken, setBotToken] = useState(telegram.botToken)
  const [chatId, setChatId] = useState(telegram.chatId)
  const [error, setError] = useState('')

  const connect = () => {
    if (!botToken.trim() || !chatId.trim()) { setError('Rellena el token del bot y el Chat ID'); return }
    setTelegram({ connected: true, botToken: botToken.trim(), chatId: chatId.trim() })
    toast.show('Telegram conectado')
  }
  const disconnect = () => {
    if (window.confirm('¿Desconectar el bot de Telegram?')) {
      setTelegram({ connected: false })
      toast.show('Telegram desconectado')
    }
  }
  const setNotify = (key: keyof typeof telegram.notify, v: boolean) =>
    setTelegram({ notify: { ...telegram.notify, [key]: v } })

  const NOTIFY: { key: keyof typeof telegram.notify; label: string; sub: string }[] = [
    { key: 'events', label: 'Eventos próximos', sub: 'Aviso antes de eventos del calendario' },
    { key: 'tasks', label: 'Tareas próximas', sub: 'Recordatorio de tareas asignadas' },
    { key: 'overdue', label: 'Tareas vencidas', sub: 'Aviso cuando una tarea pasa de fecha' },
    { key: 'dailySummary', label: 'Resumen diario', sub: 'Cada mañana, qué toca hoy' },
    { key: 'weeklySummary', label: 'Resumen semanal', sub: 'Puntos y tareas completadas' },
  ]

  return (
    <>
      <div className="mg-section-title">Integraciones disponibles</div>
      <div className="mg-integration">
        <div className="mg-int-head">
          <span className="mg-int-logo"><TelegramIcon size={24} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Telegram</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Notificaciones y crear tareas por chat</div>
          </div>
          <span className={`mg-status ${telegram.connected ? 'on' : 'off'}`}>{telegram.connected ? 'Conectado' : 'Desconectado'}</span>
        </div>

        {!telegram.connected ? (
          <>
            <div style={{ marginBottom: 14 }}>
              <label className="field-label" htmlFor="tg-token">Bot Token</label>
              <input id="tg-token" className="field-input" value={botToken} placeholder="123456:ABC-DEF…"
                onChange={(e) => { setBotToken(e.target.value); if (error) setError('') }} autoComplete="off" />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label className="field-label" htmlFor="tg-chat">Chat ID</label>
              <input id="tg-chat" className="field-input" value={chatId} placeholder="-100123456789"
                onChange={(e) => { setChatId(e.target.value); if (error) setError('') }} autoComplete="off" />
              {error && <div className="field-error" role="alert">{error}</div>}
              <div className="field-help">Crea un bot con @BotFather y pega aquí su token y el Chat ID del grupo familiar.</div>
            </div>
            <button type="button" className="btn-primary pressable" onClick={connect}>Conectar Telegram</button>
          </>
        ) : (
          <>
            <div className="mg-info" style={{ marginTop: 0, marginBottom: 16 }}>
              Bot conectado · Token <code>{telegram.botToken.slice(0, 6)}…</code> · Chat <code>{telegram.chatId}</code>
            </div>
            <div className="mg-section-title" style={{ margin: '4px 0 4px' }}>Notificaciones</div>
            {NOTIFY.map((n) => (
              <div className="mg-toggle-row" key={n.key}>
                <div>
                  <div className="mg-toggle-label">{n.label}</div>
                  <div className="mg-toggle-sub">{n.sub}</div>
                </div>
                <Switch checked={telegram.notify[n.key]} onChange={(v) => setNotify(n.key, v)} label={n.label} />
              </div>
            ))}

            <div className="mg-info">
              <b>Comandos del bot</b><br />
              <code>Crear tarea: sacar basura mañana 20:00 César, valor 1</code><br />
              <code>Añadir evento: pediatra Antonella viernes 10:30</code><br />
              <code>Marcar completada: limpiar cocina</code>
            </div>

            <button type="button" className="btn-primary pressable" style={{ marginTop: 14 }} onClick={async () => {
              const ok = await notifyTelegram('✅ Mensaje de prueba desde FamilyHQ')
              toast.show(ok ? 'Mensaje enviado a Telegram' : 'No se pudo enviar (revisa la Edge Function)')
            }}>
              Enviar mensaje de prueba
            </button>
            <button type="button" className="btn-ghost pressable" style={{ width: '100%', marginTop: 8, color: 'var(--c-salud)' }} onClick={disconnect}>
              Desconectar
            </button>
          </>
        )}
      </div>

      <BrowserNotifCard />
    </>
  )
}

function BrowserNotifCard() {
  const toast = useToast()
  const [perm, setPerm] = useState<NotificationPermission>(browserPermission())

  const enable = async () => {
    const p = await requestBrowserPermission()
    setPerm(p)
    if (p === 'granted') {
      showBrowserNotification('Notificaciones activadas', 'Te avisaremos de tareas y eventos nuevos.')
      toast.show('Notificaciones del navegador activadas')
    } else {
      toast.show('Permiso de notificaciones denegado')
    }
  }

  const label = !browserNotifyAvailable()
    ? 'No disponible en este navegador'
    : perm === 'granted' ? 'Activadas' : perm === 'denied' ? 'Bloqueadas' : 'Desactivadas'

  return (
    <div className="mg-integration">
      <div className="mg-int-head">
        <span className="mg-int-logo" style={{ background: 'linear-gradient(135deg,#B57BFF,#7C5CFF)' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" />
          </svg>
        </span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>Notificaciones del navegador</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Avisos al crear tareas y eventos</div>
        </div>
        <span className={`mg-status ${perm === 'granted' ? 'on' : 'off'}`}>{label}</span>
      </div>
      {perm !== 'granted' && browserNotifyAvailable() && (
        <button type="button" className="btn-primary pressable" onClick={enable} disabled={perm === 'denied'} style={{ opacity: perm === 'denied' ? 0.6 : 1 }}>
          {perm === 'denied' ? 'Permiso bloqueado — actívalo en el navegador' : 'Activar notificaciones'}
        </button>
      )}
    </div>
  )
}
