import { Link, useLocation } from '@tanstack/react-router'
import {
  IconChartLine,
  IconCreditCard,
  IconShare,
  IconSmartHome,
  IconUser,
} from '@tabler/icons-react'
import { cn } from '@/lib/utils'

const tabs = [
  { title: 'Home', url: '/dashboard', icon: IconSmartHome },
  { title: 'Earnings', url: '/earnings', icon: IconChartLine },
  { title: 'Payouts', url: '/payouts', icon: IconCreditCard },
  { title: 'Links', url: '/referrals', icon: IconShare },
  { title: 'Profile', url: '/bank', icon: IconUser },
] as const

/** Bottom tab bar for influencers on phones. Hidden from md up, where the sidebar shows. */
export function MobileTabBar() {
  const path = useLocation({ select: (l) => l.pathname })
  return (
    <nav
      aria-label='Main'
      className='fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-white/95 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden'
    >
      {tabs.map((t) => {
        const active = path === t.url || path.startsWith(t.url + '/')
        return (
          <Link
            key={t.url}
            to={t.url}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium text-muted-foreground',
              active && 'font-bold text-gold'
            )}
          >
            <t.icon className='size-5' stroke={active ? 2.2 : 1.8} />
            {t.title}
          </Link>
        )
      })}
    </nav>
  )
}
