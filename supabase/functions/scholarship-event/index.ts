// Receives events from the MoonTechLife scholarship site (www.moontechlife.com/scholarship).
// Server to server only: every call must carry the shared secret in `x-mtl-secret`.
// Events: click, applied, paid, expired. Each is safe to send twice.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const isValidReferralCode = (v: string) => /^[A-Za-z0-9_-]{1,64}$/.test(v)

// Finds the influencer for a code: an active or paused referral link first, then the influencer's own code.
// deno-lint-ignore no-explicit-any
async function resolveReferralAttribution(db: any, rawCode: string) {
  // Renamed codes keep working: an old code maps to its new one.
  const { data: alias } = await db.from('referral_code_aliases').select('ref_code').eq('old_code', rawCode).maybeSingle()
  const code: string = alias?.ref_code ?? rawCode
  const { data: link } = await db.from('referral_links')
    .select('influencer_id, ref_code, is_active').eq('ref_code', code).maybeSingle()
  if (link?.influencer_id) {
    return { influencerId: link.influencer_id as string, refCode: link.ref_code as string, isActive: link.is_active !== false }
  }
  const { data: inf } = await db.from('influencers')
    .select('id, ref_code, is_active').eq('ref_code', code).maybeSingle()
  if (inf?.id) return { influencerId: inf.id as string, refCode: inf.ref_code as string, isActive: inf.is_active !== false }
  return null
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' },
  })

function sameSecret(a: string, b: string) {
  const x = new TextEncoder().encode(a)
  const y = new TextEncoder().encode(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

const clean = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const secret = Deno.env.get('MTL_EVENT_SECRET') ?? ''
  if (secret.length < 24 || !sameSecret(req.headers.get('x-mtl-secret') ?? '', secret)) {
    return json({ error: 'unauthorized' }, 401)
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'bad json' }, 400)
  }

  const type = clean(body.type, 20)
  const refCode = clean(body.ref_code, 64)
  if (!refCode || !isValidReferralCode(refCode)) return json({ ok: true, skipped: 'no ref' })

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const ref = await resolveReferralAttribution(db, refCode)
  if (!ref) return json({ ok: true, skipped: 'unknown ref' })

  if (type === 'click') {
    if (ref.isActive) await db.rpc('increment_click_count', { p_ref_code: ref.refCode })
    return json({ ok: true })
  }

  const externalId = clean(body.application_id, 80)
  if (!externalId) return json({ error: 'application_id required' }, 400)

  // Optional. When the site sends it, an affiliate paying for their own seat is spotted.
  const email = clean(body.email, 200).toLowerCase() || null

  if (type === 'applied') {
    const { error } = await db.from('conversions').upsert(
      {
        external_id: externalId,
        influencer_id: ref.influencerId,
        ref_code: ref.refCode,
        student_name: clean(body.name, 120) || 'Applicant',
        student_email: email,
        registered_at: clean(body.at, 40) || new Date().toISOString(),
        payment_status: 'pending',
      },
      { onConflict: 'external_id', ignoreDuplicates: true }
    )
    if (error) return json({ error: 'not saved' }, 500)
    return json({ ok: true })
  }

  if (type === 'expired') {
    await db.from('conversions').update({ payment_status: 'expired' })
      .eq('external_id', externalId).eq('payment_status', 'pending')
    return json({ ok: true })
  }

  if (type === 'paid') {
    const txId = clean(body.tx_id, 40)
    const amount = Number(body.amount)
    if (!/^\d+$/.test(txId) || !Number.isFinite(amount) || amount <= 0) return json({ error: 'bad payment' }, 400)

    // Make sure there is a conversion row (a payment can arrive before or without the "applied" event)
    await db.from('conversions').upsert(
      {
        external_id: externalId,
        influencer_id: ref.influencerId,
        ref_code: ref.refCode,
        student_name: clean(body.name, 120) || 'Applicant',
        student_email: email,
        registered_at: clean(body.applied_at, 40) || new Date().toISOString(),
        payment_status: 'paid',
      },
      { onConflict: 'external_id', ignoreDuplicates: true }
    )
    const { data: conv, error: convError } = await db.from('conversions')
      .update({ payment_status: 'paid', ...(email ? { student_email: email } : {}) })
      .eq('external_id', externalId).select('id, influencer_id').maybeSingle()
    // Without the seat there is no commission. The site sends the event again until this works.
    if (convError || !conv) return json({ error: 'seat not saved' }, 500)
    // One seat earns one commission, for the affiliate who brought the person first.
    if (conv.influencer_id !== ref.influencerId) return json({ ok: true, skipped: 'other ref' })
    const { data: already } = await db.from('payments').select('id')
      .eq('conversion_id', conv.id).eq('status', 'confirmed').limit(1)
    if (already?.length) return json({ ok: true, skipped: 'already counted' })

    const { data: inf } = await db.from('influencers').select('commission_rate, is_active')
      .eq('id', ref.influencerId).maybeSingle()
    const rate = Number(inf?.commission_rate ?? 15)
    const commission = inf?.is_active === false ? 0 : Math.round((rate / 100) * amount)

    const { error } = await db.from('payments').upsert(
      {
        tx_ref: `SCH-${txId}`,
        transaction_ref: txId,
        conversion_id: conv.id,
        influencer_id: ref.influencerId,
        amount,
        commission_earned: commission,
        payment_date: clean(body.paid_at, 40) || new Date().toISOString(),
        payment_method: 'flutterwave',
        status: 'confirmed',
      },
      { onConflict: 'tx_ref', ignoreDuplicates: true }
    )
    if (error) return json({ error: 'not saved' }, 500)
    return json({ ok: true, commission })
  }

  return json({ error: 'unknown type' }, 400)
})
