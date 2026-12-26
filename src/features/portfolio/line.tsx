import { Link } from '@tanstack/react-router'
import { usePortfolioLine } from '@/hooks/use-portfolio'

/** The way in, on the Zero to Hired page. Shows only for people who can use it. */
export function PortfolioLine({ userId }: { userId: string }) {
  const { data } = usePortfolioLine(userId)
  if (!data) return null
  return (
    <Link
      to='/zero-to-hired/portfolio'
      className='flex min-h-16 items-center gap-3 rounded-2xl border bg-white py-3 pr-4 pl-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-gold'
    >
      <span className='min-w-0 flex-1'>
        <b className='block text-sm'>
          {data.live
            ? 'Your portfolio is online'
            : data.started
              ? 'Continue your portfolio'
              : 'Build your portfolio'}
        </b>
        <span className='block text-sm text-[#4a5060]'>
          {data.live
            ? 'Copy your link or edit the page.'
            : data.started
              ? 'Your draft is saved. Nobody can see it yet.'
              : 'A page with your projects, and a link to send employers.'}
        </span>
      </span>
      <span className='text-sm font-bold text-gold'>Open</span>
    </Link>
  )
}
