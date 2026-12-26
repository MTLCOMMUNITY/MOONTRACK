import { useMemo, useState } from 'react'
import { IconChevronDown } from '@tabler/icons-react'
import { toast } from 'sonner'
import {
  type Entry,
  type Filters,
  type TrackerItem,
  type ZthStatus,
  TRACKS,
  filterEntries,
  isDue,
} from '@/lib/zero-to-hired'
import {
  useZthAction,
  useZthList,
  useZthTracker,
} from '@/hooks/use-zero-to-hired'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState, StatTile, fmtDate } from '@/components/mt'
import { AppliedDialog } from './applied-dialog'
import { EntryCard } from './entry-card'
import { EntryDetails } from './entry-details'
import { rememberApply } from './pending-apply'
import { ReportDialog } from './report-dialog'
import { Tracker } from './tracker'

type Tab = 'job' | 'place' | 'tracker'

function Tiles({ status, items }: { status: ZthStatus; items: TrackerItem[] }) {
  const left = status.days_left ?? 0
  const ended = status.state === 'ended'
  const due = items.filter((t) => isDue(t)).length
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
              ? `Ended ${fmtDate(status.ends_at ?? '')}. You keep your tracker and this list.`
              : `Ends ${fmtDate(status.ends_at ?? '')}. You keep your tracker after that.`
          }
        />
      </div>
      <StatTile
        tone='grey'
        label='Saved'
        value={items.length - applied}
        note='Not applied yet'
      />
      <StatTile
        tone='mint'
        label='Applied'
        value={applied}
        note={due > 0 ? `${due} to follow up today` : 'Nothing to follow up'}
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
    <div className='relative min-w-0 sm:w-52'>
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
  const act = useZthAction()
  const [tab, setTab] = useState<Tab>('job')
  const [filters, setFilters] = useState<Filters>({
    track: 'all',
    level: 'all',
  })
  const [viewing, setViewing] = useState<Entry | null>(null)
  const [reporting, setReporting] = useState<Entry | null>(null)

  const entries = useMemo(() => list.data?.entries ?? [], [list.data])
  const items = tracker.data ?? []
  const savedBy = new Map(items.map((t) => [t.entry_id, t]))
  const count = (kind: Entry['kind']) =>
    entries.filter((e) => e.kind === kind).length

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
      setViewing(null)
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

  function results(kind: Entry['kind']) {
    if (list.isLoading) return <Skeleton className='h-72 w-full rounded-3xl' />
    if (list.isError)
      return (
        <p className='rounded-2xl bg-[#fde8e8] px-4 py-3 text-sm text-[#9b1c1c]'>
          We couldn't load the list. Please refresh the page.
        </p>
      )
    const shown = filterEntries(entries, filters).filter((e) => e.kind === kind)
    if (shown.length === 0)
      return (
        <EmptyState
          title={
            count(kind) === 0 ? 'Nothing here yet' : 'Nothing matches this'
          }
          text={
            count(kind) === 0
              ? 'We only add something after it passes our checks.'
              : 'Try another track or level.'
          }
        />
      )
    return (
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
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
    )
  }

  const tabs: { id: Tab; label: string; n: number }[] = [
    { id: 'job', label: 'Jobs', n: count('job') },
    { id: 'place', label: 'Platforms', n: count('place') },
    { id: 'tracker', label: 'My tracker', n: items.length },
  ]

  return (
    <>
      <Tiles status={status} items={items} />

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
              <span className='font-medium text-muted-foreground'>{t.n}</span>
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
            {results(kind)}
          </TabsContent>
        ))}

        <TabsContent value='tracker'>
          {tracker.isLoading ? (
            <Skeleton className='h-56 w-full rounded-3xl' />
          ) : (
            <Tracker
              items={items}
              listedIds={new Set(entries.map((e) => e.id))}
              onSave={saveItem}
              onRemove={(id) => run('zth_untrack', { p_id: id })}
            />
          )}
        </TabsContent>
      </Tabs>

      <EntryDetails
        entry={viewing}
        saved={!!viewing && savedBy.has(viewing.id)}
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
