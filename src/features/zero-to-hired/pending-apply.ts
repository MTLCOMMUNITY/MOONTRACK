const KEY = 'zth-applying'

export type Pending = { id: string; name: string; kind?: 'place' | 'job' }

/** Remembers which page they went to, even if the phone closes this tab meanwhile. */
export function rememberApply(e: Pending) {
  try {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({ id: e.id, name: e.name, kind: e.kind })
    )
  } catch {
    /* storage is blocked: we just do not ask */
  }
}

export function takeApply(): Pending | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
