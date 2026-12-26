import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type Cv } from '@/lib/cv/types'
import { supabase } from '@/lib/supabase'

export type SavedCv = {
  data: unknown
  updated_at: string | null
  name: string | null
  email: string | null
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

export type SaveState = 'saved' | 'saving' | 'failed'

/** Saves a moment after they stop typing, and at once when they leave the page. */
export function useCvSaver(userId: string) {
  const client = useQueryClient()
  const [state, setState] = useState<SaveState>('saved')
  const waiting = useRef<Cv | null>(null)
  const timer = useRef(0)
  const busy = useRef<Promise<boolean> | null>(null)

  const flush = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(timer.current)
    if (busy.current) await busy.current
    const cv = waiting.current
    if (!cv) return true
    waiting.current = null
    const work = (async () => {
      const { error } = await supabase.rpc('zth_cv_save', { p_data: cv })
      if (error) {
        waiting.current ??= cv
        setState('failed')
        return false
      }
      client.setQueryData<SavedCv | null>(
        ['cv', userId],
        (old) =>
          old && { ...old, data: cv, updated_at: new Date().toISOString() }
      )
      if (!waiting.current) setState('saved')
      return true
    })()
    busy.current = work
    const ok = await work
    busy.current = null
    return ok
  }, [client, userId])

  const save = useCallback(
    (cv: Cv) => {
      waiting.current = cv
      setState('saving')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(flush, 900)
    },
    [flush]
  )

  const forget = useCallback(() => {
    window.clearTimeout(timer.current)
    waiting.current = null
    setState('saved')
  }, [])

  useEffect(() => {
    const leave = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', leave)
    window.addEventListener('online', flush)
    return () => {
      document.removeEventListener('visibilitychange', leave)
      window.removeEventListener('online', flush)
      flush()
    }
  }, [flush])

  return { state, save, flush, forget }
}
