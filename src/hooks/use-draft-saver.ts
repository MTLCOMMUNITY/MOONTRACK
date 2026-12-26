import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'

export type SaveState = 'saved' | 'saving' | 'failed'

/** Saves a moment after they stop typing, and at once when they leave the page. */
export function useDraftSaver<T>(
  /** The database function to call, or any other way to save. */
  how:
    | 'zth_cv_save'
    | 'zth_pf_save'
    | ((draft: T) => PromiseLike<{ error: unknown }>),
  onSaved: (draft: T) => void
) {
  const [state, setState] = useState<SaveState>('saved')
  const waiting = useRef<T | null>(null)
  const timer = useRef(0)
  const busy = useRef<Promise<boolean> | null>(null)

  const done = useRef(onSaved)
  const send = useRef(how)
  useEffect(() => {
    done.current = onSaved
    send.current = how
  })

  const flush = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(timer.current)
    if (busy.current) await busy.current
    const draft = waiting.current
    if (!draft) return true
    waiting.current = null
    const work = (async () => {
      const by = send.current
      const { error } =
        typeof by === 'string'
          ? await supabase.rpc(by, { p_data: draft })
          : await by(draft)
      if (error) {
        waiting.current ??= draft
        setState('failed')
        return false
      }
      done.current(draft)
      if (!waiting.current) setState('saved')
      return true
    })()
    busy.current = work
    const ok = await work
    busy.current = null
    return ok
  }, [])

  const save = useCallback(
    (draft: T) => {
      waiting.current = draft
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
