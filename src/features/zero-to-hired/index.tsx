import { useMemo, useState } from 'react'
import { IconCheck, IconX } from '@tabler/icons-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  type Entry,
  type Filters,
  type TrackerItem,
  type ZthStatus,
  TRACKS,
  filterEntries,
  groupEntries,
  isDue,
} from '@/lib/zero-to-hired'
import { useCurrentUser } from '@/hooks/use-current-user'
import {
  noticeText,
  useZthAction,
  useZthList,
  useZthPreviews,
  useZthStatus,
  useZthTracker,
} from '@/hooks/use-zero-to-hired'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { EmptyState, PageHeading, fmtDate } from '@/components/mt'
import { AppliedDialog } from './applied-dialog'
import { EntryCard } from './entry-card'
import { rememberApply } from './pending-apply'
import { ReportDialog } from './report-dialog'
import { Tracker } from './tracker'

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type='button'
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-gold',
        on
          ? 'border-transparent bg-foreground text-background'
          : 'bg-white text-muted-foreground hover:bg-muted'
      )}
    >
      {children}
    </button>
  )
}

function DaysLeft({ status }: { status: ZthStatus }) {
  const left = status.days_left ?? 0
  const ended = status.state === 'ended'
  const tone = ended
    ? 'bg-muted'
    : left <= 3
      ? 'bg-[#fde8e8]'
      : left <= 14
        ? 'bg-peach'
        : 'bg-mint'
  return (
    <section className={cn('flex flex-col gap-3 rounded-3xl p-5', tone)}>
      <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
        <p className='text-2xl font-extrabold tracking-tight md:text-3xl'>
          {ended
            ? 'Your 60 days have ended'
            : left === 1
              ? 'Last day'
              : `${left} days left`}
        </p>
        <p className='text-sm text-[#4a5060]'>
          {ended ? 'Ended' : 'Ends'} {fmtDate(status.ends_at ?? '')}
        </p>
      </div>
      {!ended && (
        <div
          role='progressbar'
          aria-label='Days left'
          aria-valuemin={0}
          aria-valuemax={60}
          aria-valuenow={left}
          className='h-2 overflow-hidden rounded-full bg-white/80'
        >
          <div
            className='h-full rounded-full bg-foreground'
            style={{ width: `${(left / 60) * 100}%` }}
          />
        </div>
      )}
      {ended && (
        <p className='text-sm text-[#4a5060]'>
          The list below is frozen, so links may have changed. Your tracker
          still works.
        </p>
      )}
    </section>
  )
}

function Seats({ status }: { status: ZthStatus }) {
  const done = Math.min(status.paid, status.needed)
  return (
    <div className='flex flex-col gap-3'>
      <div className='flex gap-3' aria-hidden>
        {Array.from({ length: status.needed }).map((_, i) => (
          <span
            key={i}
            className={cn(
              'flex size-12 items-center justify-center rounded-full text-base font-bold',
              i < done
                ? 'bg-primary text-primary-foreground'
                : 'border-2 border-dashed border-[#c9b48c] text-[#6b4e1f]'
            )}
          >
            {i < done ? <IconCheck size={22} stroke={2.6} /> : i + 1}
          </span>
        ))}
      </div>
      <p className='text-lg font-bold'>
        {done} of {status.needed} people have secured their seats
      </p>
    </div>
  )
}

function Previews({ userId }: { userId: string }) {
  const { data } = useZthPreviews(userId)
  if (!data?.length) return null
  return (
    <section className='flex flex-col gap-4'>
      <h2 className='text-lg font-bold'>A look inside</h2>
      <div className='grid gap-4 lg:grid-cols-2'>
        {data.map((e) => (
          <EntryCard key={e.id} entry={e} />
        ))}
      </div>
    </section>
  )
}

function Opened({ status, userId }: { status: ZthStatus; userId: string }) {
  const list = useZthList(userId, true, status.state)
  const tracker = useZthTracker(userId, true)
  const act = useZthAction()
  const [tab, setTab] = useState<'list' | 'tracker'>('list')
  const [filters, setFilters] = useState<Filters>({
    track: 'all',
    beginner: false,
    kind: 'all',
  })
  const [reporting, setReporting] = useState<Entry | null>(null)

  const entries = useMemo(() => list.data?.entries ?? [], [list.data])
  const items = tracker.data ?? []
  const savedBy = new Map(items.map((t) => [t.entry_id, t]))
  const shown = filterEntries(entries, filters)
  const groups = groupEntries(shown, filters.track)
  const due = items.filter((t) => isDue(t)).length

  async function run(name: string, args: Record<string, unknown>) {
    try {
      await act(name, args)
      return true
    } catch (e) {
      toast.error((e as Error).message)
      return false
    }
  }

  function toggleSave(e: Entry) {
    const saved = savedBy.get(e.id)
    if (!saved) return run('zth_track', { p_entry: e.id })
    if (saved.status !== 'saved') {
      setTab('tracker')
      toast('You already applied here, so it stays in your tracker.')
      return
    }
    return run('zth_untrack', { p_id: saved.id })
  }

  const saveItem = async (t: TrackerItem) => {
    await run('zth_track_update', {
      p_id: t.id,
      p_status: t.status,
      p_applied_on: t.applied_on,
      p_follow_up_on: t.follow_up_on,
      p_note: t.note,
    })
  }

  return (
    <>
      <DaysLeft status={status} />

      <div className='flex gap-2'>
        <Chip on={tab === 'list'} onClick={() => setTab('list')}>
          Places
        </Chip>
        <Chip on={tab === 'tracker'} onClick={() => setTab('tracker')}>
          My tracker{items.length > 0 && ` (${items.length})`}
          {due > 0 && ` · ${due} due`}
        </Chip>
      </div>

      {tab === 'tracker' ? (
        tracker.isLoading ? (
          <Skeleton className='h-56 w-full rounded-3xl' />
        ) : (
          <Tracker
            items={items}
            listedIds={new Set(entries.map((e) => e.id))}
            onSave={saveItem}
            onRemove={(id) => run('zth_untrack', { p_id: id })}
          />
        )
      ) : (
        <>
          <section aria-label='Filters' className='flex flex-col gap-3'>
            <div className='flex flex-col gap-1.5'>
              <label
                htmlFor='zth-track'
                className='text-xs font-medium text-muted-foreground'
              >
                Track
              </label>
              <select
                id='zth-track'
                value={filters.track}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, track: e.target.value }))
                }
                className='h-11 w-full rounded-full border border-input bg-white px-4 text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-gold md:max-w-xs md:text-sm'
              >
                <option value='all'>All tracks</option>
                {TRACKS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className='flex flex-wrap gap-2'>
              {(
                [
                  ['all', 'All'],
                  ['place', 'Regular'],
                  ['job', 'Open now'],
                ] as const
              ).map(([kind, label]) => (
                <Chip
                  key={kind}
                  on={filters.kind === kind}
                  onClick={() => setFilters((f) => ({ ...f, kind }))}
                >
                  {label}
                </Chip>
              ))}
              <Chip
                on={filters.beginner}
                onClick={() =>
                  setFilters((f) => ({ ...f, beginner: !f.beginner }))
                }
              >
                Beginner friendly
              </Chip>
            </div>
          </section>

          {list.isLoading ? (
            <Skeleton className='h-72 w-full rounded-3xl' />
          ) : list.isError ? (
            <p className='rounded-2xl bg-[#fde8e8] px-4 py-3 text-sm text-[#9b1c1c]'>
              We couldn't load the list. Please refresh the page.
            </p>
          ) : groups.length === 0 ? (
            <EmptyState
              title={
                entries.length === 0
                  ? 'No places yet'
                  : 'Nothing matches these filters'
              }
              text={
                entries.length === 0
                  ? 'We only add a place after it passes our checks.'
                  : 'Try another track, or turn off a filter.'
              }
            />
          ) : (
            groups.map((g) => (
              <section key={g.id} className='flex flex-col gap-4'>
                <h2 className='flex items-baseline gap-2 text-lg font-bold'>
                  {g.name}
                  <span className='text-sm font-medium text-muted-foreground'>
                    {g.entries.length}
                  </span>
                </h2>
                <div className='grid items-start gap-4 lg:grid-cols-2'>
                  {g.entries.map((e) => (
                    <EntryCard
                      key={e.id}
                      entry={e}
                      saved={savedBy.has(e.id)}
                      onSave={() => toggleSave(e)}
                      onReport={() => setReporting(e)}
                      onApply={() => {
                        const s = savedBy.get(e.id)?.status
                        if (!s || s === 'saved') rememberApply(e)
                      }}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </>
      )}

      <AppliedDialog
        onYes={async (id) => {
          if (await run('zth_mark_applied', { p_entry: id }))
            toast.success('Added to your tracker. Follow up in 7 days.')
        }}
      />

      <ReportDialog
        entry={reporting}
        onClose={() => setReporting(null)}
        onSend={(e, reason, detail) =>
          act('zth_report', {
            p_entry: e.id,
            p_reason: reason,
            p_detail: detail,
          })
        }
      />
    </>
  )
}

export function ZeroToHired() {
  const user = useCurrentUser()
  const userId = user.isAdmin ? '' : user.id
  const { data: status, isPending } = useZthStatus(userId)
  const act = useZthAction()
  const [opening, setOpening] = useState(false)
  const loading = user.loading || (!!userId && isPending)

  async function open() {
    setOpening(true)
    try {
      await act('zth_open')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setOpening(false)
    }
  }

  const notice =
    status?.notice && !['ready', 'ended'].includes(status.notice)
      ? status.notice
      : null

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Zero to Hired'
          subtitle='Checked places where Nigerians can use their skill to earn.'
        />

        {loading ? (
          <Skeleton className='h-56 w-full rounded-3xl' />
        ) : !status ? (
          <EmptyState
            title='This page is not available on your account'
            text='Your links, earnings and payouts work as usual.'
          />
        ) : (
          <>
            {notice && (
              <div
                role='status'
                className='flex items-start justify-between gap-3 rounded-2xl bg-cream py-3 pr-2 pl-4 text-sm text-[#6b4e1f]'
              >
                <p className='py-1.5'>
                  <strong>{noticeText(notice).title}.</strong>{' '}
                  {noticeText(notice).text}
                </p>
                <button
                  type='button'
                  aria-label='Dismiss'
                  onClick={() => act('zth_dismiss', { p_notice: notice })}
                  className='flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-white/60'
                >
                  <IconX size={18} />
                </button>
              </div>
            )}

            {status.state === 'locked' && (
              <>
                <section className='flex flex-col gap-4 rounded-3xl bg-cream p-5 md:p-7'>
                  <Seats status={status} />
                  <p className='max-w-xl text-sm leading-relaxed text-[#4a5060]'>
                    This opens by itself when 3 people secure their seats
                    through your link. Payments from 26 December 2026 count. You
                    earn your commission on each person either way.
                  </p>
                </section>
                <Previews userId={userId} />
              </>
            )}

            {status.state === 'ready' && (
              <section className='flex flex-col gap-5 rounded-3xl bg-cream p-5 md:p-7'>
                <Seats status={status} />
                <div className='flex max-w-xl flex-col gap-2 leading-relaxed'>
                  <p className='text-xl font-extrabold'>It's yours to open.</p>
                  <p className='text-sm text-[#4a5060]'>
                    Your 60 days start when you tap the button, not before.
                    After that, you keep your tracker and a frozen copy of the
                    list.
                  </p>
                </div>
                <Button
                  size='lg'
                  className='w-full bg-foreground text-background hover:bg-foreground/90 sm:w-fit'
                  disabled={opening}
                  onClick={open}
                >
                  {opening ? 'Opening…' : 'Open and start my 60 days'}
                </Button>
              </section>
            )}

            {(status.state === 'active' || status.state === 'ended') && (
              <Opened status={status} userId={userId} />
            )}
          </>
        )}
      </Main>
    </>
  )
}
