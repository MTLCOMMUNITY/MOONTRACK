export type LinkResult = {
  result: 'ok' | 'dead' | 'down' | 'blocked'
  note: string | null
}

const UA =
  'Mozilla/5.0 (compatible; MoonTrackLinkCheck/1.0; +https://www.moontechlife.com)'

/** Only ordinary public web addresses are tested. */
export function isPublicUrl(raw: string) {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    if (u.username || u.password) return false
    const h = u.hostname.toLowerCase()
    if (h.startsWith('[') || /^[\d.]+$/.test(h)) return false
    return (
      h.includes('.') &&
      !/(^|\.)(localhost|local|internal|localdomain)$/.test(h)
    )
  } catch {
    return false
  }
}

/** A deep link that now lands on the home page often means the listing was taken down. */
function landedOnHome(from: string, to: string) {
  const a = new URL(from)
  const b = new URL(to)
  return a.pathname.replace(/\/+$/, '') !== '' && /^\/?$/.test(b.pathname)
}

async function follow(url: string, get: typeof fetch) {
  let current = url
  for (let hop = 0; hop < 6; hop++) {
    if (!isPublicUrl(current)) throw new Error('not a public address')
    const res = await get(current, {
      redirect: 'manual',
      headers: { 'User-Agent': UA, Accept: 'text/html,*/*' },
      signal: AbortSignal.timeout(12000),
    })
    await res.body?.cancel()
    const next = res.headers.get('location')
    if (res.status >= 300 && res.status < 400 && next) {
      current = new URL(next, current).href
      continue
    }
    return { status: res.status, url: current }
  }
  throw new Error('too many redirects')
}

export async function checkLink(
  url: string,
  get: typeof fetch = fetch
): Promise<LinkResult> {
  if (!isPublicUrl(url)) return { result: 'dead', note: 'Not a web address' }
  let last = ''
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await follow(url, get)
      if (r.status === 404 || r.status === 410) {
        last = `Page not found (${r.status})`
        if (attempt === 1) return { result: 'dead', note: last }
        continue
      }
      if ([401, 403, 405, 406, 429, 999].includes(r.status))
        return {
          result: 'blocked',
          note: `Site refuses automatic checks (${r.status}). Open the link yourself.`,
        }
      if (r.status >= 500) {
        last = `Site error (${r.status})`
        continue
      }
      if (r.status < 200 || r.status >= 400) {
        last = `Unexpected answer (${r.status})`
        continue
      }
      return {
        result: 'ok',
        note: landedOnHome(url, r.url)
          ? 'Link now goes to the home page. Check it is still open.'
          : null,
      }
    } catch (e) {
      last = `No answer (${(e as Error).message})`.slice(0, 160)
    }
  }
  return { result: 'down', note: last }
}
