import { useState } from 'react'
import { useAuth } from '../data/auth'
import { BrandLogo, FamilyHQWordmark } from '../ui/Icon'

export function Login() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [signupKind, setSignupKind] = useState<'create' | 'join'>('create')
  const [name, setName] = useState('')
  const [familyName, setFamilyName] = useState('')
  const [familyId, setFamilyId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (!email.trim() || !password) {
      setError('Introduce email y contraseña')
      return
    }
    if (mode === 'up') {
      if (!name.trim()) { setError('Escribe tu nombre'); return }
      if (signupKind === 'join' && !familyId.trim()) { setError('Pega el ID de la familia'); return }
    }
    setBusy(true)
    const res = mode === 'in'
      ? await signIn(email.trim(), password)
      : await signUp(
          email.trim(), password, name.trim(),
          signupKind === 'create' ? familyName.trim() : '',
          signupKind === 'join' ? familyId.trim() : '',
        )
    setBusy(false)
    if (res.error) setError(res.error)
    else if (mode === 'up') setInfo('Cuenta creada. Revisa tu email para confirmar y luego inicia sesión.')
  }

  return (
    <div style={{
      minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24,
      background: 'linear-gradient(160deg,#0A0F1C,#16213B)',
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    }}>
      <form onSubmit={submit} style={{
        width: '100%', maxWidth: 380, background: '#fff', borderRadius: 24, padding: 28,
        boxShadow: '0 30px 70px rgba(0,0,0,.4)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <BrandLogo size={46} radius={14} />
          <div>
            <FamilyHQWordmark size={20} />
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Centro de mando familiar</div>
          </div>
        </div>

        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 18px' }}>
          {mode === 'in' ? 'Inicia sesión' : 'Crea tu cuenta'}
        </h1>

        {mode === 'up' && (
          <>
            <div className="segmented" role="group" aria-label="Tipo de cuenta" style={{ marginBottom: 14 }}>
              <button type="button" aria-pressed={signupKind === 'create'} onClick={() => { setSignupKind('create'); setError('') }}>Crear familia</button>
              <button type="button" aria-pressed={signupKind === 'join'} onClick={() => { setSignupKind('join'); setError('') }}>Unirme</button>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label className="field-label" htmlFor="lg-name">Tu nombre</label>
              <input id="lg-name" className="field-input" type="text" autoComplete="name"
                value={name} onChange={(e) => setName(e.target.value)} placeholder="Adolfo" />
            </div>
            {signupKind === 'create' ? (
              <div style={{ marginBottom: 14 }}>
                <label className="field-label" htmlFor="lg-family">Nombre de la familia</label>
                <input id="lg-family" className="field-input" type="text" autoComplete="off"
                  value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="Familia Freites" />
              </div>
            ) : (
              <div style={{ marginBottom: 14 }}>
                <label className="field-label" htmlFor="lg-fid">ID de la familia</label>
                <input id="lg-fid" className="field-input" type="text" autoComplete="off"
                  value={familyId} onChange={(e) => setFamilyId(e.target.value)} placeholder="Pega el ID que te compartieron" />
                <div className="field-help">Pídeselo al administrador de tu familia (Gestión → ID de la familia).</div>
              </div>
            )}
          </>
        )}

        <div style={{ marginBottom: 14 }}>
          <label className="field-label" htmlFor="lg-email">Email</label>
          <input id="lg-email" className="field-input" type="email" autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" />
        </div>
        <div style={{ marginBottom: 18 }}>
          <label className="field-label" htmlFor="lg-pass">Contraseña</label>
          <input id="lg-pass" className="field-input" type="password"
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>

        {error && <div className="field-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
        {info && <div className="field-help" style={{ marginBottom: 12, color: 'var(--c-hogar)' }}>{info}</div>}

        <button type="submit" className="btn-primary pressable" disabled={busy} style={{ opacity: busy ? 0.6 : 1 }}>
          {busy ? 'Un momento…' : mode === 'in' ? 'Entrar' : 'Registrarme'}
        </button>

        <button type="button" className="btn-ghost pressable" style={{ width: '100%', marginTop: 10 }}
          onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(''); setInfo('') }}>
          {mode === 'in' ? '¿No tienes cuenta? Crear una' : '¿Ya tienes cuenta? Inicia sesión'}
        </button>
      </form>
    </div>
  )
}
