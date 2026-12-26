// Tests Zero to Hired links, hides dead ones, and once a week reads each job page to see it is still open.
// It never adds or publishes anything.
// Called once a day by the scheduler (x-zth-secret), or by an admin pressing "Check links now".
// Deploy with JWT verification off: this function does its own check below.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { checkLink } from './check.ts'
import { type Job, checkJob, ourFault } from './job.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  const secret = req.headers.get('x-zth-secret')
  let allowed = false
  let byAdmin = false
  if (secret) {
    const { data } = await db.rpc('zth_cron_ok', { p_secret: secret })
    allowed = data === true
  } else {
    const user = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: {
        headers: { Authorization: req.headers.get('Authorization') ?? '' },
      },
    })
    const { data } = await user.rpc('is_admin')
    allowed = byAdmin = data === true
  }
  if (!allowed) return json({ error: 'unauthorized' }, 401)

  let body: { dry?: boolean } = {}
  try {
    body = await req.json()
  } catch {
    // No body is fine.
  }
  // Reads the pages and reports what it would do, without changing anything.
  const dry = body.dry === true

  const { data: closed, error: dailyError } = dry
    ? { data: 0, error: null }
    : await db.rpc('zth_daily')
  if (dailyError) return json({ error: dailyError.message }, 500)

  const { data: due, error } = await db.rpc('zth_links_due', {
    p_limit: 150,
    p_all: byAdmin || dry,
  })
  if (error) return json({ error: error.message }, 500)

  const started = Date.now()
  /** Stops in good time: whatever is left is still due and is picked up by the next run. */
  async function each<T, R>(items: T[], until: number, run: (x: T) => Promise<R>) {
    const queue = [...items]
    const out: { item: T; r: R }[] = []
    await Promise.all(
      Array.from({ length: 12 }, async () => {
        while (queue.length && Date.now() - started < until) {
          const item = queue.shift()!
          out.push({ item, r: await run(item) })
        }
      })
    )
    return out
  }

  // 1. Does each link still open?
  const links = await each(
    due as { id: string; apply_url: string }[],
    60_000,
    (e) => checkLink(e.apply_url)
  )
  // 2. Once a week for each job: is it still open, for the same people?
  const { data: jobs, error: jobsError } = dry
    ? await db
        .from('zth_entries')
        .select('id, name, eligibility, apply_url')
        .eq('kind', 'job')
        .eq('status', 'published')
    : await db.rpc('zth_jobs_due', { p_limit: 60 })
  if (jobsError) return json({ error: jobsError.message }, 500)
  const pages = await each(jobs as (Job & { id: string })[], 100_000, (e) =>
    checkJob(e)
  )

  const linksDown = ourFault(
    links.filter((x) => x.r.result === 'dead' || x.r.result === 'down').length,
    links.length
  )
  const pagesDown = ourFault(
    pages.filter((x) => x.r.result === 'closed').length,
    pages.length
  )
  if (dry)
    return json({
      linksDown,
      pagesDown,
      links: links.map((x) => ({ id: x.item.id, ...x.r })),
      pages: pages.map((x) => ({ name: x.item.name, ...x.r })),
    })

  let hidden = Number(closed ?? 0)
  let checked = 0
  let unsure = 0
  let rechecked = 0
  for (const { item, r } of links) {
    if (r.result !== 'ok') unsure++
    if (linksDown && r.result !== 'ok') continue
    const { data: status, error: saveError } = await db.rpc('zth_record_link', {
      p_id: item.id,
      p_result: r.result,
      p_note: r.note,
    })
    if (saveError) continue
    checked++
    if (status === 'hidden') hidden++
  }
  for (const { item, r } of pages) {
    if (r.result === 'unsure') continue
    if (pagesDown && r.result === 'closed') continue
    const { data: status, error: saveError } = await db.rpc('zth_record_job', {
      p_id: item.id,
      p_result: r.result,
      p_note: r.note,
    })
    if (saveError || !status) continue
    if (status === 'hidden') hidden++
    else rechecked++
  }
  const note =
    linksDown || pagesDown
      ? 'Many sites failed at once, so nothing was hidden for that.'
      : null
  await db
    .from('zth_link_runs')
    .insert({ checked, hidden, unsure, rechecked, note })
  return json({ checked, hidden, unsure, rechecked, note })
})
