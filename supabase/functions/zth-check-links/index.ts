// Tests Zero to Hired links and hides dead ones.
// Called once a day by the scheduler (x-zth-secret), or by an admin pressing "Check links now".
// Deploy with JWT verification off: this function does its own check below.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { checkLink } from './check.ts'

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

  const { data: closed, error: dailyError } = await db.rpc('zth_daily')
  if (dailyError) return json({ error: dailyError.message }, 500)

  const { data: due, error } = await db.rpc('zth_links_due', {
    p_limit: 150,
    p_all: byAdmin,
  })
  if (error) return json({ error: error.message }, 500)

  const queue = [...(due as { id: string; apply_url: string }[])]
  let checked = 0
  let hidden = Number(closed ?? 0)
  let unsure = 0
  const started = Date.now()
  async function worker() {
    // Stop in good time: whatever is left is still due and is picked up by the next run.
    while (queue.length && Date.now() - started < 100_000) {
      const e = queue.shift()!
      const r = await checkLink(e.apply_url)
      const { data: status, error: saveError } = await db.rpc(
        'zth_record_link',
        { p_id: e.id, p_result: r.result, p_note: r.note }
      )
      if (saveError) continue
      checked++
      if (status === 'hidden') hidden++
      if (r.result === 'down' || r.result === 'blocked') unsure++
    }
  }
  await Promise.all(Array.from({ length: 12 }, worker))
  await db.from('zth_link_runs').insert({ checked, hidden, unsure })
  return json({ checked, hidden, unsure, left: queue.length })
})
