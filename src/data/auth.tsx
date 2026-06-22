import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, isSupabaseEnabled } from './supabase'
import { resetHouseholdCache } from './db'

interface AuthValue {
  ready: boolean
  session: Session | null
  user: User | null
  /** Supabase configured but no active session → show login */
  needsAuth: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string, name: string, familyName: string, familyId: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!isSupabaseEnabled)
  const [session, setSession] = useState<Session | null>(null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const value: AuthValue = {
    ready,
    session,
    user: session?.user ?? null,
    needsAuth: isSupabaseEnabled && !session,
    signIn: async (email, password) => {
      if (!supabase) return {}
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return error ? { error: error.message } : {}
    },
    signUp: async (email, password, name, familyName, familyId) => {
      if (!supabase) return {}
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name, family_name: familyName, family_id: familyId } },
      })
      return error ? { error: error.message } : {}
    },
    signOut: async () => {
      resetHouseholdCache()
      await supabase?.auth.signOut()
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
