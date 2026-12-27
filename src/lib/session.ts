/** The sign in page, with the way back to where they were. */
export function signInUrl(from: string): string {
  return from === '/' || from === '/dashboard' || !from.startsWith('/')
    ? '/sign-in'
    : `/sign-in?redirect=${encodeURIComponent(from)}`
}
