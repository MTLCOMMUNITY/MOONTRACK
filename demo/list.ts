// The checked list, locked with a passcode. This repository is public, so only the scrambled
// copy is stored here, and the passcode is never written down in it.
import locked from './list.enc?raw'

export const KEY = 'demo-list-key'
export type Row = { name: string; kind: string }

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

/** The real entries, or undefined when there is no passcode or it is wrong. */
export async function openList(pass = sessionStorage.getItem(KEY)): Promise<Row[] | undefined> {
  if (!pass) return
  try {
    const [salt, iv, data] = locked.trim().split('.').map(bytes)
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    )
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)))
  } catch {
    return
  }
}
