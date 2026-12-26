const KEY = 'zth-applying'

/** Remembers which page they went to, even if the phone closes this tab meanwhile. */
export function rememberApply(e: { id: string; name: string }) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ id: e.id, name: e.name }))
  } catch {
    /* storage is blocked: we just do not ask */
  }
}

export function takeApply(): { id: string; name: string } | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
