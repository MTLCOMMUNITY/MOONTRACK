import {
  createContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { toast } from 'sonner'
import {
  IDLE_MS,
  idleFor,
  isAuthKey,
  sessionOwner,
  signInUrl,
  touch,
} from '@/lib/session'
import { supabase } from '@/lib/supabase'

interface SupabaseContextType {
  session: Session | null
  user: User | null
  loading: boolean
  signOut: () => Promise<void>
}

if (typeof window !== 'undefined') {
  const hash = window.location.hash
  const search = window.location.search
  // Remember whether this is a new partner (invite) or a password reset,
  // so the set-password page can greet them the right way.
  try {
    if (hash.includes('type=invite') || search.includes('type=invite'))
      sessionStorage.setItem('mt-auth-flow', 'invite')
    else if (hash.includes('type=recovery') || search.includes('type=recovery'))
      sessionStorage.setItem('mt-auth-flow', 'recovery')
  } catch {
    // storage blocked: the page falls back to the reset wording
  }
  if (
    (hash.includes('type=invite') ||
      hash.includes('type=recovery') ||
      search.includes('type=invite')) &&
    !window.location.pathname.includes('/update-password')
  ) {
    // Preserve both search params (for PKCE code) and hash (for implicit flow)
    window.location.href = '/update-password' + search + hash
  }
}

const SupabaseContext = createContext<SupabaseContextType | undefined>(
  undefined
)

const WARNING_MS = 60 * 1000 // 1 minute before signing out

export function SupabaseProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  const signOut = useCallback(async () => {
    const { pathname, search } = window.location
    await supabase.auth.signOut()
    window.location.href = signInUrl(pathname + search)
  }, [])

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN') touch()
      setSession(session)

      // When a user clicks an invite link or forgot password link,
      // Supabase fires the PASSWORD_RECOVERY event.
      if (event === 'PASSWORD_RECOVERY') {
        if (!window.location.pathname.includes('/update-password')) {
          window.location.href = '/update-password'
        } else {
          // Clean up the URL without a full reload so we don't interrupt Supabase's session saving
          window.history.replaceState({}, document.title, '/update-password')
        }
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // Another tab signed out, or someone else signed in there. This tab must not keep the old page.
  const owner = session?.user.id
  useEffect(() => {
    if (!owner) return
    const changed = (e: StorageEvent) => {
      if (!isAuthKey(e.key) || sessionOwner(e.newValue) === owner) return
      const { pathname, search } = window.location
      if (e.newValue) window.location.reload()
      else window.location.href = signInUrl(pathname + search)
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [owner])

  // Signs out after 5 minutes with nobody using any tab.
  useEffect(() => {
    if (!owner) return
    let timer = 0
    let wrote = 0
    let warned = false
    let over = false

    const check = () => {
      window.clearTimeout(timer)
      if (over) return
      const idle = idleFor()
      if (idle >= IDLE_MS) {
        over = true
        toast.error('Signed out after 5 minutes without activity.')
        signOut()
        return
      }
      const left = IDLE_MS - idle
      if (left > WARNING_MS) warned = false
      else if (!warned) {
        warned = true
        toast.warning('You will be signed out in 1 minute. Tap to stay.')
      }
      timer = window.setTimeout(
        check,
        left > WARNING_MS ? left - WARNING_MS : left
      )
    }
    const active = () => {
      if (over || Date.now() - wrote < 3000) return
      // The computer slept: the time ran out before this tap.
      if (idleFor() >= IDLE_MS) return check()
      wrote = Date.now()
      touch()
      check()
    }

    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll']
    events.forEach((e) => window.addEventListener(e, active, { passive: true }))
    document.addEventListener('visibilitychange', check)
    // A session that just began, such as from an invite or a password email.
    if (idleFor() === Infinity) touch()
    check()
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, active))
      document.removeEventListener('visibilitychange', check)
    }
  }, [owner, signOut])

  return (
    <SupabaseContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        signOut,
      }}
    >
      {children}
    </SupabaseContext.Provider>
  )
}
