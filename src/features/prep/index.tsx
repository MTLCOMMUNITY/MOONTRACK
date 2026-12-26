import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
import {
  IconArrowLeft,
  IconCheck,
  IconChevronDown,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { guideFor } from '@/lib/cv/tracks'
import { type Track, readCv } from '@/lib/cv/types'
import { type Me, meFrom, readPitch } from '@/lib/pitch/types'
import { bestProject } from '@/lib/pitch/write'
import { readPf } from '@/lib/portfolio/types'
import {
  type Answer,
  type Prep,
  type SavedPrep,
  type Start,
  blanks,
  checkAnswer,
  newPrep,
  readPrep,
  startFromPitch,
  trackNames,
} from '@/lib/prep/prep'
import { BEFORE, DAY, forWho } from '@/lib/prep/questions'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { type Entry, type TrackerItem, splitName } from '@/lib/zero-to-hired'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useDraftSaver } from '@/hooks/use-draft-saver'
import { type PitchRow, usePitches } from '@/hooks/use-pitch'
import {
  type PrepRow,
  usePrep,
  usePrepRefresh,
  usePreps,
} from '@/hooks/use-prep'
import { useZthList, useZthTracker } from '@/hooks/use-zero-to-hired'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyButton } from '@/components/copy-button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { EmptyState, PageHeading } from '@/components/mt'
import { Preparing } from '@/components/preparing'
import { SaveLine } from '@/features/cv'
import { Field, Notes } from '@/features/cv/fields'

const route = getRouteApi('/_authenticated/zero-to-hired/interview')

const trackOf = (s: SavedPrep): Track => {
  const t = readPf(s.portfolio).track || readCv(s.cv).track
  return guideFor(t) ? (t as Track) : 'product-design'
}

/** From a tracked job: the listing says what they want and what they pay. */
function startFromItem(
  me: Me,
  track: Track,
  item: TrackerItem,
  entry?: Entry
): Start {
  const named = splitName({ kind: 'job', name: item.entry_name })
  // Some entries are only a company name. Then the role is the person's own.
  const company = named.company || named.title
  const title = named.company
    ? named.title
    : me.title || (guideFor(track)?.name ?? 'Practice')
  const asks = `${title}. ${entry?.requirements ?? ''}`
  return {
    for: 'job',
    role: title,
    company,
    // The listing's own track when it has just one, so the questions fit the job.
    track:
      entry?.tracks.length === 1 && guideFor(entry.tracks[0] ?? '')
        ? (entry.tracks[0] as Track)
        : track,
    project: bestProject(asks, me) ?? me.projects[0] ?? null,
    did: '',
    need: '',
    notice: '',
    pay: entry?.pay ?? '',
    abroad: entry?.region === 'international',
  }
}

function Question({
  a,
  n,
  me,
  open,
  onOpen,
  onChange,
}: {
  a: Answer
  n: number
  me: Me
  open: boolean
  onOpen: () => void
  onChange: (text: string) => void
}) {
  const left = blanks(a.text)
  const ready = !!a.text.trim() && !left
  return (
    <section className='rounded-3xl border bg-white'>
      <h3>
        <button
          type='button'
          aria-expanded={open}
          onClick={onOpen}
          className='flex min-h-16 w-full items-center gap-3 rounded-3xl px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-gold sm:px-5'
        >
          <span
            className={cn(
              'relative flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold',
              ready ? 'bg-[#e3f7ea] text-[#1d6b3f]' : 'bg-cream text-[#6b4e1f]'
            )}
          >
            {n}
            {ready && (
              <span className='absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full border-2 border-white bg-[#1d8a4e] text-white'>
                <IconCheck size={10} stroke={4} />
              </span>
            )}
          </span>
          <span className='min-w-0 flex-1'>
            <span className='block text-base leading-snug font-bold'>
              {a.q}
            </span>
            <span className='text-xs font-normal text-muted-foreground'>
              {ready
                ? 'Ready to practise'
                : left
                  ? `${left} ${left === 1 ? 'part' : 'parts'} to fill`
                  : 'Not started'}
            </span>
          </span>
          <IconChevronDown
            size={20}
            className={cn(
              'shrink-0 text-muted-foreground transition-transform',
              open && 'rotate-180'
            )}
          />
        </button>
      </h3>
      {open && (
        <div className='flex flex-col gap-4 px-4 pb-5 sm:px-5'>
          <p className='text-sm leading-relaxed text-[#4a5060]'>{a.want}</p>
          <Field
            label='Your points'
            example='Short points, not a speech. Replace the words in [brackets] with your own.'
            rows={5}
            maxLength={2000}
            value={a.text}
            onChange={onChange}
          />
          <Notes
            notes={checkAnswer(a, me).map((text) => ({ level: 'tip', text }))}
          />
          <CopyButton quiet text={`${a.q}\n${a.text}`} label='Copy points' />
        </div>
      )}
    </section>
  )
}

function Checklist({
  title,
  steps,
  done,
  onToggle,
  thanks,
}: {
  title: string
  steps: { id: string; text: string }[]
  done: string[]
  onToggle: (id: string) => void
  /** Where to write the thank you message, when there is a pitch or a job for it. */
  thanks?: { id?: string; track?: string; show: 'thanks' } | null
}) {
  const n = steps.filter((s) => done.includes(s.id)).length
  return (
    <section className='flex flex-col gap-3 rounded-3xl border bg-white p-4 sm:p-5'>
      <div className='flex items-baseline justify-between gap-3'>
        <h3 className='text-base font-bold'>{title}</h3>
        <span className='text-sm text-muted-foreground'>
          {n} of {steps.length}
        </span>
      </div>
      <ul className='flex flex-col'>
        {steps.map((s) => (
          <li key={s.id}>
            <label className='flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm leading-relaxed'>
              <input
                type='checkbox'
                checked={done.includes(s.id)}
                onChange={() => onToggle(s.id)}
                className='mt-0.5 size-5 shrink-0 accent-[#b98a2f]'
              />
              <span
                className={cn(
                  done.includes(s.id) && 'text-muted-foreground line-through'
                )}
              >
                {s.text}
              </span>
            </label>
            {s.id === 'd-thanks' && thanks && (
              <Link
                to='/zero-to-hired/pitch'
                search={thanks}
                className='ml-8 flex min-h-11 w-fit items-center text-sm font-bold text-gold'
              >
                Write my thank you message
              </Link>
            )}
          </li>
        ))}
      </ul>
      <CopyButton
        quiet
        text={`${title}\n${steps.map((s, i) => `${i + 1}. ${s.text}`).join('\n')}`}
        label='Copy checklist'
      />
    </section>
  )
}

function Editor({
  saved,
  start,
  pitchId,
  trackerId,
  thanks,
}: {
  saved: SavedPrep
  start: Start | null
  pitchId?: string
  trackerId?: string
  thanks: { id?: string; track?: string; show: 'thanks' } | null
}) {
  const me = useMemo(
    () =>
      meFrom({ ...saved, cv_link: null, pitch: null }, window.location.origin),
    [saved]
  )
  const [prep, setPrep] = useState<Prep | null>(() =>
    saved.prep
      ? readPrep(saved.prep.data)
      : start?.role.trim()
        ? newPrep(start, me)
        : null
  )
  const [open, setOpen] = useState<string | null>('intro')
  const id = useRef(saved.prep?.id ?? null)
  const refresh = usePrepRefresh()
  const { state, save, flush } = useDraftSaver<Prep>(
    async (p) => {
      const { data, error } = await supabase.rpc('zth_prep_save', {
        p_id: id.current,
        p_data: p,
        p_pitch: pitchId ?? null,
        p_tracker: trackerId ?? null,
      })
      if (!error) id.current = data as string
      return { error }
    },
    () => refresh()
  )

  // Kept from the first moment, on the pitch or job it is for.
  const first = useRef(!saved.prep)
  useEffect(() => {
    if (!first.current || !prep) return
    first.current = false
    save(prep)
    flush()
  }, [prep, save, flush])

  if (!prep)
    return (
      <Blank
        me={me}
        track={start?.track ?? trackOf(saved)}
        onStart={(s) => setPrep(newPrep(s, me))}
      />
    )

  const put = (next: Prep) => {
    setPrep(next)
    save(next)
  }
  const set = (patch: Partial<Prep>) => put({ ...prep, ...patch })
  const toggle = (step: string) =>
    set({
      done: prep.done.includes(step)
        ? prep.done.filter((x) => x !== step)
        : [...prep.done, step],
    })
  const ready = prep.answers.filter(
    (a) => a.text.trim() && !blanks(a.text)
  ).length
  const question = (a: Answer, i: number) => (
    <Question
      key={a.id}
      a={a}
      n={i + 1}
      me={me}
      open={open === a.id}
      onOpen={() => setOpen(open === a.id ? null : a.id)}
      onChange={(text) =>
        set({
          answers: prep.answers.map((x) =>
            x.id === a.id ? { ...x, text } : x
          ),
        })
      }
    />
  )
  return (
    <div className='flex max-w-3xl flex-col gap-8'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='min-w-0'>
          <h2 className='text-xl font-extrabold tracking-tight break-words'>
            {prep.role}
          </h2>
          <p className='text-sm text-muted-foreground'>
            {prep.company && `${prep.company} · `}
            {ready} of {prep.answers.length} ready
          </p>
        </div>
        <SaveLine state={state} retry={flush} />
      </div>

      <section className='flex flex-col gap-3'>
        <div>
          <h2 className='text-lg font-bold'>Questions they often ask</h2>
          <p className='text-sm leading-relaxed text-muted-foreground'>
            Say these points in your own voice. If you learn a script, one
            surprise question will throw you off.
          </p>
        </div>
        {prep.answers.slice(0, 5).map(question)}
      </section>

      <section className='flex flex-col gap-3'>
        <h2 className='text-lg font-bold'>
          Questions about {guideFor(prep.track)?.name ?? 'your work'}
        </h2>
        {prep.answers.slice(5).map((a, i) => question(a, i + 5))}
      </section>

      <section className='flex flex-col gap-4 rounded-3xl border bg-white p-4 sm:p-5'>
        <div>
          <h2 className='text-lg font-bold'>Questions to ask them</h2>
          <p className='text-sm leading-relaxed text-muted-foreground'>
            Ask two or three. It shows you are choosing them too.
          </p>
        </div>
        <Field
          label='Your questions'
          rows={4}
          maxLength={1000}
          value={prep.ask}
          onChange={(ask) => set({ ask })}
        />
        <CopyButton quiet text={prep.ask} label='Copy questions' />
      </section>

      <section className='flex flex-col gap-3'>
        <h2 className='text-lg font-bold'>Checklist</h2>
        <Checklist
          title='The day before'
          steps={forWho(BEFORE, prep.for)}
          done={prep.done}
          onToggle={toggle}
        />
        <Checklist
          title='The day of the interview'
          thanks={thanks}
          steps={forWho(DAY, prep.for)}
          done={prep.done}
          onToggle={toggle}
        />
        <p className='rounded-2xl bg-cream px-4 py-3 text-sm leading-relaxed text-[#6b4e1f]'>
          <b>Never pay for an interview, a form or a training to get a job.</b>{' '}
          If they ask for money, your BVN or your bank PIN, stop and report it
          to us.
        </p>
      </section>
    </div>
  )
}

/** No pitch or tracked job: just say what the interview is for. */
function Blank({
  me,
  track: usual,
  onStart,
}: {
  me: Me
  track: Track
  onStart: (s: Start) => void
}) {
  const [role, setRole] = useState(me.title)
  const [company, setCompany] = useState('')
  const [track, setTrack] = useState<Track>(usual)
  const [who, setWho] = useState<'job' | 'client'>('job')
  return (
    <section className='flex max-w-3xl flex-col gap-5 rounded-3xl border bg-white p-4 sm:p-6'>
      <div role='group' aria-label='This is for' className='flex gap-2'>
        {(['job', 'client'] as const).map((w) => (
          <button
            key={w}
            type='button'
            aria-pressed={who === w}
            onClick={() => setWho(w)}
            className={cn(
              'min-h-11 rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-gold',
              who === w ? 'border-gold bg-cream' : 'bg-white hover:bg-muted'
            )}
          >
            {w === 'job' ? 'A job interview' : 'A call with a client'}
          </button>
        ))}
      </div>
      <Field
        label='Role'
        example='Example: Junior Product Designer'
        maxLength={90}
        value={role}
        onChange={setRole}
      />
      <Field
        label={who === 'job' ? 'Company' : 'Client'}
        optional
        example='Leave it empty if you only want to practise.'
        maxLength={90}
        value={company}
        onChange={setCompany}
      />
      <div className='flex flex-col gap-1.5'>
        <label htmlFor='prep-track' className='text-sm font-semibold'>
          Track
        </label>
        <select
          id='prep-track'
          value={track}
          onChange={(e) => setTrack(e.target.value as Track)}
          className='h-12 rounded-2xl border border-input bg-white px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-gold md:text-sm'
        >
          {trackNames.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <Button
        size='lg'
        className='h-12 rounded-2xl font-bold sm:w-fit sm:px-10'
        disabled={!role.trim()}
        onClick={() =>
          onStart({
            for: who,
            role,
            company,
            track,
            project: bestProject(role, me) ?? me.projects[0] ?? null,
            did: '',
            need: '',
            notice: '',
            pay: '',
            abroad: false,
          })
        }
      >
        Show my questions
      </Button>
    </section>
  )
}

/** Waits for everything it needs, once. After that the page owns it. */
function Open({
  userId,
  preps,
  pitches,
}: {
  userId: string
  preps: PrepRow[]
  pitches: PitchRow[]
}) {
  const { id, pitch, track } = route.useSearch()
  // One prep for each pitch or job. Opening it again goes back to the same one.
  const [existing] = useState(
    () =>
      id ??
      preps.find((p) =>
        pitch ? p.pitch_id === pitch : track ? p.tracker_id === track : false
      )?.id
  )
  const open = usePrep(userId, existing, pitch)
  // The job behind it, for the pay and where the employer is.
  const jobId = track ?? pitches.find((p) => p.id === pitch)?.tracker_id
  const look = !!jobId && !existing
  const list = useZthList(userId, look, 'prep')
  const tracker = useZthTracker(userId, look)
  const row = preps.find((p) => p.id === existing)
  const job = track ?? row?.tracker_id
  const itsPitch =
    pitch ??
    row?.pitch_id ??
    (job && pitches.find((p) => p.tracker_id === job)?.id)
  const thanks = itsPitch
    ? { id: itsPitch, show: 'thanks' as const }
    : job
      ? { track: job, show: 'thanks' as const }
      : null
  const [ready, setReady] = useState<{
    saved: SavedPrep
    start: Start | null
  } | null>(null)
  const waiting =
    open.isFetching || (look && (list.isPending || tracker.isPending))
  if (!ready && open.data && !waiting) {
    const s = open.data
    const usual = trackOf(s)
    const item = tracker.data?.find((t) => t.id === jobId)
    const entry = list.data?.entries.find((e) => e.id === item?.entry_id)
    const me = meFrom(
      { ...s, cv_link: null, pitch: null },
      window.location.origin
    )
    setReady({
      saved: s,
      start: s.from_pitch
        ? {
            ...startFromPitch(readPitch(s.from_pitch), usual),
            pay: entry?.pay ?? '',
            abroad: entry?.region === 'international',
          }
        : item
          ? startFromItem(me, usual, item, entry)
          : null,
    })
  }
  if (ready && id && !ready.saved.prep)
    return (
      <EmptyState
        title='This prep is not here'
        text='It may have been removed. Go back and start a new one.'
      />
    )
  if (ready)
    return (
      <Editor {...ready} pitchId={pitch} trackerId={track} thanks={thanks} />
    )
  if (open.isError)
    return (
      <div className='flex flex-col items-center gap-3 py-12 text-center text-sm'>
        This did not load. Nothing is lost.
        <Button variant='outline' size='lg' onClick={() => open.refetch()}>
          Try again
        </Button>
      </div>
    )
  return <Preparing text='Getting your questions ready' />
}

const row =
  'flex min-h-16 min-w-0 flex-1 flex-col justify-center rounded-2xl px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-gold'

/** Saved preps, then what they could prepare for next. */
function Home({
  userId,
  preps,
  pitches,
}: {
  userId: string
  preps: PrepRow[]
  pitches: PitchRow[]
}) {
  const tracker = useZthTracker(userId, true)
  const [removing, setRemoving] = useState<PrepRow | null>(null)
  const refresh = usePrepRefresh()
  const donePitch = new Set(preps.map((p) => p.pitch_id))
  const doneJob = new Set(preps.map((p) => p.tracker_id))
  const newPitches = pitches.filter((p) => !donePitch.has(p.id))
  const inPitch = new Set(pitches.map((p) => p.tracker_id))
  const jobs = (tracker.data ?? []).filter(
    (t) => t.status !== 'saved' && !doneJob.has(t.id) && !inPitch.has(t.id)
  )
  async function remove() {
    if (!removing) return
    const { error } = await supabase.rpc('zth_prep_delete', {
      p_id: removing.id,
    })
    setRemoving(null)
    if (error) toast.error(error.message)
    else refresh()
  }
  return (
    <div className='flex max-w-3xl flex-col gap-7'>
      {preps.length > 0 && (
        <section className='flex flex-col gap-2'>
          <h2 className='text-lg font-bold'>Saved</h2>
          <ul className='flex flex-col gap-2'>
            {preps.map((p) => (
              <li
                key={p.id}
                className='flex items-center gap-1 rounded-2xl border bg-white pr-2'
              >
                <Link
                  to='/zero-to-hired/interview'
                  search={{ id: p.id }}
                  className={row}
                >
                  <b className='truncate text-sm'>{p.role}</b>
                  <span className='truncate text-sm text-muted-foreground'>
                    {[
                      p.company || (!p.tracker_id && !p.pitch_id && 'Practice'),
                      p.tracker_id
                        ? 'In your tracker'
                        : p.pitch_id && 'With your pitch',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </Link>
                <Button
                  variant='ghost'
                  size='icon'
                  className='size-11 shrink-0 text-muted-foreground'
                  aria-label={`Remove the prep for ${[p.role, p.company].filter(Boolean).join(', ')}`}
                  onClick={() => setRemoving(p)}
                >
                  <IconTrash />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {newPitches.length + jobs.length > 0 && (
        <section className='flex flex-col gap-2'>
          <h2 className='text-lg font-bold'>What is the interview for?</h2>
          <ul className='flex flex-col gap-2'>
            {newPitches.map((p) => (
              <li key={p.id} className='flex rounded-2xl border bg-white'>
                <Link
                  to='/zero-to-hired/interview'
                  search={{ pitch: p.id }}
                  className={row}
                >
                  <b className='truncate text-sm'>{p.role}</b>
                  <span className='truncate text-sm text-muted-foreground'>
                    {p.company} · From your pitch
                  </span>
                </Link>
              </li>
            ))}
            {jobs.map((t) => (
              <li key={t.id} className='flex rounded-2xl border bg-white'>
                <Link
                  to='/zero-to-hired/interview'
                  search={{ track: t.id }}
                  className={row}
                >
                  <b className='truncate text-sm'>{t.entry_name}</b>
                  <span className='text-sm text-muted-foreground'>
                    From your tracker
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Button
        asChild
        size='lg'
        variant='outline'
        className='h-12 w-full sm:w-fit'
      >
        <Link to='/zero-to-hired/interview' search={{ new: true }}>
          <IconPlus /> Something else, or just practise
        </Link>
      </Button>
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title='Remove this prep?'
        desc='Your points for it are deleted. Your pitch and tracker stay as they are.'
        cancelBtnText='Keep it'
        confirmText='Remove'
        destructive
        handleConfirm={remove}
      />
    </div>
  )
}

export function InterviewPrep() {
  const user = useCurrentUser()
  const userId = user.isAdmin ? '' : user.id
  const search = route.useSearch()
  const { data: preps, isPending } = usePreps(userId)
  const pitches = usePitches(userId)
  const one = !!(search.id || search.pitch || search.track || search.new)
  const key = [search.id, search.pitch, search.track, search.new].join()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [key])

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <div className='flex flex-col gap-3'>
          <Link
            to={one ? '/zero-to-hired/interview' : '/zero-to-hired'}
            className='flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-gold'
          >
            <IconArrowLeft size={18} />{' '}
            {one ? 'All interview prep' : 'Zero to Hired'}
          </Link>
          <PageHeading
            title='Interview prep'
            subtitle='Likely questions, with short points in your own words.'
          />
        </div>
        {user.loading || (!!userId && (isPending || pitches.isPending)) ? (
          <Preparing text='Getting your questions ready' />
        ) : !preps ? (
          <EmptyState
            title='Interview prep is not open on your account'
            text='It opens after you start Zero to Hired.'
          />
        ) : one ? (
          <Open
            key={key}
            userId={userId}
            preps={preps}
            pitches={pitches.data ?? []}
          />
        ) : (
          <Home userId={userId} preps={preps} pitches={pitches.data ?? []} />
        )}
      </Main>
    </>
  )
}
