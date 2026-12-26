import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { type Entry, type ZthStatus } from '@/lib/zero-to-hired'

export type AdminEntry = Omit<
  Entry,
  'level' | 'eligibility' | 'proof' | 'proof_url' | 'requirements'
> & {
  level: Entry['level'] | null
  eligibility: Entry['eligibility'] | null
  proof: string | null
  proof_url: string | null
  requirements: string | null
  no_conflict: boolean
  is_preview: boolean
  status: 'held' | 'waiting' | 'published' | 'hidden'
  hidden_reason:
    | 'admin'
    | 'dead_link'
    | 'closed'
    | 'unsafe'
    | 'reported'
    | 'stale'
    | null
  link_state: 'unchecked' | 'ok' | 'by_hand' | 'dead'
  link_note: string | null
}

export type AdminMember = {
  influencer_id: string
  full_name: string
  email: string
  is_active: boolean
  blocked: boolean
  paid: number
  status: ZthStatus | null
}

export type AdminReport = {
  id: string
  entry_id: string
  reason: string
  detail: string | null
  created_at: string
}

export type LinkRun = {
  finished_at: string
  checked: number
  hidden: number
  unsure: number
  rechecked: number
  note: string | null
}

export type ResearchRun = {
  finished_at: string
  added: number
  rechecked: number
  removed: number
}

export function useZthAdmin() {
  return useQuery({
    queryKey: ['zth', 'admin'],
    retry: false,
    queryFn: async () => {
      const [entries, members, reports, runs, research, blocked] =
        await Promise.all([
          supabase.from('zth_entries').select('*').order('name'),
          supabase.rpc('zth_admin_members'),
          supabase
            .from('zth_reports')
            .select('id, entry_id, reason, detail, created_at')
            .is('resolved_at', null)
            .order('created_at', { ascending: false }),
          supabase
            .from('zth_link_runs')
            .select('finished_at, checked, hidden, unsure, rechecked, note')
            .order('finished_at', { ascending: false })
            .limit(1),
          supabase
            .from('zth_research_runs')
            .select('finished_at, added, rechecked, removed')
            .order('finished_at', { ascending: false })
            .limit(1),
          supabase.from('zth_blocked_emails').select('email').order('email'),
        ])
      const error =
        entries.error ??
        members.error ??
        reports.error ??
        runs.error ??
        research.error ??
        blocked.error
      if (error) throw new Error(error.message)
      return {
        entries: (entries.data ?? []) as AdminEntry[],
        members: (members.data ?? []) as AdminMember[],
        reports: (reports.data ?? []) as AdminReport[],
        lastRun: ((runs.data ?? [])[0] as LinkRun | undefined) ?? null,
        lastResearch:
          ((research.data ?? [])[0] as ResearchRun | undefined) ?? null,
        blocked: ((blocked.data ?? []) as { email: string }[]).map(
          (b) => b.email
        ),
      }
    },
  })
}
