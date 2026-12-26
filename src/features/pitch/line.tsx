import { Link } from '@tanstack/react-router'
import { usePitches } from '@/hooks/use-pitch'

/** The way in, on the Zero to Hired page. Shows only for people who can use it. */
export function PitchLine({ userId }: { userId: string }) {
  const { data } = usePitches(userId)
  if (!data) return null
  return (
    <Link
      to='/zero-to-hired/pitch'
      className='flex min-h-16 items-center gap-3 rounded-2xl border bg-white py-3 pr-4 pl-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-gold'
    >
      <span className='min-w-0 flex-1'>
        <b className='block text-sm'>
          {data.length ? 'Your pitches' : 'Write a pitch'}
        </b>
        <span className='block text-sm text-[#4a5060]'>
          {data.length
            ? `${data.length} saved. Write another or copy one.`
            : 'A short message for a job or client, made from your own work.'}
        </span>
      </span>
      <span className='text-sm font-bold text-gold'>Open</span>
    </Link>
  )
}
