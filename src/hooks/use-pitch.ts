import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type SavedPitch } from '@/lib/pitch/types'
import { supabase } from '@/lib/supabase'

export type PitchRow = {
  id: string
  tracker_id: string | null
  role: string
  company: string
  updated_at: string
}

/** Their saved pitches. Null when this person cannot use the pitch builder. */
export function usePitches(userId: string) {
  return useQuery({
    queryKey: ['pitch', 'list', userId],
    enabled: !!userId,
    retry: false,
    refetchOnMount: 'always',
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_pitch_list')
      return error ? null : ((data as PitchRow[] | null) ?? null)
    },
  })
}

export function usePitch(userId: string, id: string | undefined) {
  return useQuery({
    queryKey: ['pitch', 'open', userId, id ?? 'new'],
    enabled: !!userId,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // The form keeps the newest copy, so always start from what is really saved.
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_pitch_open', {
        p_id: id ?? null,
      })
      if (error) throw new Error(error.message)
      return (data as SavedPitch | null) ?? null
    },
  })
}

/** Refreshes the pitch list and the tracker after something changes. */
export function usePitchRefresh() {
  const client = useQueryClient()
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['pitch', 'list'] }),
      client.invalidateQueries({ queryKey: ['zth', 'tracker'] }),
    ])
}
