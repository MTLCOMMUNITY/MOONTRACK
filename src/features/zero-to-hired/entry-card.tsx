import { useId, useState } from 'react'
import {
  IconBookmark,
  IconBookmarkFilled,
  IconChevronDown,
  IconExternalLink,
  IconFlag,
} from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { ELIGIBILITY, type Entry, safeUrl } from '@/lib/zero-to-hired'
import { Button } from '@/components/ui/button'
import { Pill, fmtDate } from '@/components/mt'

function Fact({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className='flex flex-col gap-0.5'>
      <dt className='text-xs font-medium text-muted-foreground'>{label}</dt>
      <dd className='text-sm leading-relaxed break-words'>{children}</dd>
    </div>
  )
}

export function EntryCard({
  entry: e,
  saved,
  onSave,
  onReport,
  onApply,
}: {
  entry: Entry
  saved?: boolean
  onSave?: () => void
  onReport?: () => void
  onApply?: () => void
}) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  return (
    <article className='flex flex-col gap-4 rounded-3xl border bg-white p-5'>
      <div className='flex flex-col gap-2.5'>
        <div className='flex flex-wrap gap-1.5'>
          <Pill tone={e.kind === 'job' ? 'green' : 'sky'}>
            {e.kind === 'job' ? 'Open now' : 'Takes people regularly'}
          </Pill>
          <Pill tone='grey'>
            {e.level === 'beginner' ? 'Beginner friendly' : 'Experienced only'}
          </Pill>
        </div>
        <h3 className='text-lg leading-snug font-bold'>{e.name}</h3>
      </div>

      <dl className='grid gap-3 sm:grid-cols-2'>
        <Fact label='Who can apply'>{ELIGIBILITY[e.eligibility]}</Fact>
        <Fact label='Pay'>{e.pay || 'Not published'}</Fact>
        <Fact label='How the money reaches Nigeria'>
          {e.payout_confirmed ? (
            e.payout_route
          ) : (
            <span className='text-[#7a4510]'>
              Not confirmed{e.payout_route ? `. ${e.payout_route}` : ''}
            </span>
          )}
        </Fact>
        {e.closes_on && <Fact label='Closes'>{fmtDate(e.closes_on)}</Fact>}
      </dl>

      {open && (
        <dl id={detailsId} className='flex flex-col gap-3 border-t pt-4'>
          <Fact label='What they ask for'>{e.requirements}</Fact>
          <Fact label='Proof that Nigerians can apply'>
            {e.proof}{' '}
            <a
              href={safeUrl(e.proof_url)}
              target='_blank'
              rel='noopener noreferrer'
              className='font-semibold text-gold underline underline-offset-4'
            >
              See the official page
            </a>
          </Fact>
          {onReport && (
            <button
              type='button'
              onClick={onReport}
              className='flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground'
            >
              <IconFlag size={16} /> Report a problem
            </button>
          )}
        </dl>
      )}

      <div className='flex flex-wrap items-center gap-2'>
        <Button asChild size='lg'>
          <a
            href={safeUrl(e.apply_url)}
            onClick={onApply}
            target='_blank'
            rel='noopener noreferrer'
          >
            Apply <IconExternalLink />
          </a>
        </Button>
        {onSave && (
          <Button
            variant='outline'
            size='lg'
            onClick={onSave}
            aria-pressed={saved}
          >
            {saved ? (
              <IconBookmarkFilled className='text-gold' />
            ) : (
              <IconBookmark />
            )}
            {saved ? 'Saved' : 'Save'}
          </Button>
        )}
        <Button
          variant='ghost'
          size='lg'
          className='has-[>svg]:px-3'
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((o) => !o)}
        >
          Details
          <IconChevronDown className={cn(open && 'rotate-180')} />
        </Button>
      </div>

      <p className='text-xs text-muted-foreground'>
        Checked {fmtDate(e.last_checked_on)}
        {e.link_ok_at && ` · Link tested ${fmtDate(e.link_ok_at)}`}
      </p>
    </article>
  )
}
