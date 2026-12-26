import { useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import {
  type Entry,
  type Notice,
  type TrackerItem,
  type ZthStatus,
} from '@/lib/zero-to-hired'

/** Null for blocked emails. Any failure also gives null, so MoonTrack carries on as normal. */
export function useZthStatus(userId: string) {
  return useQuery({
    queryKey: ['zth', 'status', userId],
    enabled: !!userId,
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: 'always',
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_my_status')
      return error ? null : ((data as ZthStatus | null) ?? null)
    },
  })
}

export function useZthList(userId: string, enabled: boolean, state?: string) {
  return useQuery({
    queryKey: ['zth', 'list', userId, state],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_list')
      if (error) throw new Error(error.message)
      return data as { frozen_at: string | null; entries: Entry[] }
    },
  })
}

export function useZthPreviews(userId: string) {
  return useQuery({
    queryKey: ['zth', 'previews', userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('zth_previews')
      if (error) throw new Error(error.message)
      return data as Entry[]
    },
  })
}

export function useZthTracker(userId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['zth', 'tracker', userId],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('zth_tracker')
        .select(
          'id, entry_id, entry_name, entry_url, status, applied_on, follow_up_on, note'
        )
        .order('updated_at', { ascending: false })
      if (error) throw new Error(error.message)
      return data as TrackerItem[]
    },
  })
}

/** Runs one of the server functions, then refreshes what is on screen. */
export function useZthAction() {
  const client = useQueryClient()
  return async (name: string, args?: Record<string, unknown>) => {
    const { error } = await supabase.rpc(name, args)
    if (error) throw new Error(error.message)
    await client.invalidateQueries({ queryKey: ['zth'] })
  }
}

type Items = TrackerItem[]

/**
 * Changes the tracker on screen straight away, then saves it. The counts, the bookmark and the
 * follow-up text all read the same list, so they always change together. Undone if saving fails.
 */
export function useZthTrackerAction(userId: string) {
  const client = useQueryClient()
  const saving = useRef(0)
  return async (
    name: string,
    args: Record<string, unknown>,
    change: (items: Items) => Items
  ) => {
    const queryKey = ['zth', 'tracker', userId]
    saving.current++
    await client.cancelQueries({ queryKey })
    const before = client.getQueryData<Items>(queryKey)
    client.setQueryData<Items>(queryKey, (now) => change(now ?? []))
    const { error } = await supabase.rpc(name, args)
    saving.current--
    if (error) client.setQueryData(queryKey, before)
    // Wait for the last of several quick taps, so an older answer never undoes a newer tap.
    if (saving.current === 0) await client.invalidateQueries({ queryKey })
    if (error) throw new Error(error.message)
  }
}

export function noticeText(n: Notice, test = false) {
  switch (n) {
    case 'ready':
      return {
        title: 'Zero to Hired is unlocked',
<<<<<<< HEAD
        text: `${test ? 'Opened early for you to test.' : '3 people paid through your link.'} Next, start your 60 days whenever you are ready.`,
=======
        text: `${test ? 'The MTL team opened it for you.' : '3 people paid through your link.'} Next, start your 60 days whenever you are ready.`,
>>>>>>> cv-builder
      }
    case 'started':
      return {
        title: 'Your 60 days have started',
        text: 'After that, you keep your tracker and a frozen copy of the list.',
      }
    case 'left14':
      return {
        title: '14 days or less left',
        text: 'Save the places you want to apply to while the list is still being updated.',
      }
    case 'left3':
      return {
        title: '3 days or less left',
        text: 'Updates stop soon. You keep your tracker and a frozen copy of the list.',
      }
    case 'ended':
      return {
        title: 'Your 60 days have ended',
        text: 'You still have your tracker and the list as it was on your last day.',
      }
  }
}
