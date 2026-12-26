import { useEffect, useSyncExternalStore } from 'react'
import { supabase } from '@/lib/supabase'

type CurrentUser = {
  id: string
  name: string
  email: string
  avatar: string
  isAdmin: boolean
}
type State = CurrentUser & { loading: boolean }

const NOBODY: CurrentUser = {
  id: '',
  name: '',
  email: '',
  avatar: '',
  isAdmin: false,
}
const KEY = 'mt-user'

// One copy for the whole app. Before, every part of every page looked the same person up again,
// so each page waited for the same answers before it could show anything.
let state: State = { ...NOBODY, loading: true }
let started = false
let turn = 0
let loadedAt = 0
const listeners = new Set<() => void>()

function put(next: State) {
  const same = (Object.keys(next) as (keyof State)[]).every(
    (k) => Reflect.get(next, k) === Reflect.get(state, k)
  )
  if (same) return
  state = next
  listeners.forEach((tell) => tell())
}

/** Remembered on this device, so the page can draw at once next time. Checked again right after. */
function remembered(id: string): CurrentUser | null {
  try {
    const u = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return u?.id === id ? { ...NOBODY, ...u } : null
  } catch {
    return null
  }
}
function remember(u: CurrentUser | null) {
  try {
    if (u) localStorage.setItem(KEY, JSON.stringify(u))
    else localStorage.removeItem(KEY)
  } catch {
    // Storage is blocked. It only means the next visit is a little slower.
  }
}

async function load() {
  const mine = ++turn
  loadedAt = Date.now()
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (mine !== turn) return
    const auth = session?.user
    if (!auth) {
      remember(null)
      put({ ...NOBODY, loading: false })
      return
    }
    if (state.id !== auth.id) {
      const known = remembered(auth.id)
      put(known ? { ...known, loading: false } : { ...NOBODY, loading: true })
    }

    const [admin, influencer] = await Promise.all([
      supabase
        .from('admins')
        .select('full_name')
        .eq('user_id', auth.id)
        .maybeSingle(),
      supabase
        .from('influencers')
        .select('full_name')
        .eq('user_id', auth.id)
        .maybeSingle(),
    ])
    if (mine !== turn) return
    // The network dropped. Keep what is already on screen.
    if (admin.error && state.id === auth.id) return

    const email = auth.email ?? ''
    const user: CurrentUser = admin.data
      ? {
          id: auth.id,
          name: admin.data.full_name || 'Admin',
          email,
          avatar: '',
          isAdmin: true,
        }
      : {
          id: auth.id,
          name:
            influencer.data?.full_name ||
            auth.user_metadata?.full_name ||
            email.split('@')[0],
          email,
          avatar: '',
          isAdmin: false,
        }
    if (!admin.error) remember(user)
    put({ ...user, loading: false })
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error loading current user:', error)
    if (mine === turn) put({ ...state, loading: false })
  }
}

function subscribe(tell: () => void) {
  listeners.add(tell)
  return () => {
    listeners.delete(tell)
  }
}

export function useCurrentUser() {
  const now = useSyncExternalStore(subscribe, () => state)
  useEffect(() => {
    if (!started) {
      started = true
      load()
      // Refresh quietly in the background, so nothing flashes when they come back to the tab.
      supabase.auth.onAuthStateChange((event) => {
        if (event !== 'INITIAL_SESSION') setTimeout(load, 0)
      })
    } else if (Date.now() - loadedAt > 60_000) load()
  }, [])
  return now
}
