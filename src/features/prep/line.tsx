import { Link } from '@tanstack/react-router'
import { usePreps } from '@/hooks/use-prep'

/** The way in, on the Zero to Hired page. Shows only for people who can use it. */
export function PrepLine({ userId }: { userId: string }) {
  const { data } = usePreps(userId)
  if (!data) return null
  return (
    <Link
      to='/zero-to-hired/interview'
      className='flex min-h-16 items-center gap-3 rounded-2xl border bg-white py-3 pr-4 pl-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-gold'
    >
      <span className='min-w-0 flex-1'>
        <b className='block text-sm'>
          {data.length ? 'Your interview prep' : 'Prepare for an interview'}
        </b>
        <span className='block text-sm text-[#4a5060]'>
          {data.length
            ? `${data.length} saved. Practise your points.`
            : '8 likely questions, your own points and a checklist.'}
        </span>
      </span>
      <span className='text-sm font-bold text-gold'>Open</span>
    </Link>
  )
}
