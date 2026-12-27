import {
  createContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { toast } from 'sonner'
import { signInUrl } from '@/lib/session'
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

// 5 minutes in ms
const IDLE_TIMEOUT_MS = 5 * 60 * 1000
const WARNING_MS = 1 * 60 * 1000 // 1 min before logout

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

  // Idle Timeout Logic
  useEffect(() => {
    if (!session) return

    let timeoutId: ReturnType<typeof setTimeout>
    let warningId: ReturnType<typeof setTimeout>

    const resetTimer = () => {
      clearTimeout(timeoutId)
      clearTimeout(warningId)

      warningId = setTimeout(() => {
        toast.warning('Your session will expire in 1 minute due to inactivity.')
      }, IDLE_TIMEOUT_MS - WARNING_MS)

      timeoutId = setTimeout(() => {
        toast.error('Session expired due to inactivity.')
        signOut()
      }, IDLE_TIMEOUT_MS)
    }

    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll']
    const handleActivity = () => {
      // Throttle resets to avoid excessive timer recreation
      requestAnimationFrame(resetTimer)
    }

    events.forEach((event) =>
      window.addEventListener(event, handleActivity, { passive: true })
    )
    resetTimer()

    return () => {
      events.forEach((event) =>
        window.removeEventListener(event, handleActivity)
      )
      clearTimeout(timeoutId)
      clearTimeout(warningId)
    }
  }, [session, signOut])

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
