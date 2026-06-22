import { useStore } from '../../data/store'
import { LockIcon } from '../../ui/extra-icons'

const ROLE_LABEL = { adulto: 'Adulto', nino: 'Niño/a', invitado: 'Invitado' } as const

export function Perfil() {
  const { pointsByMember, rewards, badges, currentUser, currentUserId, familyName } = useStore()
  const m = currentUser
  const pts = pointsByMember[currentUserId] ?? 0
  const next = rewards[0]
  const pct = next ? Math.min(100, Math.round((pts / next.cost) * 100)) : 0
  const missing = next ? Math.max(0, next.cost - pts) : 0

  return (
    <>
      {/* header bleeds to the very top — render outside the padded scroll via negative margins */}
      <div className="m-profile-head" style={{ margin: '-20px -18px 0', marginTop: 'calc(-1 * max(20px, env(safe-area-inset-top)))' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            aria-hidden
            style={{
              width: 64, height: 64, borderRadius: '50%', border: '3px solid rgba(255,255,255,.5)',
              display: 'grid', placeContent: 'center', fontSize: 22, fontWeight: 800,
              background: m.photo ? `center/cover no-repeat url(${m.photo})` : 'rgba(255,255,255,.22)',
            }}
          >
            {!m.photo && m.initials}
          </span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: -0.4 }}>{m.name}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <span className="m-profile-tag">{ROLE_LABEL[m.role]}{m.age != null ? ` · ${m.age} años` : ''}</span>
              <span className="m-profile-tag">{familyName}</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <section className="m-points-card" style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Puntos esta semana</div>
              <div className="m-num" style={{ fontSize: 40, fontWeight: 800, lineHeight: 1, color: 'var(--c-antonella)', marginTop: 4 }}>{pts}</div>
            </div>
            {next && (
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Próxima recompensa</div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{next.label} {next.emoji}</div>
              </div>
            )}
          </div>
          <div style={{ height: 10, borderRadius: 99, background: '#EFEAFB', overflow: 'hidden' }}>
            <div className="m-bar-fill" style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg,#B57BFF,#FF5C8A)' }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            {next ? <>Te faltan <b style={{ color: 'var(--text)' }}>{missing} pts</b> para desbloquearla</> : 'Crea recompensas en Gestión → Recompensas'}
          </div>
        </section>

        <h2 className="m-section-title" style={{ marginBottom: 12 }}>Insignias</h2>
        <div className="m-badge-grid" style={{ marginBottom: 20 }}>
          {badges.map((b) => (
            <div className={`m-badge${b.earned ? '' : ' locked'}`} key={b.id}>
              <div className="m-badge-emoji" style={{ background: b.earned ? `linear-gradient(135deg,${b.gradient[0]},${b.gradient[1]})` : '#E1E3EB' }}>
                {b.earned ? b.emoji : <LockIcon size={20} />}
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: b.earned ? 'var(--text)' : '#B0B5C2' }}>{b.label}</div>
            </div>
          ))}
        </div>

        <h2 className="m-section-title" style={{ marginBottom: 12 }}>Recompensas</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rewards.map((r) => (
            <div className="m-row" key={r.id} style={{ borderRadius: 16 }}>
              <span style={{ width: 36, height: 36, borderRadius: 11, background: 'rgba(181,123,255,.13)', display: 'grid', placeContent: 'center', fontSize: 18 }}>{r.emoji}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{r.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.detail}</div>
              </div>
              <span className="m-num" style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-antonella)' }}>{r.cost} pts</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
