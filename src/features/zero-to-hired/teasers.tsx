import { Link } from '@tanstack/react-router'
import { IconLock } from '@tabler/icons-react'
import {
  REGION,
  type Teaser,
  WORK_TYPE,
  type ZthStatus,
  tracksLabel,
} from '@/lib/zero-to-hired'
import { useZthTeasers } from '@/hooks/use-zero-to-hired'
import { Button } from '@/components/ui/button'
import { Pill, fmtDate } from '@/components/mt'

function TeaserCard({ job: j }: { job: Teaser }) {
  return (
    <li className='flex min-w-0 flex-col gap-4 rounded-3xl border bg-white p-5'>
      <div className='flex flex-wrap gap-1.5'>
        <Pill tone={j.region === 'nigeria' ? 'cream' : 'lavender'}>
          {REGION[j.region]}
        </Pill>
        <Pill tone={j.level === 'beginner' ? 'green' : 'sky'}>
          {j.level === 'beginner' ? 'Entry level' : 'Mid level'}
        </Pill>
        {j.work_type && <Pill tone='grey'>{WORK_TYPE[j.work_type]}</Pill>}
      </div>
      <div className='flex flex-1 flex-col gap-1.5'>
        <p className='text-xl leading-snug font-extrabold tracking-tight'>
          {j.pay}
        </p>
        <h3 className='text-base leading-snug font-bold'>{j.title}</h3>
        <p className='text-xs text-[#4a5060]'>
          {tracksLabel(j.tracks)} · {j.experience}
        </p>
      </div>
      <p className='flex items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground'>
        <span className='flex items-center gap-1.5 font-semibold text-[#6b4e1f]'>
          <IconLock size={16} className='shrink-0' /> Company locked
        </span>
        Checked {fmtDate(j.last_checked_on).slice(0, 6)}
      </p>
    </li>
  )
}

/** Real jobs from the list, without the company or the link. The server never sends those here. */
export function Teasers({
  userId,
  status,
}: {
  userId: string
  status: ZthStatus
}) {
  const { data } = useZthTeasers(userId)
  if (!data?.jobs.length) return null
  const more = status.needed - status.paid
  return (
    <section className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1'>
        <h2 className='text-lg font-bold'>What is waiting for you</h2>
        <p className='max-w-xl text-sm text-[#4a5060]'>
          Real jobs from today's list, with the pay in their adverts. Unlock to
          see the companies and apply.
        </p>
      </div>
      <ul className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
        {data.jobs.map((j, i) => (
          <TeaserCard key={i} job={j} />
        ))}
      </ul>
      <div className='flex flex-col items-start justify-between gap-3 rounded-3xl bg-cream p-5 sm:flex-row sm:items-center'>
        <p className='text-sm leading-relaxed'>
          <b>
            {more} more paid {more === 1 ? 'person opens' : 'people open'} the
            full list.
          </b>{' '}
          It has {data.total} jobs and work platforms today.
        </p>
        <Button
          asChild
          size='lg'
          className='w-full rounded-2xl font-bold sm:w-fit'
        >
          <Link to='/referrals'>Get my link</Link>
        </Button>
      </div>
    </section>
  )
}
