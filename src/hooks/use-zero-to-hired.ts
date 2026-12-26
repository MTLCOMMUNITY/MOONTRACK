import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import {
  type Entry,
  type Notice,
  type TrackerItem,
  type ZthStatus,
} from '@/lib/zero-to-hired'

/** Null unless an admin selected this partner. Any failure also gives null, so MoonTrack carries on as normal. */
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

export function noticeText(n: Notice) {
  switch (n) {
    case 'ready':
      return {
        title: 'Zero to Hired is unlocked',
        text: '3 people secured their seats through your link. Your 60 days start when you open it.',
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
