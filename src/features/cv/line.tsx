import { Link } from '@tanstack/react-router'
import { useCv } from '@/hooks/use-cv'

/** The way in, on the Zero to Hired page. Shows only for people who can use it. */
export function CvLine({ userId }: { userId: string }) {
  const { data } = useCv(userId)
  if (!data) return null
  return (
    <Link
      to='/zero-to-hired/cv'
      className='flex min-h-16 items-center gap-3 rounded-2xl border bg-white py-3 pr-4 pl-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-gold'
    >
      <span className='min-w-0 flex-1'>
        <b className='block text-sm'>
          {data.data ? 'Continue your CV' : 'Build your CV'}
        </b>
        <span className='block text-sm text-[#4a5060]'>
          {data.data
            ? 'Your draft is saved. Edit it or download the PDF.'
            : 'A clean CV for your track, one small step at a time.'}
        </span>
      </span>
      <span className='text-sm font-bold text-gold'>Open</span>
    </Link>
  )
}
