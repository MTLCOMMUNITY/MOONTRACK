import {
  IconAlertCircle,
  IconBookmark,
  IconBookmarkFilled,
  IconCircleCheck,
} from '@tabler/icons-react'
import {
  REGION,
  WORK_TYPE,
  type Entry,
  splitName,
  tracksLabel,
} from '@/lib/zero-to-hired'
import { Button } from '@/components/ui/button'
import { Pill, fmtDate } from '@/components/mt'

/** A short card. Every line has a fixed height, so all cards are the same size. */
export function EntryCard({
  entry: e,
  saved,
  onSave,
  onDetails,
}: {
  entry: Entry
  saved?: boolean
  onSave?: () => void
  onDetails: () => void
}) {
  const { title, company } = splitName(e)
  return (
    <article className='flex min-w-0 flex-col rounded-3xl border bg-white p-5'>
      <div className='flex h-9 items-center justify-between gap-2'>
        <div className='flex min-w-0 gap-1.5'>
          <Pill tone={e.region === 'nigeria' ? 'cream' : 'lavender'}>
            {REGION[e.region]}
          </Pill>
          <Pill tone={e.level === 'beginner' ? 'green' : 'sky'}>
            {e.level === 'beginner' ? 'Entry level' : 'Mid level'}
          </Pill>
        </div>
        {onSave && (
          <button
            type='button'
            onClick={onSave}
            aria-pressed={!!saved}
            aria-label={`Save ${e.name}`}
            className='-mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-gold'
          >
            {saved ? (
              <IconBookmarkFilled size={20} className='text-gold' />
            ) : (
              <IconBookmark size={20} />
            )}
          </button>
        )}
      </div>

      <div className='mt-3 h-[4.25rem]'>
        <h3
          title={e.name}
          className='line-clamp-2 text-base leading-snug font-bold'
        >
          {title}
        </h3>
        <p className='mt-1 truncate text-sm text-muted-foreground'>
          {e.work_type && (
            <b className='font-semibold text-foreground'>
              {WORK_TYPE[e.work_type]} ·{' '}
            </b>
          )}
          {company ?? 'Work platform'}
        </p>
      </div>

      <div className='mt-4 flex flex-col gap-1 border-t pt-4'>
        <p className='truncate text-xs text-[#4a5060]'>
          {tracksLabel(e.tracks)} · {e.experience}
        </p>
        <p className='truncate text-sm font-semibold'>
          {e.pay || 'Pay not published'}
        </p>
        <p className='flex items-center gap-1.5 text-xs text-[#4a5060]'>
          {e.payout_confirmed ? (
            <>
              <IconCircleCheck size={16} className='shrink-0 text-[#1f6b3a]' />
              Payment to Nigeria confirmed
            </>
          ) : (
            <>
              <IconAlertCircle size={16} className='shrink-0 text-[#7a4510]' />
              Ask how they pay Nigeria
            </>
          )}
        </p>
      </div>

      <div className='mt-4 flex items-center justify-between gap-3'>
        <Button variant='outline' size='lg' onClick={onDetails}>
          View details
        </Button>
        <span className='text-right text-xs whitespace-nowrap text-muted-foreground'>
          {e.closes_on && (
            <b className='block font-semibold text-foreground'>
              Closes {fmtDate(e.closes_on).slice(0, 6)}
            </b>
          )}
          Checked {fmtDate(e.last_checked_on).slice(0, 6)}
        </span>
      </div>
    </article>
  )
}
