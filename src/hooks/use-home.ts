import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export type ActivityItem = {
  id: string
  kind: 'paid' | 'applied' | 'payout'
  at: string
  amount: number | null
  name: string | null
}

export type HomeData = {
  firstName: string
  campaign: string
  refCode: string | null
  linkActive: boolean
  perSignup: number
  clicks: number
  applied: number
  waiting: number
  paid: number
  earned: number
  paidOut: number
  owed: number
  requested: number
  bankLabel: string | null
  weekly: number[] // paid sign-ups per week, oldest first, last 6 weeks
  activity: ActivityItem[]
}

const empty: HomeData = {
  firstName: '',
  campaign: '',
  refCode: null,
  linkActive: false,
  perSignup: 0,
  clicks: 0,
  applied: 0,
  waiting: 0,
  paid: 0,
  earned: 0,
  paidOut: 0,
  owed: 0,
  requested: 0,
  bankLabel: null,
  weekly: [0, 0, 0, 0, 0, 0],
  activity: [],
}

const WEEK = 7 * 24 * 3600 * 1000

function studentName(c: unknown): string | null {
  const row = Array.isArray(c) ? c[0] : c
  const n = (row as { student_name?: string } | null)?.student_name
  return n ? String(n) : null
}

/** Everything the influencer Home screen shows. Applicants' names only, never their contact details. */
export function useHome() {
  const [data, setData] = useState<HomeData>(empty)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) throw new Error('Not signed in')

        const { data: inf } = await supabase
          .from('influencers')
          .select(
            'id, full_name, commission_rate, is_active, bank_name, account_number'
          )
          .eq('user_id', user.id)
          .single()
        if (!inf) {
          if (alive) setLoading(false)
          return
        }

        const [links, convs, pays, payouts, settings] = await Promise.all([
          supabase
            .from('referral_links')
            .select('ref_code, click_count, is_active, created_at')
            .eq('influencer_id', inf.id)
            .order('created_at', { ascending: true }),
          supabase
            .from('conversions')
            .select('id, registered_at, payment_status, student_name')
            .eq('influencer_id', inf.id)
            .order('registered_at', { ascending: false }),
          supabase
            .from('payments')
            .select(
              'id, commission_earned, payment_date, status, conversions ( student_name )'
            )
            .eq('influencer_id', inf.id)
            .order('payment_date', { ascending: false }),
          supabase
            .from('payouts')
            .select('id, amount, payout_date, status')
            .eq('influencer_id', inf.id)
            .order('payout_date', { ascending: false }),
          supabase
            .from('app_settings')
            .select('key, value')
            .in('key', ['course_fee', 'course_name']),
        ])

        const linkRows = links.data ?? []
        const convRows = convs.data ?? []
        const payRows = (pays.data ?? []).filter(
          (p) => p.status === 'confirmed'
        )
        const payoutRows = (payouts.data ?? []).filter(
          (p) => p.status === 'paid'
        )
        const requested = (payouts.data ?? [])
          .filter((p) => p.status === 'pending')
          .reduce((s, p) => s + (p.amount ?? 0), 0)
        const setting = (k: string) =>
          settings.data?.find((s) => s.key === k)?.value ?? ''

        const earned = payRows.reduce(
          (s, p) => s + (p.commission_earned ?? 0),
          0
        )
        const paidOut = payoutRows.reduce((s, p) => s + (p.amount ?? 0), 0)
        const fee = Number(setting('course_fee')) || 0
        const rate = Number(inf.commission_rate ?? 0)

        const now = Date.now()
        const weekly = [0, 0, 0, 0, 0, 0]
        for (const p of payRows) {
          if (!p.payment_date) continue
          const ago = Math.floor(
            (now - new Date(p.payment_date).getTime()) / WEEK
          )
          if (ago >= 0 && ago < 6) weekly[5 - ago] += 1
        }

        const activity: ActivityItem[] = [
          ...payRows.slice(0, 6).map((p) => ({
            id: 'p' + p.id,
            kind: 'paid' as const,
            at: p.payment_date,
            amount: p.commission_earned ?? null,
            name: studentName(p.conversions),
          })),
          ...convRows
            .filter((c) => c.payment_status === 'pending')
            .slice(0, 6)
            .map((c) => ({
              id: 'c' + c.id,
              kind: 'applied' as const,
              at: c.registered_at,
              amount: null,
              name: c.student_name ?? null,
            })),
          ...payoutRows.slice(0, 3).map((p) => ({
            id: 'o' + p.id,
            kind: 'payout' as const,
            at: p.payout_date,
            amount: p.amount ?? null,
            name: null,
          })),
        ]
          .filter((a) => a.at)
          .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
          .slice(0, 5)

        const acct = String(inf.account_number ?? '')
        const bankLabel =
          inf.bank_name && acct.length >= 4
            ? `${inf.bank_name} ••• ${acct.slice(-4)}`
            : null

        const active = linkRows.find((l) => l.is_active) ?? linkRows[0]

        if (!alive) return
        setData({
          firstName:
            String(inf.full_name ?? '')
              .trim()
              .split(/\s+/)[0] ?? '',
          campaign: setting('course_name'),
          refCode: active?.ref_code ?? null,
          linkActive: !!active?.is_active && inf.is_active !== false,
          perSignup: Math.round((fee * rate) / 100),
          clicks: linkRows.reduce((s, l) => s + (l.click_count ?? 0), 0),
          applied: convRows.length,
          waiting: convRows.filter(
            (c) => c.payment_status !== 'paid' && c.payment_status !== 'expired'
          ).length,
          paid: payRows.length,
          earned,
          paidOut,
          owed: Math.max(0, earned - paidOut - requested),
          requested,
          bankLabel,
          weekly,
          activity,
        })
      } catch (e) {
        if (alive) setError((e as Error).message || 'Could not load your home')
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    // Keeps these counts in step with Zero to Hired when they come back to the tab.
    const back = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', back)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', back)
    }
  }, [tick])

  return { data, loading, error, reload: () => setTick((t) => t + 1) }
}
