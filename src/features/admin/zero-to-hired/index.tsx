import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  IconEyeOff,
  IconFileImport,
  IconPencil,
  IconPlus,
  IconRefresh,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { trackName } from '@/lib/zero-to-hired'
import {
  type AdminEntry,
  type AdminMember,
  type AdminReport,
  useZthAdmin,
} from '@/hooks/use-zth-admin'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import {
  EmptyState,
  PageHeading,
  Panel,
  Pill,
  StatTile,
  fmtDate,
} from '@/components/mt'
import { REPORT_REASONS } from '@/features/zero-to-hired/report-reasons'
import { EntryDialog } from './entry-dialog'
import { ImportDialog } from './import-dialog'

const STATUS = {
  published: { tone: 'green', label: 'Live' },
  waiting: { tone: 'sky', label: 'Waiting for link check' },
  held: { tone: 'peach', label: 'Held' },
  hidden: { tone: 'grey', label: 'Hidden' },
} as const

const HIDDEN = {
  admin: 'Hidden by an admin',
  dead_link: 'Link stopped working',
  closed: 'Closing date passed',
  unsafe: 'Marked unsafe',
} as const

const DAY = 86_400_000

function EntryRow({
  entry: e,
  onEdit,
  onHide,
  onRestore,
}: {
  entry: AdminEntry
  onEdit: () => void
  onHide: (reason: 'admin' | 'unsafe') => void
  onRestore: () => void
}) {
  const s = STATUS[e.status]
  const why =
    e.status === 'hidden' && e.hidden_reason
      ? HIDDEN[e.hidden_reason]
      : e.status === 'held'
        ? 'Something is missing or uncertain. Edit it to see.'
        : null
  return (
    <li className='flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between'>
      <div className='flex min-w-0 flex-col gap-1.5'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='font-bold'>{e.name}</span>
          <Pill tone={s.tone}>{s.label}</Pill>
          {e.is_preview && <Pill tone='grey'>Preview</Pill>}
        </div>
        <p className='text-sm text-muted-foreground'>
          {e.kind === 'job' ? 'Open now' : 'Regular'} ·{' '}
          {e.tracks.length === 7
            ? 'Every track'
            : e.tracks.map(trackName).join(', ') || 'No track'}
          {e.last_checked_on && ` · Checked ${fmtDate(e.last_checked_on)}`}
        </p>
        {(why || e.link_note) && (
          <p className='text-sm text-[#7a4510]'>
            {[why, e.link_note].filter(Boolean).join('. ')}
          </p>
        )}
      </div>
      <div className='flex shrink-0 gap-2'>
        <Button variant='outline' size='lg' onClick={onEdit}>
          <IconPencil /> Edit
        </Button>
        {e.status === 'hidden' ? (
          <Button variant='outline' size='lg' onClick={onRestore}>
            Bring back
          </Button>
        ) : (
          <Button variant='outline' size='lg' onClick={() => onHide('admin')}>
            <IconEyeOff /> Hide
          </Button>
        )}
      </div>
    </li>
  )
}

function Members({
  members,
  onSelect,
}: {
  members: AdminMember[]
  onSelect: (m: AdminMember, on: boolean) => void
}) {
  const label = (m: AdminMember) => {
    if (!m.is_active) return 'Suspended'
    if (!m.status) return 'Not selected'
    if (m.status.state === 'active') return `${m.status.days_left} days left`
    if (m.status.state === 'ended') return '60 days ended'
    return m.status.state === 'ready' ? 'Unlocked, not opened' : 'Locked'
  }
  return (
    <Panel title='Who can unlock Zero to Hired'>
      <p className='text-sm text-muted-foreground'>
        Switch on the people you chose. Nobody else sees the page. Paid people
        count from 26 December 2026.
      </p>
      <ul className='divide-y'>
        {members.map((m) => (
          <li
            key={m.influencer_id}
            className='flex min-h-16 items-center justify-between gap-4 py-3'
          >
            <div className='min-w-0'>
              <p className='truncate font-semibold'>{m.full_name}</p>
              <p className='text-sm text-muted-foreground'>
                {m.paid} paid · {label(m)}
              </p>
            </div>
            <Switch
              checked={m.selected}
              aria-label={`Select ${m.full_name}`}
              onCheckedChange={(on) => onSelect(m, on)}
            />
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Reports({
  reports,
  entries,
  onHide,
  onResolve,
}: {
  reports: AdminReport[]
  entries: AdminEntry[]
  onHide: (r: AdminReport, reason: 'admin' | 'unsafe') => void
  onResolve: (r: AdminReport) => void
}) {
  if (reports.length === 0) return <EmptyState title='No problems reported' />
  return (
    <Panel title='Reported by members'>
      <ul className='divide-y'>
        {reports.map((r) => (
          <li key={r.id} className='flex flex-col gap-3 py-4'>
            <div>
              <p className='font-bold'>
                {entries.find((e) => e.id === r.entry_id)?.name ?? 'Entry'}
              </p>
              <p className='text-sm'>
                {REPORT_REASONS.find((x) => x.id === r.reason)?.label}
                {r.detail && `: ${r.detail}`}
              </p>
              <p className='text-xs text-muted-foreground'>
                {fmtDate(r.created_at)}
              </p>
            </div>
            <div className='flex flex-wrap gap-2'>
              <Button
                size='lg'
                onClick={() =>
                  onHide(r, r.reason === 'scam' ? 'unsafe' : 'admin')
                }
              >
                <IconEyeOff /> Hide it
              </Button>
              <Button variant='outline' size='lg' onClick={() => onResolve(r)}>
                It's fine
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export function AdminZeroToHired() {
  const client = useQueryClient()
  const { data, isLoading, isError } = useZthAdmin()
  const refresh = () => client.invalidateQueries({ queryKey: ['zth'] })
  const [tab, setTab] = useState<'entries' | 'people' | 'reports'>('entries')
  const [show, setShow] = useState<'all' | AdminEntry['status']>('all')
  const [editing, setEditing] = useState<AdminEntry | 'new' | null>(null)
  const [importing, setImporting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [now] = useState(() => Date.now())

  async function save(
    run: PromiseLike<{ error: { message: string } | null }>,
    done?: string
  ) {
    const { error } = await run
    if (error) toast.error(error.message)
    else if (done) toast.success(done)
    await refresh()
    return !error
  }

  const hide = (id: string, reason: 'admin' | 'unsafe') =>
    save(
      supabase
        .from('zth_entries')
        .update({ status: 'hidden', hidden_reason: reason })
        .eq('id', id),
      reason === 'unsafe' ? 'Hidden everywhere, frozen lists too' : 'Hidden'
    )

  const resolve = (r: AdminReport) =>
    supabase
      .from('zth_reports')
      .update({ resolved_at: new Date().toISOString() })
      .eq('entry_id', r.entry_id)
      .is('resolved_at', null)

  async function checkLinks() {
    setChecking(true)
    const { data: res, error } = await supabase.functions.invoke(
      'zth-check-links',
      { body: {} }
    )
    setChecking(false)
    if (error) toast.error('The link check did not run. Please try again.')
    else
      toast.success(
        `${res.checked} links tested, ${res.hidden} hidden, ${res.unsure} need a look`
      )
    await refresh()
  }

  const entries = data?.entries ?? []
  const count = (s: AdminEntry['status']) =>
    entries.filter((e) => e.status === s).length
  const visible = entries.filter((e) => show === 'all' || e.status === show)
  const late =
    !!data &&
    entries.some((e) => e.status === 'published') &&
    (!data.lastRun ||
      now - new Date(data.lastRun.finished_at).getTime() > 2 * DAY)

  const tabs = [
    ['entries', 'Entries'],
    ['people', 'People'],
    [
      'reports',
      `Reports${data?.reports.length ? ` (${data.reports.length})` : ''}`,
    ],
  ] as const

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Zero to Hired'
          subtitle='The list, who can unlock it, and problems members report.'
        />

        {isLoading ? (
          <Skeleton className='h-72 w-full rounded-3xl' />
        ) : isError || !data ? (
          <EmptyState
            title='Zero to Hired is not switched on yet'
            text='The database part has not been added. Everything else in MoonTrack works as usual.'
          />
        ) : (
          <>
            <div className='flex flex-wrap gap-2'>
              {tabs.map(([id, label]) => (
                <button
                  key={id}
                  type='button'
                  aria-pressed={tab === id}
                  onClick={() => setTab(id)}
                  className={cn(
                    'min-h-11 rounded-full border px-4 text-sm font-semibold',
                    tab === id
                      ? 'border-transparent bg-foreground text-background'
                      : 'bg-white text-muted-foreground hover:bg-muted'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'entries' && (
              <>
                <section className='grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4'>
                  <StatTile
                    tone='mint'
                    label='Live'
                    value={count('published')}
                  />
                  <StatTile
                    tone='sky'
                    label='Waiting'
                    value={count('waiting')}
                    note='For the link check'
                  />
                  <StatTile tone='peach' label='Held' value={count('held')} />
                  <StatTile
                    tone='grey'
                    label='Hidden'
                    value={count('hidden')}
                  />
                </section>

                {late && (
                  <p className='rounded-2xl bg-[#fde8e8] px-4 py-3 text-sm text-[#9b1c1c]'>
                    The automatic link check has not run in the last 2 days.
                    Press “Check links now” and tell whoever looks after
                    MoonTrack.
                  </p>
                )}

                <div className='flex flex-wrap items-center gap-2'>
                  <Button size='lg' onClick={() => setEditing('new')}>
                    <IconPlus /> Add
                  </Button>
                  <Button
                    size='lg'
                    variant='outline'
                    onClick={() => setImporting(true)}
                  >
                    <IconFileImport /> Import
                  </Button>
                  <Button
                    size='lg'
                    variant='outline'
                    disabled={checking}
                    onClick={checkLinks}
                  >
                    <IconRefresh className={cn(checking && 'animate-spin')} />
                    {checking ? 'Checking…' : 'Check links now'}
                  </Button>
                </div>

                <Panel
                  title='Entries'
                  action={
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant='outline'>
                          Show: {show === 'all' ? 'All' : STATUS[show].label}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align='end'>
                        <DropdownMenuItem onSelect={() => setShow('all')}>
                          All
                        </DropdownMenuItem>
                        {(
                          ['published', 'waiting', 'held', 'hidden'] as const
                        ).map((s) => (
                          <DropdownMenuItem key={s} onSelect={() => setShow(s)}>
                            {STATUS[s].label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  }
                >
                  <p className='text-sm text-muted-foreground'>
                    {data.lastRun
                      ? `Last link check ${fmtDate(data.lastRun.finished_at)}: ${data.lastRun.checked} tested, ${data.lastRun.hidden} hidden, ${data.lastRun.unsure} need a look.`
                      : 'Links have not been checked yet.'}
                  </p>
                  {visible.length === 0 ? (
                    <EmptyState title='Nothing here yet' />
                  ) : (
                    <ul className='divide-y'>
                      {visible.map((e) => (
                        <EntryRow
                          key={e.id}
                          entry={e}
                          onEdit={() => setEditing(e)}
                          onHide={(reason) => hide(e.id, reason)}
                          onRestore={() =>
                            save(
                              supabase
                                .from('zth_entries')
                                .update({
                                  status: 'waiting',
                                  ...(e.link_state === 'dead'
                                    ? { link_state: 'unchecked' }
                                    : {}),
                                })
                                .eq('id', e.id),
                              'Approved again'
                            )
                          }
                        />
                      ))}
                    </ul>
                  )}
                </Panel>
              </>
            )}

            {tab === 'people' && (
              <Members
                members={data.members}
                onSelect={(m, on) =>
                  save(
                    supabase.rpc('zth_admin_select', {
                      p_influencer: m.influencer_id,
                      p_selected: on,
                    })
                  )
                }
              />
            )}

            {tab === 'reports' && (
              <Reports
                reports={data.reports}
                entries={entries}
                onHide={async (r, reason) => {
                  if (await hide(r.entry_id, reason)) await save(resolve(r))
                }}
                onResolve={(r) => save(resolve(r), 'Marked as fine')}
              />
            )}
          </>
        )}

        {editing && (
          <EntryDialog
            key={editing === 'new' ? 'new' : editing.id}
            entry={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={refresh}
          />
        )}
        {importing && (
          <ImportDialog onClose={() => setImporting(false)} onDone={refresh} />
        )}
      </Main>
    </>
  )
}
