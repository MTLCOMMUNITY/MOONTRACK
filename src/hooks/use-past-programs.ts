import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export const PROGRAM_NAMES: Record<string, string> = {
  'ai-web-dev': 'AI Web Development',
  // more names are added here when a program closes
}

export type PastPerson = {
  id: string
  influencer_id: string
  student_name: string | null
  registered_at: string
  payment_status: string | null
}

export type PastProgram = {
  program: string
  name: string
  influencerId: string
  influencerName?: string
  clicks: number
  signups: number
  paid: number
  earned: number
  people: PastPerson[]
}

/** Past program results. Influencers see only their own rows (database rules);
 *  admins get one entry per influencer. */
export function usePastPrograms() {
  const [programs, setPrograms] = useState<PastProgram[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    async function load() {
      const [clicks, convs, pays, infs] = await Promise.all([
        supabase.from('past_clicks').select('influencer_id, program, clicks'),
        supabase
          .from('past_conversions')
          .select(
            'id, influencer_id, program, student_name, registered_at, payment_status'
          )
          .order('registered_at', { ascending: false }),
        supabase
          .from('past_payments')
          .select('influencer_id, program, commission_earned, status'),
        supabase.from('influencers').select('id, full_name'),
      ])
      if (!alive) return
      const names = new Map(
        (infs.data ?? []).map((i) => [i.id as string, i.full_name as string])
      )
      const map = new Map<string, PastProgram>()
      const get = (influencerId: string, program: string) => {
        const key = influencerId + '|' + program
        let p = map.get(key)
        if (!p) {
          p = {
            program,
            name: PROGRAM_NAMES[program] ?? program,
            influencerId,
            influencerName: names.get(influencerId),
            clicks: 0,
            signups: 0,
            paid: 0,
            earned: 0,
            people: [],
          }
          map.set(key, p)
        }
        return p
      }
      for (const c of clicks.data ?? [])
        get(c.influencer_id, c.program).clicks += c.clicks
      for (const c of convs.data ?? []) {
        const p = get(c.influencer_id, c.program)
        p.signups += 1
        if (c.payment_status === 'paid') p.paid += 1
        p.people.push(c as PastPerson)
      }
      for (const pay of pays.data ?? [])
        if (pay.status === 'confirmed')
          get(pay.influencer_id, pay.program).earned += Number(
            pay.commission_earned || 0
          )
      setPrograms(
        [...map.values()].sort(
          (a, b) => b.earned - a.earned || b.clicks - a.clicks
        )
      )
      setLoading(false)
    }
    load()
    return () => {
      alive = false
    }
  }, [])

  return { programs, loading, hasPast: programs.length > 0 }
}
