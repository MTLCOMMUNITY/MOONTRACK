/** Signed in on every tab of this browser, until 5 minutes pass with nobody touching any of them. */
export const IDLE_MS = 5 * 60 * 1000
const ACTIVE = 'mt-active'
export const isAuthKey = (key: string | null) =>
  /^sb-[a-z0-9-]+-auth-token$/.test(key ?? '')

/** Notes that someone is here. Every tab reads the same note. */
export function touch() {
  try {
    localStorage.setItem(ACTIVE, String(Date.now()))
  } catch {
    // Storage is blocked. This tab then keeps its own time.
  }
}

/** How long since anyone used any tab. Never known means too long. */
export function idleFor(now = Date.now()): number {
  try {
    const at = Number(localStorage.getItem(ACTIVE))
    return at > 0 ? Math.max(0, now - at) : Infinity
  } catch {
    return 0
  }
}

/** Runs before the app starts. An old session that nobody signed out of is not opened again. */
export function tidySession() {
  try {
    // People who were signed in the old way, in one tab only, stay signed in.
    for (const key of Object.keys(sessionStorage).filter(isAuthKey)) {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, sessionStorage.getItem(key) ?? '')
        touch()
      }
      sessionStorage.removeItem(key)
    }
    if (idleFor() < IDLE_MS) return
    localStorage.removeItem(ACTIVE)
    for (const key of Object.keys(localStorage).filter(isAuthKey))
      localStorage.removeItem(key)
  } catch {
    // Storage is blocked, so there is nothing kept.
  }
}

/** Whose session this is, from what is stored. Used only to see if another person signed in. */
export function sessionOwner(stored: string | null): string | null {
  try {
    return JSON.parse(stored ?? 'null')?.user?.id ?? null
  } catch {
    return null
  }
}

/** The sign in page, with the way back to where they were. */
export function signInUrl(from: string): string {
  return from === '/' || from === '/dashboard' || !from.startsWith('/')
    ? '/sign-in'
    : `/sign-in?redirect=${encodeURIComponent(from)}`
}
