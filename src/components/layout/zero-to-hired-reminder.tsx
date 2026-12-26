import { useEffect } from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { noticeText, useZthStatus } from '@/hooks/use-zero-to-hired'

/** Pops up a reminder on other MoonTrack pages. Draws nothing on the page itself. */
export function ZeroToHiredReminder({ userId }: { userId: string }) {
  const { data } = useZthStatus(userId)
  const navigate = useNavigate()
  const onPage = useLocation({
    select: (l) => l.pathname.startsWith('/zero-to-hired'),
  })
  const notice = data?.notice
  const test = data?.test

  useEffect(() => {
    if (!notice || notice === 'started' || onPage) return
    const { title, text } = noticeText(notice, test)
    const id = toast(title, {
      id: 'zth-reminder',
      description: text,
      duration: Infinity,
      closeButton: true,
      action: {
        label: 'View',
        onClick: () => navigate({ to: '/zero-to-hired' }),
      },
      onDismiss: () => {
        // "Unlocked" keeps coming back until they open it. The others show once.
        if (notice !== 'ready')
          supabase.rpc('zth_dismiss', { p_notice: notice }).then(() => {})
      },
    })
    return () => {
      toast.dismiss(id)
    }
  }, [notice, test, onPage, navigate])

  return null
}
