// Serves moontrack.moontechlife.com/p/<name>. No login, no app, one small page.
// It can only read what someone published, through one public database function.
import { renderMessage, renderPortfolio } from '../src/lib/portfolio/render.js'

const SITE = 'https://moontrack.moontechlife.com'

const page = (html, status, cache) =>
  new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Kept for 30 seconds, so a busy link stays fast and an edit shows almost at once.
      'Cache-Control': cache ? 'public, max-age=0, s-maxage=30' : 'no-store',
    },
  })

export async function GET(request) {
  const url = new URL(request.url, SITE)
  const slug = (
    url.searchParams.get('slug') ??
    url.pathname.split('/').filter(Boolean).pop() ??
    ''
  ).toLowerCase()
  const missing = () =>
    page(
      renderMessage(
        'This page is not here',
        'The link may be wrong, or the owner took the page offline. Please ask them for a new link.'
      ),
      404,
      false
    )
  if (!/^[a-z0-9]{3,40}$/.test(slug)) return missing()

  const base = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  try {
    if (!base || !key) throw new Error('Missing database settings')
    const res = await fetch(`${base}/rest/v1/rpc/zth_pf_public`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_slug: slug }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`Database answered ${res.status}`)
    const doc = await res.json()
    if (!doc) return missing()
    const html = renderPortfolio(doc, {
      url: `${SITE}/p/${slug}`,
      picture: (path) => `${base}/storage/v1/object/public/portfolio/${path}`,
    })
    return page(html, 200, true)
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('portfolio page', e instanceof Error ? e.message : e)
    return page(
      renderMessage(
        'Please try again',
        'This page did not load. Refresh it in a moment.'
      ),
      503,
      false
    )
  }
}
