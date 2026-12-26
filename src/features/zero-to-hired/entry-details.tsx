import { Link } from '@tanstack/react-router'
import {
  IconBookmark,
  IconBookmarkFilled,
  IconExternalLink,
  IconFlag,
} from '@tabler/icons-react'
import {
  ELIGIBILITY,
  REGION,
  WORK_TYPE,
  type Entry,
  safeUrl,
  splitName,
  trackName,
  tracksLabel,
} from '@/lib/zero-to-hired'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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

/** Everything we know about one job or platform, with the button to go there. */
export function EntryDetails({
  entry: e,
  saved,
  pitch,
  onSave,
  onReport,
  onApply,
  onClose,
}: {
  entry: Entry | null
  saved?: boolean
  /** They can use the pitch builder. */
  pitch?: boolean
  onSave?: () => void
  onReport?: () => void
  onApply?: () => void
  onClose: () => void
}) {
  if (!e) return null
  const { title, company } = splitName(e)
  const job = e.kind === 'job'
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className='flex max-h-[85svh] flex-col gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-lg'>
        <div className='flex flex-col gap-5 overflow-y-auto p-5 md:p-7'>
          <DialogHeader className='pr-6 text-start'>
            <div className='mb-1 flex flex-wrap gap-1.5'>
              <Pill tone={e.region === 'nigeria' ? 'cream' : 'lavender'}>
                {REGION[e.region]}
              </Pill>
              <Pill tone={e.level === 'beginner' ? 'green' : 'sky'}>
                {e.level === 'beginner' ? 'Entry level' : 'Mid level'}
              </Pill>
              {e.work_type && <Pill tone='grey'>{WORK_TYPE[e.work_type]}</Pill>}
              <Pill tone='grey'>{tracksLabel(e.tracks)}</Pill>
            </div>
            <DialogTitle className='text-xl leading-snug font-extrabold'>
              {title}
            </DialogTitle>
            <DialogDescription>{company ?? 'Work platform'}</DialogDescription>
          </DialogHeader>

          {!job && (
            <p className='rounded-2xl bg-warm p-4 text-sm leading-relaxed text-[#4a5060]'>
              This opens the {title} website, not one job. Sign up there, then
              look for work that fits your skill.
            </p>
          )}

          <dl className='flex flex-col gap-4'>
            <Fact label='Pay'>{e.pay || 'Not published'}</Fact>
            <Fact label='How the money reaches Nigeria'>
              {e.payout_confirmed ? (
                e.payout_route
              ) : (
                <span className='text-[#7a4510]'>
                  Not confirmed{e.payout_route ? `. ${e.payout_route}` : ''}
                </span>
              )}
              <span className='block text-xs text-muted-foreground'>
                We last looked on{' '}
                {fmtDate(e.pay_checked_on ?? e.last_checked_on)}
              </span>
            </Fact>
            <Fact label='Experience'>
              {e.experience}
              {e.level === 'beginner'
                ? '. You can apply with a portfolio or training'
                : '. They want proof of past work'}
            </Fact>
            <Fact label='What they ask for'>{e.requirements}</Fact>
            {e.tracks.length > 1 && e.tracks.length < 7 && (
              <Fact label='Tracks'>{e.tracks.map(trackName).join(', ')}</Fact>
            )}
            <Fact label='Who can apply'>
              {ELIGIBILITY[e.eligibility]}. {e.proof}{' '}
              <a
                href={safeUrl(e.proof_url)}
                target='_blank'
                rel='noopener noreferrer'
                className='font-semibold text-gold underline underline-offset-4'
              >
                See the page
              </a>
            </Fact>
            {job && !e.work_type && (
              <Fact label='Where you work'>
                The advert does not say if it is remote or in an office. Ask
                before you accept.
              </Fact>
            )}
            {e.closes_on && <Fact label='Closes'>{fmtDate(e.closes_on)}</Fact>}
          </dl>

          {pitch && job && (
            <Link
              to='/zero-to-hired/pitch'
              search={{ job: e.id }}
              className='flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-gold'
            >
              Write a pitch for this job
              <span className='text-gold'>Start</span>
            </Link>
          )}

          <div className='flex flex-wrap items-center justify-between gap-x-4 text-xs text-muted-foreground'>
            <span>
              Checked {fmtDate(e.last_checked_on)}
              {e.link_ok_at && ` · Link tested ${fmtDate(e.link_ok_at)}`}
            </span>
            {onReport && (
              <button
                type='button'
                onClick={onReport}
                className='flex min-h-11 items-center gap-1.5 font-semibold hover:text-foreground'
              >
                <IconFlag size={16} /> Report a problem
              </button>
            )}
          </div>
        </div>

        <div className='flex gap-2 border-t p-4 md:px-7'>
          <Button asChild size='lg' className='min-w-0 flex-1'>
            <a
              href={safeUrl(e.apply_url)}
              onClick={onApply}
              target='_blank'
              rel='noopener noreferrer'
            >
              {job ? 'Apply' : 'Visit website'} <IconExternalLink />
            </a>
          </Button>
          {onSave && (
            <Button
              variant='outline'
              size='lg'
              onClick={onSave}
              aria-pressed={!!saved}
            >
              {saved ? (
                <IconBookmarkFilled className='text-gold' />
              ) : (
                <IconBookmark />
              )}
              {saved ? 'Saved' : 'Save'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
