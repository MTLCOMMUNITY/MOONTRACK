import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export type SavedPf = {
  draft: unknown
  published: unknown
  published_at: string | null
  slug: string | null
  folder: string
  taken_down: boolean
  name: string | null
  email: string | null
  cv: unknown
}

type Line = { started: boolean; slug: string | null; live: boolean }

/** For the link on the Zero to Hired page. Null when this person cannot use it. */
export function usePortfolioLine(userId: string) {
  return useQuery({
    queryKey: ['portfolio', 'line', userId],
    enabled: !!userId,
    retry: false,
    refetchOnMount: 'always',
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_pf_line')
      return error ? null : ((data as Line | null) ?? null)
    },
  })
}

export function usePortfolio(userId: string) {
  return useQuery({
    queryKey: ['portfolio', 'open', userId],
    enabled: !!userId,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // The form keeps the newest copy, so always start from what is really saved.
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_pf_open')
      if (error) throw new Error(error.message)
      return (data as SavedPf | null) ?? null
    },
  })
}
