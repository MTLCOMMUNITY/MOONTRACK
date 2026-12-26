/** Where to go after signing in. Only a page inside MoonTrack, never another website. */
export function safePath(to: unknown, home = '/dashboard'): string {
  if (typeof to !== 'string' || !to.startsWith('/')) return home
  try {
    const here = 'https://moontrack.invalid'
    const u = new URL(to, here)
    // "//site.com" and "/\site.com" look like a path but open another website.
    if (u.origin !== here || /^\/[/\\]/.test(u.pathname)) return home
    return u.pathname + u.search + u.hash
  } catch {
    return home
  }
}
