import { useEffect } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { IconBriefcase, IconChevronRight } from '@tabler/icons-react'
import { useZthStatus } from '@/hooks/use-zero-to-hired'

/** One small line on Home that leads to Zero to Hired. Blocked emails never see it. */
export function ZeroToHiredHomeLine({ userId }: { userId: string }) {
  const { data: s } = useZthStatus(userId)
  const router = useRouter()
  const can = !!s
  // Download the page quietly once Home has finished, so the tap feels instant.
  useEffect(() => {
    if (!can) return
    const timer = window.setTimeout(
      () => router.preloadRoute({ to: '/zero-to-hired' }).catch(() => {}),
      1200
    )
    return () => window.clearTimeout(timer)
  }, [can, router])
  if (!s) return null
  const text = {
    locked: `${s.paid} of ${s.needed} people paid since 26 Dec`,
    ready: s.test
      ? 'Opened for you. Start your 60 days'
      : 'Unlocked. Start your 60 days',
    active: s.days_left === 1 ? 'Last day' : `${s.days_left} days left`,
    ended: 'See your tracker',
  }[s.state]
  return (
    <Link
      to='/zero-to-hired'
      className='flex min-h-14 items-center gap-3 rounded-2xl border bg-white py-2 pr-4 pl-3 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-gold'
    >
      <span className='flex size-9 shrink-0 items-center justify-center rounded-full bg-cream text-[#6b4e1f]'>
        <IconBriefcase size={18} />
      </span>
      <span className='flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 text-sm'>
        <b>Zero to Hired</b>
        <span className='text-[#4a5060]'>{text}</span>
      </span>
      <IconChevronRight size={18} className='shrink-0 text-muted-foreground' />
    </Link>
  )
}
