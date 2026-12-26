import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
import { IconArrowLeft, IconPlus, IconTrash } from '@tabler/icons-react'
import { toast } from 'sonner'
import { checkPitch } from '@/lib/pitch/checks'
import {
  type Me,
  type Pitch,
  type SavedPitch,
  type Texts,
  blankPitch,
  meFrom,
  readPitch,
} from '@/lib/pitch/types'
import {
  asked,
  bestProject,
  suggestNeed,
  suggestNotice,
  writePitch,
} from '@/lib/pitch/write'
import { supabase } from '@/lib/supabase'
import { type Entry, type TrackerItem, splitName } from '@/lib/zero-to-hired'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useDraftSaver } from '@/hooks/use-draft-saver'
import {
  type PitchRow,
  usePitch,
  usePitchRefresh,
  usePitches,
} from '@/hooks/use-pitch'
import { usePreps } from '@/hooks/use-prep'
import { useZthList, useZthTracker } from '@/hooks/use-zero-to-hired'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { EmptyState, PageHeading, Pill } from '@/components/mt'
import { Preparing } from '@/components/preparing'
import { SaveLine } from '@/features/cv'
import { Notes } from '@/features/cv/fields'
import { PitchForm } from './form'
import { PitchResult } from './result'

const route = getRouteApi('/_authenticated/zero-to-hired/pitch')

/** Client pitches saved before "I noticed" existed get it from what they typed then. */
const withNotice = (p: Pitch): Pitch =>
  p.for === 'client' && !p.notice ? { ...p, notice: suggestNotice(p.asks) } : p

/** A new pitch, already filled with the job it came from. */
function startFrom(me: Me, entry?: Entry, item?: TrackerItem): Pitch {
  const p = blankPitch(me)
  const from =
    entry ?? (item && { kind: 'job' as const, name: item.entry_name })
  if (!from) return { ...p, proof: me.projects[0] ?? p.proof }
  const { title, company } = splitName(from)
  const next = {
    ...p,
    role: title,
    company: company ?? '',
    asks: entry?.requirements ?? '',
  }
  next.proof = bestProject(asked(next), me) ?? me.projects[0] ?? p.proof
  return { ...next, need: suggestNeed(next, me) }
}

function Editor({
  saved,
  entry,
  item,
  show,
  userId,
}: {
  userId: string
  saved: SavedPitch
  entry?: Entry
  item?: TrackerItem
  show?: 'followup' | 'thanks'
}) {
  const me = useMemo(() => meFrom(saved, window.location.origin), [saved])
  const [pitch, setPitch] = useState<Pitch>(() =>
    saved.pitch
      ? withNotice(readPitch(saved.pitch.data))
      : startFrom(me, entry, item)
  )
  const [editing, setEditing] = useState(!pitch.texts)
  const [checked, setChecked] = useState(!!saved.pitch)
  const [ownNeed, setOwnNeed] = useState(!!saved.pitch)
  const [ownNotice, setOwnNotice] = useState(!!pitch.notice)
  const [ownProof, setOwnProof] = useState(!!saved.pitch)
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const [status, setStatus] = useState(
    saved.pitch?.tracker_id ? (saved.pitch.status ?? 'saved') : null
  )
  /** They changed a word in a finished message, so writing again would lose it. */
  const [touched, setTouched] = useState(false)
  const id = useRef(saved.pitch?.id ?? null)
  const [savedId, setSavedId] = useState(saved.pitch?.id ?? null)
  const refresh = usePitchRefresh()
  const preps = usePreps(userId).data
  const notes = useMemo(() => checkPitch(pitch, me), [pitch, me])
  const blocked = notes.some((n) => n.level === 'fix')

  const { state, save, flush } = useDraftSaver<Pitch>(
    async (p) => {
      const { data, error } = await supabase.rpc('zth_pitch_save', {
        p_id: id.current,
        p_data: p,
      })
      if (!error) {
        id.current = data as string
        setSavedId(id.current)
      }
      return { error }
    },
    () => {}
  )

  function put(next: Pitch) {
    setPitch(next)
    // Saved from the first time it is written, not while they are still typing the job.
    if (next.texts) save(next)
  }
  const set = (patch: Partial<Pitch>) => put({ ...pitch, ...patch })

  async function write() {
    setAsking(false)
    if (blocked) {
      setChecked(true)
      toast.error('Fix the red notes first.')
      return
    }
    setBusy(true)
    const next = { ...pitch, texts: writePitch(pitch, me) }
    setPitch(next)
    setTouched(false)
    save(next)
    const ok = await flush()
    setBusy(false)
    if (!ok) toast.error('It is written, but not saved yet. We will try again.')
    setChecked(true)
    setEditing(false)
    window.scrollTo({ top: 0 })
    refresh()
  }

  async function track(sent: boolean) {
    setBusy(true)
    try {
      if (!(await flush()) || !id.current)
        throw new Error('This pitch is not saved yet. Please try again.')
      const { error } = await supabase.rpc('zth_pitch_track', {
        p_id: id.current,
        p_entry: entry?.id ?? null,
        p_tracker: item?.id ?? null,
        p_sent: sent,
      })
      if (error) throw new Error(error.message)
      setStatus((s) =>
        sent && (!s || s === 'saved') ? 'applied' : (s ?? 'saved')
      )
      toast.success(
        sent
          ? 'Marked as sent. Your tracker will remind you to follow up in 3 days.'
          : 'Added to your tracker.'
      )
      refresh()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (editing)
    return (
      <>
        {me.projects.length === 0 && (
          <p className='max-w-3xl rounded-2xl bg-cream px-4 py-3 text-sm leading-relaxed text-[#6b4e1f]'>
            <b>Build your CV or portfolio first</b> and this page fills most of
            itself. You can still type a project below.
          </p>
        )}
        <PitchForm
          pitch={pitch}
          me={me}
          set={set}
          ownNeed={ownNeed}
          setOwnNeed={setOwnNeed}
          ownNotice={ownNotice}
          setOwnNotice={setOwnNotice}
          ownProof={ownProof}
          setOwnProof={setOwnProof}
          notes={checked ? notes : []}
        />
        <div className='flex max-w-3xl gap-3'>
          {pitch.texts && (
            <Button
              variant='outline'
              size='lg'
              className='h-12'
              onClick={() => setEditing(false)}
            >
              Back
            </Button>
          )}
          <Button
            size='lg'
            className='h-12 flex-1 rounded-2xl font-bold sm:flex-none sm:px-10'
            disabled={busy}
            onClick={() => (touched ? setAsking(true) : write())}
          >
            {pitch.texts ? 'Write it again' : 'Write my pitch'}
          </Button>
        </div>
        <ConfirmDialog
          open={asking}
          onOpenChange={setAsking}
          title='Write it again?'
          desc='This replaces the words you changed in your messages.'
          cancelBtnText='Keep my changes'
          confirmText='Write again'
          handleConfirm={write}
        />
      </>
    )

  const texts = pitch.texts
  if (!texts) return null
  const tips = notes.filter((n) => n.at !== 'text')
  const label = {
    saved: 'In your tracker',
    applied: 'Sent',
    followed_up: 'Followed up',
    replied: 'Got a reply',
  }
  return (
    <>
      <div className='flex max-w-3xl flex-wrap items-center justify-between gap-3'>
        <div className='min-w-0'>
          <h2 className='text-xl font-extrabold tracking-tight break-words'>
            {pitch.role}
          </h2>
          <p className='text-sm text-muted-foreground'>{pitch.company}</p>
        </div>
        <div className='flex items-center gap-3'>
          {status && (
            <Pill tone={status === 'saved' ? 'grey' : 'green'}>
              {Object.entries(label).find(([k]) => k === status)?.[1]}
            </Pill>
          )}
          <SaveLine state={state} retry={flush} />
        </div>
      </div>
      {tips.length > 0 && (
        <div className='max-w-3xl'>
          <Notes notes={tips} />
        </div>
      )}
      <PitchResult
        pitch={pitch}
        texts={texts}
        me={me}
        prepFor={preps ? savedId : null}
        start={
          show ? 'followup' : pitch.for === 'client' ? 'dm' : 'application'
        }
        met={show === 'thanks'}
        onChange={(t: Texts) => {
          setTouched(true)
          set({ texts: t })
        }}
      />
      <section className='flex max-w-3xl flex-col gap-3 rounded-3xl bg-cream p-5'>
        <p className='text-sm leading-relaxed'>
          <b>Nothing is sent from here.</b> Copy your message and send it
          yourself.{' '}
          {status && status !== 'saved'
            ? 'It is in your tracker with the follow up date.'
            : 'After that, tap I sent it and your tracker will remind you to follow up once, in 3 days.'}
        </p>
        <div className='flex flex-col gap-2 sm:flex-row'>
          {(!status || status === 'saved') && (
            <Button
              size='lg'
              className='h-12 rounded-2xl font-bold'
              disabled={busy}
              onClick={() => track(true)}
            >
              I sent it
            </Button>
          )}
          {!status && (
            <Button
              variant='outline'
              size='lg'
              className='h-12 bg-white'
              disabled={busy}
              onClick={() => track(false)}
            >
              Save to my tracker
            </Button>
          )}
          <Button
            variant='outline'
            size='lg'
            className='h-12 bg-white'
            onClick={() => {
              setEditing(true)
              window.scrollTo({ top: 0 })
            }}
          >
            Change the details
          </Button>
        </div>
      </section>
    </>
  )
}

function Saved({ rows }: { rows: PitchRow[] }) {
  const [removing, setRemoving] = useState<PitchRow | null>(null)
  const refresh = usePitchRefresh()
  async function remove() {
    if (!removing) return
    const { error } = await supabase.rpc('zth_pitch_delete', {
      p_id: removing.id,
    })
    setRemoving(null)
    if (error) toast.error(error.message)
    else refresh()
  }
  return (
    <div className='flex max-w-3xl flex-col gap-4'>
      <Button
        asChild
        size='lg'
        className='h-12 w-full rounded-2xl font-bold sm:w-fit sm:px-8'
      >
        <Link to='/zero-to-hired/pitch' search={{ new: true }}>
          <IconPlus /> Write a new pitch
        </Link>
      </Button>
      <ul className='flex flex-col gap-2'>
        {rows.map((r) => (
          <li
            key={r.id}
            className='flex items-center gap-1 rounded-2xl border bg-white pr-2'
          >
            <Link
              to='/zero-to-hired/pitch'
              search={{ id: r.id }}
              className='flex min-h-16 min-w-0 flex-1 flex-col justify-center rounded-2xl px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-gold'
            >
              <b className='truncate text-sm'>{r.role}</b>
              <span className='truncate text-sm text-muted-foreground'>
                {r.company}
                {r.tracker_id ? ' · In your tracker' : ''}
              </span>
            </Link>
            <Button
              variant='ghost'
              size='icon'
              className='size-11 shrink-0 text-muted-foreground'
              aria-label={`Remove the pitch for ${r.role}, ${r.company}`}
              onClick={() => setRemoving(r)}
            >
              <IconTrash />
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title='Remove this pitch?'
        desc='The messages are deleted. Your tracker stays as it is.'
        cancelBtnText='Keep it'
        confirmText='Remove'
        destructive
        handleConfirm={remove}
      />
    </div>
  )
}

/** Waits for everything it needs, once. After that the form owns it. */
function Open({ userId }: { userId: string }) {
  const { id, job, track, show } = route.useSearch()
  const open = usePitch(userId, id)
  const list = useZthList(userId, !!job || !!track, 'pitch')
  const tracker = useZthTracker(userId, !!track)
  const [ready, setReady] = useState<{
    saved: SavedPitch
    entry?: Entry
    item?: TrackerItem
  } | null>(null)
  const waiting =
    open.isFetching ||
    ((job || track) && list.isPending) ||
    (track && tracker.isPending)
  if (!ready && open.data && !waiting) {
    const item = tracker.data?.find((t) => t.id === track)
    const entry = list.data?.entries.find(
      (e) => e.id === (job ?? item?.entry_id)
    )
    setReady({ saved: open.data, entry, item })
  }
  if (ready && id && !ready.saved.pitch)
    return (
      <EmptyState
        title='This pitch is not here'
        text='It may have been removed. Go back and write a new one.'
      />
    )
  if (ready) return <Editor {...ready} show={show} userId={userId} />
  if (open.isError)
    return (
      <div className='flex flex-col items-center gap-3 py-12 text-center text-sm'>
        This did not load. Nothing is lost.
        <Button variant='outline' size='lg' onClick={() => open.refetch()}>
          Try again
        </Button>
      </div>
    )
  return <Preparing text='Getting your work ready' />
}

export function PitchBuilder() {
  const user = useCurrentUser()
  const userId = user.isAdmin ? '' : user.id
  const search = route.useSearch()
  const { data: rows, isPending } = usePitches(userId)
  const one = !!(search.id || search.job || search.track || search.new)
  // With nothing saved yet, the page opens on the form and stays there after the first pitch is saved.
  const [first, setFirst] = useState(false)
  if (one ? first : !first && rows?.length === 0) setFirst(!one)
  const writing = one || first
  const listing = !writing && !!rows?.length
  const key = [search.id, search.job, search.track, search.new].join()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [key])

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <div className='flex flex-col gap-3'>
          <Link
            to={
              writing && rows?.length
                ? '/zero-to-hired/pitch'
                : '/zero-to-hired'
            }
            onClick={() => setFirst(false)}
            className='flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-gold'
          >
            <IconArrowLeft size={18} />{' '}
            {writing && rows?.length ? 'My pitches' : 'Zero to Hired'}
          </Link>
          <PageHeading
            title='My pitches'
            subtitle='Short messages made from your own work. You copy and send them yourself.'
          />
        </div>
        {user.loading || (!!userId && isPending) ? (
          <Preparing text='Getting your work ready' />
        ) : !rows ? (
          <EmptyState
            title='The pitch builder is not open on your account'
            text='It opens after you start Zero to Hired.'
          />
        ) : listing ? (
          <Saved rows={rows} />
        ) : (
          <Open key={key} userId={userId} />
        )}
      </Main>
    </>
  )
}
