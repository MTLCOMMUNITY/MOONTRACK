// Serves moontrack.moontechlife.com/p/<name>. No login, no app, one small page.
// It can only read what someone published, through one public database function.
import {
  renderMessage,
  renderPortfolio,
  sharePicture,
} from '../src/lib/portfolio/render.js'

const SITE = 'https://moontrack.moontechlife.com'

const page = (html, status) =>
  new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Never keep a copy. An edit, or a hidden email, must show the moment they update.
      'Cache-Control': 'no-store',
    },
  })

/** The picture apps show with the link. Served from our own address so every app can open it. */
async function card(doc, picture) {
  const path = sharePicture(doc)
  const res = path
    ? await fetch(picture(path), { signal: AbortSignal.timeout(8000) })
    : null
  if (!res?.ok)
    return Response.redirect(`${SITE}/images/portfolio-card.jpg`, 302)
  const file = await res.arrayBuffer()
  // Only a real JPEG picture is ever passed on, whatever the file calls itself.
  const [a, b, c] = new Uint8Array(file)
  if (a !== 0xff || b !== 0xd8 || c !== 0xff)
    return Response.redirect(`${SITE}/images/portfolio-card.jpg`, 302)
  return new Response(file, {
    headers: {
      'Content-Type': 'image/jpeg',
      // The address changes with every update, so this copy can be kept.
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })
}

export async function GET(request) {
  const url = new URL(request.url, SITE)
  const slug = (
    url.searchParams.get('slug') ??
    url.pathname.split('/').filter(Boolean).at(1) ??
    ''
  ).toLowerCase()
  const missing = () =>
    page(
      renderMessage(
        'This page is not here',
        'The link may be wrong, or the owner took the page offline. Please ask them for a new link.'
      ),
      404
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
    const picture = (path) =>
      `${base}/storage/v1/object/public/portfolio/${path}`
    if (url.searchParams.has('card') || url.pathname.endsWith('/card.jpg'))
      return await card(doc, picture)
    return page(
      renderPortfolio(doc, { url: `${SITE}/p/${slug}`, picture }),
      200
    )
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('portfolio page', e instanceof Error ? e.message : e)
    return page(
      renderMessage(
        'Please try again',
        'This page did not load. Refresh it in a moment.'
      ),
      503
    )
  }
}
