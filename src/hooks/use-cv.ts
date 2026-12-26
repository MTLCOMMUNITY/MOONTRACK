import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type Cv } from '@/lib/cv/types'
import { supabase } from '@/lib/supabase'
import { useDraftSaver } from '@/hooks/use-draft-saver'

export type SavedCv = {
  data: unknown
  updated_at: string | null
  name: string | null
  email: string | null
  /** Their portfolio draft, and its link when it is live. */
  portfolio?: unknown
  slug?: string | null
}

/** Null when this person cannot use the CV builder, or if anything fails. */
export function useCv(userId: string) {
  return useQuery({
    queryKey: ['cv', userId],
    enabled: !!userId,
    retry: 1,
    refetchOnWindowFocus: false,
    // The form keeps the newest copy itself, so always start from what is really saved.
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_cv_get')
      if (error) throw new Error(error.message)
      return (data as SavedCv | null) ?? null
    },
  })
}

export function useCvSaver(userId: string) {
  const client = useQueryClient()
  return useDraftSaver<Cv>('zth_cv_save', (cv) =>
    client.setQueryData<SavedCv | null>(
      ['cv', userId],
      (old) => old && { ...old, data: cv, updated_at: new Date().toISOString() }
    )
  )
}
