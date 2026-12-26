import { useMemo, useState } from 'react'
import { IconChevronDown, IconX } from '@tabler/icons-react'
import { toast } from 'sonner'
import {
  type Entry,
  type Filters,
  type TrackerItem,
  type ZthStatus,
  TRACKS,
  WORK_TYPE,
  addDays,
  filterEntries,
  isDue,
  today,
} from '@/lib/zero-to-hired'
import { usePitches } from '@/hooks/use-pitch'
import { usePreps } from '@/hooks/use-prep'
import {
  useZthAction,
  useZthList,
  useZthTracker,
  useZthTrackerAction,
} from '@/hooks/use-zero-to-hired'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState, StatTile, fmtDate } from '@/components/mt'
import { CvLine } from '@/features/cv/line'
import { PitchLine } from '@/features/pitch/line'
import { PortfolioLine } from '@/features/portfolio/line'
import { PrepLine } from '@/features/prep/line'
import { AfterDays } from './after-days'
import { AppliedDialog } from './applied-dialog'
import { EntryCard } from './entry-card'
import { EntryDetails } from './entry-details'
import { rememberApply } from './pending-apply'
import { ReportDialog } from './report-dialog'
import { Tracker } from './tracker'

const NO_FILTERS: Filters = {
  track: 'all',
  level: 'all',
  region: 'all',
  work: 'all',
  pay: 'all',
}

type Tab = 'job' | 'place' | 'tracker'

/** What to do next. Never says there is nothing to follow up while a date is set. */
function followUp(items: TrackerItem[]) {
  const due = items.filter((t) => isDue(t)).length
  if (due > 0) return `${due} to follow up today`
  const next = items
    .filter((t) => t.follow_up_on && t.status !== 'replied')
    .map((t) => t.follow_up_on as string)
    .sort()[0]
  return next
    ? `Next follow-up ${fmtDate(next).slice(0, 6)}`
    : 'No follow-ups yet'
}

function Tiles({
  status,
  items,
  loading,
}: {
  status: ZthStatus
  items: TrackerItem[]
  loading: boolean
}) {
  const left = status.days_left ?? 0
  const ended = status.state === 'ended'
  const applied = items.filter((t) => t.status !== 'saved').length
  return (
    <section className='grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4'>
      <div className='col-span-2 grid md:col-span-1'>
        <StatTile
          tone={ended ? 'grey' : left <= 14 ? 'peach' : 'cream'}
          label='Your 60 days'
          value={
            ended ? 'Ended' : left === 1 ? 'Last day' : `${left} days left`
          }
          note={
            ended
              ? `Ended ${fmtDate(status.ends_at ?? '')}. See what you keep below.`
              : `Ends ${fmtDate(status.ends_at ?? '')}. See what you keep below.`
          }
        />
      </div>
      <StatTile
        tone='grey'
        label='Saved'
        value={items.length - applied}
        note={loading ? undefined : 'Not applied yet'}
        loading={loading}
      />
      <StatTile
        tone='mint'
        label='Applied'
        value={applied}
        note={loading ? undefined : followUp(items)}
        loading={loading}
      />
    </section>
  )
}

function Pick({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  children: React.ReactNode
}) {
  return (
    <div className='relative min-w-0 sm:w-44'>
      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className='h-11 w-full appearance-none truncate rounded-2xl border border-input bg-white pr-10 pl-4 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-gold sm:text-sm'
      >
        {children}
      </select>
      <IconChevronDown
        size={18}
        aria-hidden
        className='pointer-events-none absolute top-3 right-3.5 text-muted-foreground'
      />
    </div>
  )
}

const about = {
  job: 'Open jobs from companies. The link takes you to the job advert.',
  place:
    'Websites where people find work again and again. You sign up once, then look for work there.',
}

export function Opened({
  status,
  userId,
}: {
  status: ZthStatus
  userId: string
}) {
  const list = useZthList(userId, true, status.state)
  const tracker = useZthTracker(userId, true)
  const pitches = usePitches(userId).data
  const preps = usePreps(userId).data
  // Newest first, so keep the first one seen for each application.
  const byTracker = pitches
    ? new Map(
        [...pitches]
          .reverse()
          .flatMap((p) => (p.tracker_id ? [[p.tracker_id, p.id] as const] : []))
      )
    : null
  const act = useZthAction()
  const track = useZthTrackerAction(userId)
  const [tab, setTab] = useState<Tab>('job')
  const [filters, setFilters] = useState(NO_FILTERS)
  // The workplace and pay filters are only on the Jobs tab.
  const filtering = Object.entries(filters).some(
    ([k, v]) => v !== 'all' && (!['work', 'pay'].includes(k) || tab === 'job')
  )
  const clear = () => setFilters(NO_FILTERS)
  const [viewing, setViewing] = useState<Entry | null>(null)
  const [reporting, setReporting] = useState<Entry | null>(null)

  const entries = useMemo(() => list.data?.entries ?? [], [list.data])
  const items = tracker.data ?? []
  const savedBy = new Map(items.map((t) => [t.entry_id, t]))
  const count = (kind: Entry['kind']) =>
    entries.filter((e) => e.kind === kind).length

  async function run(
    name: string,
    args: Record<string, unknown>,
    change: (items: TrackerItem[]) => TrackerItem[]
  ) {
    try {
      await track(name, args, change)
      return true
    } catch (e) {
      toast.error((e as Error).message)
      return false
    }
  }

  /** The row as it will look once saved. The real one replaces it a moment later. */
  const newItem = (e: Entry): TrackerItem => ({
    id: `new-${e.id}`,
    entry_id: e.id,
    entry_name: e.name,
    entry_url: e.apply_url,
    status: 'saved',
    applied_on: null,
    follow_up_on: null,
    note: null,
  })

  function toggleSave(e: Entry) {
    const saved = savedBy.get(e.id)
    if (!saved)
      return run('zth_track', { p_entry: e.id }, (l) => [newItem(e), ...l])
    if (saved.id.startsWith('new-')) return // Still saving the first tap.
    if (saved.status !== 'saved') {
      setViewing(null)
      setTab('tracker')
      toast('You already applied here, so it stays in your tracker.')
      return
    }
    return remove(saved.id)
  }

  const remove = (id: string) =>
    run('zth_untrack', { p_id: id }, (l) => l.filter((t) => t.id !== id))

  async function markApplied(id: string) {
    const e = entries.find((x) => x.id === id)
    const ok = await run('zth_mark_applied', { p_entry: id }, (l) => {
      const old = l.find((t) => t.entry_id === id) ?? (e && newItem(e))
      if (!old || old.status !== 'saved') return l
      return [
        {
          ...old,
          status: 'applied',
          applied_on: today(),
          follow_up_on: addDays(today(), 7),
        },
        ...l.filter((t) => t.entry_id !== id),
      ]
    })
    if (ok) toast.success('Added to your tracker. Follow up in 7 days.')
  }

  const saveItem = async (t: TrackerItem) => {
    await run(
      'zth_track_update',
      {
        p_id: t.id,
        p_status: t.status,
        p_applied_on: t.applied_on,
        p_follow_up_on: t.follow_up_on,
        p_note: t.note,
      },
      (l) => l.map((x) => (x.id === t.id ? t : x))
    )
  }

  function results(kind: Entry['kind']) {
    if (list.isLoading) return <Skeleton className='h-72 w-full rounded-3xl' />
    if (list.isError)
      return (
        <p className='rounded-2xl bg-[#fde8e8] px-4 py-3 text-sm text-[#9b1c1c]'>
          We couldn't load the list. Please refresh the page.
        </p>
      )
    const shown = filterEntries(entries, filters).filter((e) => e.kind === kind)
    const all = count(kind)
    const [one, many] =
      kind === 'job' ? ['job', 'jobs'] : ['platform', 'platforms']
    if (all === 0)
      return (
        <EmptyState
          title={`No ${many} here right now`}
          text='We only add something after it passes our checks. Look again in a few days.'
        />
      )
    if (shown.length === 0)
      return (
        <div className='flex flex-col items-center gap-1'>
          <EmptyState
            title={`No ${many} match what you picked`}
            text={`There are ${all} on the full list. Change one filter, or clear them all.`}
          />
          <Button size='lg' variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </div>
      )
    return (
      <div className='flex flex-col gap-4'>
        <div className='flex min-h-11 items-center justify-between gap-3'>
          <p role='status' className='text-sm font-semibold'>
            {filtering
              ? `Showing ${shown.length} of ${all} ${all === 1 ? one : many}`
              : `${all} ${all === 1 ? one : many}`}
          </p>
          {filtering && (
            <Button size='lg' variant='outline' onClick={clear}>
              <IconX /> Clear filters
            </Button>
          )}
        </div>
        <div className='grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3'>
          {shown.map((e) => (
            <EntryCard
              key={e.id}
              entry={e}
              saved={savedBy.has(e.id)}
              onSave={() => toggleSave(e)}
              onDetails={() => setViewing(e)}
            />
          ))}
        </div>
      </div>
    )
  }

  const known = !list.isLoading && !list.isError
  const tabs: { id: Tab; label: string; n: number | null }[] = [
    { id: 'job', label: 'Jobs', n: known ? count('job') : null },
    { id: 'place', label: 'Platforms', n: known ? count('place') : null },
    {
      id: 'tracker',
      label: 'My tracker',
      n: tracker.data ? items.length : null,
    },
  ]

  return (
    <>
      <Tiles status={status} items={items} loading={!tracker.data} />
      <div className='grid gap-3 empty:hidden md:grid-cols-2 md:gap-4'>
        <CvLine userId={userId} />
        <PortfolioLine userId={userId} />
        <PitchLine userId={userId} />
        <PrepLine userId={userId} />
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as Tab)}
        className='gap-5'
      >
        <TabsList className='h-12 w-full rounded-2xl p-1 sm:w-fit'>
          {tabs.map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className='h-10 rounded-xl px-2 font-semibold text-muted-foreground data-[state=active]:bg-white data-[state=active]:text-foreground sm:px-5'
            >
              {t.label}
              {t.n === null ? (
                <Skeleton
                  aria-label='Loading'
                  className='h-4 w-4 rounded-full bg-black/10'
                />
              ) : (
                <span className='font-medium text-muted-foreground'>{t.n}</span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {(['job', 'place'] as const).map((kind) => (
          <TabsContent key={kind} value={kind} className='flex flex-col gap-5'>
            <div className='flex flex-col justify-between gap-4 lg:flex-row lg:items-center'>
              <p className='max-w-md text-sm text-muted-foreground'>
                {status.state === 'ended'
                  ? 'This is the list from your last day. It no longer updates, so some links may have changed.'
                  : about[kind]}
              </p>
              <div className='grid grid-cols-2 gap-2 sm:flex'>
                {kind === 'job' && (
                  <Pick
                    id='zth-work'
                    label='Remote, hybrid or office'
                    value={filters.work}
                    onChange={(v) =>
                      setFilters((f) => ({ ...f, work: v as Filters['work'] }))
                    }
                  >
                    <option value='all'>Any workplace</option>
                    {Object.entries(WORK_TYPE).map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </Pick>
                )}
                <div
                  className={
                    kind === 'job' ? 'contents' : 'col-span-2 sm:contents'
                  }
                >
                  <Pick
                    id={`zth-region-${kind}`}
                    label='Nigeria or International'
                    value={filters.region}
                    onChange={(v) =>
                      setFilters((f) => ({
                        ...f,
                        region: v as Filters['region'],
                      }))
                    }
                  >
                    <option value='all'>All locations</option>
                    <option value='nigeria'>Nigeria only</option>
                    <option value='international'>International only</option>
                  </Pick>
                </div>
                <Pick
                  id={`zth-track-${kind}`}
                  label='Track'
                  value={filters.track}
                  onChange={(track) => setFilters((f) => ({ ...f, track }))}
                >
                  <option value='all'>All tracks</option>
                  {TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Pick>
                <Pick
                  id={`zth-level-${kind}`}
                  label='Level'
                  value={filters.level}
                  onChange={(v) =>
                    setFilters((f) => ({
                      ...f,
                      level: v as Filters['level'],
                    }))
                  }
                >
                  <option value='all'>All levels</option>
                  <option value='beginner'>Entry level</option>
                  <option value='experienced'>Mid level</option>
                </Pick>
              </div>
            </div>
            {kind === 'job' && count('job') > 0 && (
              <label className='flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm font-medium'>
                <Checkbox
                  className='size-5'
                  checked={filters.pay === 'shown'}
                  onCheckedChange={(on) =>
                    setFilters((f) => ({
                      ...f,
                      pay: on === true ? 'shown' : 'all',
                    }))
                  }
                />
                Only jobs that show their pay
              </label>
            )}
            {results(kind)}
          </TabsContent>
        ))}

        <TabsContent value='tracker'>
          {!tracker.data ? (
            <Skeleton className='h-56 w-full rounded-3xl' />
          ) : (
            <Tracker
              items={items}
              listedIds={new Set(entries.map((e) => e.id))}
              pitches={byTracker}
              prep={!!preps}
              onSave={saveItem}
              onRemove={remove}
            />
          )}
        </TabsContent>
      </Tabs>

      <AfterDays state={status.state} />

      <EntryDetails
        entry={viewing}
        saved={!!viewing && savedBy.has(viewing.id)}
        pitch={!!pitches}
        onSave={() => viewing && toggleSave(viewing)}
        onReport={() => {
          setReporting(viewing)
          setViewing(null)
        }}
        onApply={() => {
          if (!viewing) return
          const s = savedBy.get(viewing.id)?.status
          if (!s || s === 'saved') rememberApply(viewing)
          // Let the link open first, then close behind it.
          setTimeout(() => setViewing(null), 0)
        }}
        onClose={() => setViewing(null)}
      />

      <AppliedDialog onYes={markApplied} />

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
