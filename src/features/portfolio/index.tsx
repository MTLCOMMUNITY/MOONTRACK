import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { IconArrowLeft } from '@tabler/icons-react'
import { toast } from 'sonner'
import { isEmptyRow } from '@/lib/cv/types'
import { type PfStep, checkPf } from '@/lib/portfolio/checks'
import { tidyPictures } from '@/lib/portfolio/pictures'
import {
  type Pf,
  addFromCv,
  hasCv,
  pfFromCv,
  readPf,
  showsLinkedIn,
  toPage,
} from '@/lib/portfolio/types'
import { cn } from '@/lib/utils'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useDraftSaver } from '@/hooks/use-draft-saver'
import { type SavedPf, usePortfolio } from '@/hooks/use-portfolio'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { EmptyState, PageHeading } from '@/components/mt'
import { Preparing } from '@/components/preparing'
import { SaveLine } from '@/features/cv'
import { Notes } from '@/features/cv/fields'
import { type Live, Publish, usedPictures } from './publish'
import { PF_STEPS, PfStepForm } from './steps'

const LAST = PF_STEPS.length

function startAt(saved: SavedPf, pf: Pf) {
  if (!saved.draft) return 0
  const fix = checkPf(pf).find((n) => n.level === 'fix')
  return fix ? PF_STEPS.findIndex((s) => s.id === fix.step) : LAST
}

function Builder({ saved }: { saved: SavedPf }) {
  const fromCv = hasCv(saved.cv)
  const [pf, setPf] = useState(() =>
    saved.draft ? readPf(saved.draft) : pfFromCv(saved.cv, saved)
  )
  const [at, setAt] = useState(() => startAt(saved, pf))
  /** Advice shows after someone has finished a step, not while they start it. */
  const [seen, setSeen] = useState<Set<PfStep>>(
    () => new Set(saved.draft ? PF_STEPS.map((s) => s.id) : [])
  )
  const [live, setLive] = useState<Live>({
    slug: saved.slug,
    published: saved.published,
    at: saved.published_at ?? new Date().toISOString(),
  })
  const { state, save, flush } = useDraftSaver<Pf>('zth_pf_save', () => {})
  const [noLinkedIn, setNoLinkedIn] = useState(false)
  const asked = useRef(false)
  const top = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  const notes = useMemo(() => checkPf(pf), [pf])
  const step = PF_STEPS.slice(at, at + 1)[0]
  const here = step
    ? notes.filter((n) => n.step === step.id && seen.has(step.id))
    : []

  // Keep what came from the CV, even if they leave before typing anything.
  const first = useRef(!saved.draft)
  useEffect(() => {
    if (first.current) save(pf)
    first.current = false
  }, [pf, save])

  useEffect(() => {
    if (!moved.current) return
    window.scrollTo({ top: 0 })
    top.current?.focus({ preventScroll: true })
  }, [at])

  // A picture can finish uploading after more typing, so always build on the newest copy.
  const newest = useRef(pf)
  function put(next: Pf) {
    newest.current = next
    setPf(next)
    save(next)
  }
  const change = (patch: Partial<Pf>) => put({ ...newest.current, ...patch })

  function go(to: number) {
    moved.current = true
    flush()
    setAt(Math.max(0, Math.min(LAST, to)))
  }

  function next() {
    if (!step) return
    const problems = notes.filter((n) => n.step === step.id)
    // The first time there is advice, show it and wait. The second tap always moves on.
    if (!seen.has(step.id)) {
      setSeen(new Set([...seen, step.id]))
      if (problems.length) return
    }
    // Asked once, right before the preview, so nobody shares a page without it by accident.
    if (step.id === 'contact' && !asked.current && !showsLinkedIn(pf)) {
      setNoLinkedIn(true)
      return
    }
    go(at + 1)
  }

  function refill() {
    const { pf: next, added } = addFromCv(pf, saved.cv)
    if (!added) {
      toast('Everything from your CV is already here.')
      return
    }
    put(next)
    toast.success('Added what was new in your CV. Nothing else changed.')
  }

  const skip = step?.id === 'proof' && pf.proof.every(isEmptyRow)
  const tidy = () =>
    tidyPictures(saved.folder, usedPictures(toPage(pf), pf, live.published))

  return (
    <>
      <div ref={top} tabIndex={-1} className='flex flex-col gap-3 outline-none'>
        <div className='flex items-center justify-between gap-3 text-sm'>
          <span className='font-semibold'>
            {step ? `Step ${at + 1} of ${LAST}` : 'Preview and share'}
          </span>
          <SaveLine state={state} retry={flush} />
        </div>
        <ol className='flex gap-1.5'>
          {PF_STEPS.map((s, i) => (
            <li key={s.id} className='flex-1'>
              <button
                type='button'
                aria-label={`Step ${i + 1}: ${s.title}`}
                aria-current={i === at ? 'step' : undefined}
                onClick={() => go(i)}
                className='flex h-8 w-full items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-gold'
              >
                <span
                  className={cn(
                    'h-2 w-full rounded-full',
                    i < at ? 'bg-primary' : i === at ? 'bg-gold' : 'bg-muted'
                  )}
                />
              </button>
            </li>
          ))}
        </ol>
      </div>

      <ConfirmDialog
        open={noLinkedIn}
        // Closing it any other way means they chose to go on.
        onOpenChange={(open) => {
          if (open) return
          asked.current = true
          setNoLinkedIn(false)
          go(at + 1)
        }}
        title='Your LinkedIn is missing'
        desc='Employers usually look for LinkedIn first. If you have one, add it now and it becomes the first button on your page.'
        cancelBtnText='Continue without it'
        confirmText='Add my LinkedIn'
        handleConfirm={() => {
          setNoLinkedIn(false)
          window.scrollTo({ top: 0 })
        }}
      />
      {step ? (
        <section className='flex max-w-3xl flex-col gap-6'>
          {at === 0 && !saved.draft && (
            <p className='rounded-2xl bg-cream px-4 py-3 text-sm leading-relaxed text-[#6b4e1f]'>
              {fromCv ? (
                <>
                  <b>We filled this from your CV.</b> Check each step, add
                  pictures to your projects, then publish. Changing this page
                  never changes your CV.
                </>
              ) : (
                <>
                  <b>Short on time?</b>{' '}
                  <Link
                    to='/zero-to-hired/cv'
                    className='font-semibold underline underline-offset-4'
                  >
                    Build your CV first
                  </Link>{' '}
                  and it will fill most of this page for you. Or start here.
                </>
              )}
            </p>
          )}
          <div className='flex flex-col gap-1'>
            <h2 className='text-2xl font-extrabold tracking-tight'>
              {step.title}
            </h2>
            <p className='text-sm leading-relaxed text-muted-foreground'>
              {step.intro}
            </p>
          </div>
          <PfStepForm
            key={step.id}
            id={step.id}
            pf={pf}
            set={change}
            notes={here}
            folder={saved.folder}
            tidy={tidy}
          />
          <Notes notes={here.filter((n) => !n.row)} />
          <div className='flex gap-3 pt-2'>
            {at > 0 && (
              <Button
                variant='outline'
                size='lg'
                className='h-12'
                onClick={() => go(at - 1)}
              >
                Back
              </Button>
            )}
            <Button
              size='lg'
              className='h-12 flex-1 rounded-2xl font-bold sm:flex-none sm:px-10'
              onClick={next}
            >
              {at === LAST - 1
                ? 'See my page'
                : skip
                  ? 'Skip for now'
                  : here.length > 0
                    ? 'Continue'
                    : 'Next'}
            </Button>
          </div>
        </section>
      ) : (
        <>
          <Publish
            pf={pf}
            notes={notes}
            saved={saved}
            live={live}
            setLive={setLive}
            beforePublish={flush}
            onEdit={(id) => go(PF_STEPS.findIndex((s) => s.id === id))}
          />
          <section className='flex flex-col gap-3 pt-2'>
            <h2 className='text-base font-bold'>Change a part</h2>
            <div className='flex flex-wrap gap-2'>
              {PF_STEPS.map((s, i) => (
                <Button
                  key={s.id}
                  variant='outline'
                  size='lg'
                  onClick={() => go(i)}
                >
                  {s.title}
                </Button>
              ))}
            </div>
            {fromCv && (
              <button
                type='button'
                onClick={refill}
                className='min-h-11 w-fit text-left text-sm font-semibold text-gold underline-offset-4 hover:underline'
              >
                Add anything new from my CV
              </button>
            )}
          </section>
        </>
      )}
    </>
  )
}

export function PortfolioBuilder() {
  const user = useCurrentUser()
  const userId = user.isAdmin ? '' : user.id
  const { data: saved, isFetching, isError, refetch } = usePortfolio(userId)
  // Wait for the newest saved draft once. After that the form owns it.
  const [ready, setReady] = useState<SavedPf | null>(null)
  if (!ready && saved && !isFetching) setReady(saved)

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <div className='flex flex-col gap-3'>
          <Link
            to='/zero-to-hired'
            className='flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-gold'
          >
            <IconArrowLeft size={18} /> Zero to Hired
          </Link>
          <PageHeading
            title='My portfolio'
            subtitle='One page that shows your work, with a link you can send to anyone.'
          />
        </div>
        {ready ? (
          <Builder saved={ready} />
        ) : isError ? (
          <div className='flex flex-col items-center gap-3 py-12 text-center text-sm'>
            Your portfolio did not load. Nothing is lost.
            <Button variant='outline' size='lg' onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : user.loading || (!!userId && isFetching) ? (
          <Preparing text='Preparing your portfolio' />
        ) : (
          <EmptyState
            title='The portfolio builder is not open on your account'
            text='It opens after you start Zero to Hired.'
          />
        )}
      </Main>
    </>
  )
}
