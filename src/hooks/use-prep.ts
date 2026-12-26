import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type SavedPrep } from '@/lib/prep/prep'
import { supabase } from '@/lib/supabase'

export type PrepRow = {
  id: string
  pitch_id: string | null
  tracker_id: string | null
  role: string
  company: string
  updated_at: string
}

/** Their saved interview preps. Null when this person cannot use it. */
export function usePreps(userId: string) {
  return useQuery({
    queryKey: ['prep', 'list', userId],
    enabled: !!userId,
    retry: false,
    refetchOnMount: 'always',
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_prep_list')
      return error ? null : ((data as PrepRow[] | null) ?? null)
    },
  })
}

export function usePrep(userId: string, id?: string, pitch?: string) {
  return useQuery({
    queryKey: ['prep', 'open', userId, id ?? '', pitch ?? ''],
    enabled: !!userId,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // The page keeps the newest copy, so always start from what is really saved.
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_prep_open', {
        p_id: id ?? null,
        p_pitch: pitch ?? null,
      })
      if (error) throw new Error(error.message)
      return (data as SavedPrep | null) ?? null
    },
  })
}

export function usePrepRefresh() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: ['prep', 'list'] })
}
