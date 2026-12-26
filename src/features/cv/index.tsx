import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { IconArrowLeft } from '@tabler/icons-react'
import { toast } from 'sonner'
import { type StepId, checkCv } from '@/lib/cv/checks'
import { addFromPortfolio } from '@/lib/cv/from-portfolio'
import { warmUpPreview } from '@/lib/cv/pdf'
import { type Cv, LIMITS, isEmptyRow, readCv } from '@/lib/cv/types'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { useCurrentUser } from '@/hooks/use-current-user'
import { type SavedCv, useCv, useCvSaver } from '@/hooks/use-cv'
import { type SaveState } from '@/hooks/use-draft-saver'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { EmptyState, PageHeading } from '@/components/mt'
import { Preparing } from '@/components/preparing'
import { Notes } from './fields'
import { Preview } from './preview'
import { STEPS, StepForm } from './steps'

const PREVIEW = STEPS.length

export function SaveLine({
  state,
  retry,
}: {
  state: SaveState
  retry: () => void
}) {
  return (
    <span role='status' className='text-xs text-muted-foreground'>
      {state === 'saving' ? (
        'Saving…'
      ) : state === 'saved' ? (
        'Draft saved'
      ) : (
        <button
          type='button'
          onClick={retry}
          className='font-semibold text-[#9b1c1c] underline underline-offset-4'
        >
          Not saved. Tap to try again
        </button>
      )}
    </span>
  )
}

/** The first step that still needs something, so a returning person carries on where they stopped. */
function startAt(saved: SavedCv, cv: Cv) {
  if (!saved.data) return 0
  const fix = checkCv(cv).find((n) => n.level === 'fix')
  return fix ? STEPS.findIndex((s) => s.id === fix.step) : PREVIEW
}

function Builder({ saved, userId }: { saved: SavedCv; userId: string }) {
  const [cv, setCv] = useState(() => readCv(saved.data, saved))
  const [at, setAt] = useState(() => startAt(saved, cv))
  /** Advice shows only after someone has finished a step, not while they start it. */
  const [seen, setSeen] = useState<Set<StepId>>(
    () => new Set(saved.data ? STEPS.map((s) => s.id) : [])
  )
  const [clearing, setClearing] = useState(false)
  /** They said no to bringing things in from the portfolio, for this visit. */
  const [skipped, setSkipped] = useState(false)
  const { state, save, flush, forget } = useCvSaver(userId)
  const top = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  const notes = useMemo(() => checkCv(cv), [cv])
  const step = STEPS.slice(at, at + 1)[0]
  const here = step
    ? notes.filter((n) => n.step === step.id && seen.has(step.id))
    : []

  useEffect(() => {
    if (!moved.current) return
    window.scrollTo({ top: 0 })
    top.current?.focus({ preventScroll: true })
  }, [at])

  // Get the preview ready while they finish the last steps.
  useEffect(() => {
    if (at >= PREVIEW - 3) warmUpPreview()
  }, [at])

  function change(patch: Partial<Cv>) {
    const next = { ...cv, ...patch }
    setCv(next)
    save(next)
  }

  function go(to: number) {
    moved.current = true
    flush()
    setAt(Math.max(0, Math.min(PREVIEW, to)))
  }

  function next() {
    if (!step) return
    const problems = notes.filter((n) => n.step === step.id)
    // The first time there is advice, show it and wait. The second tap always moves on.
    if (!seen.has(step.id)) {
      setSeen(new Set([...seen, step.id]))
      if (problems.length) {
        moved.current = true
        return
      }
    }
    go(at + 1)
  }

  const page = saved.slug ? `${window.location.origin}/p/${saved.slug}` : ''
  const extra = useMemo(
    () => addFromPortfolio(cv, saved.portfolio, page),
    [cv, saved.portfolio, page]
  )
  const waiting = [
    extra.projects &&
      `${extra.projects} ${extra.projects === 1 ? 'project' : 'projects'}`,
    extra.links.includes('LinkedIn') && 'your LinkedIn link',
    extra.links.includes('Portfolio') && 'your portfolio link',
  ].filter(Boolean) as string[]
  const asked =
    !skipped &&
    waiting.length > 0 &&
    (!step || step.id === 'projects' || step.id === 'links')

  const skip =
    (step?.id === 'experience' && cv.jobs.every(isEmptyRow)) ||
    (step?.id === 'links' && cv.links.every(isEmptyRow))

  async function clear() {
    forget()
    const { error } = await supabase.rpc('zth_cv_delete')
    setClearing(false)
    if (error) {
      toast.error(error.message)
      return
    }
    setCv(readCv(null, saved))
    setSeen(new Set())
    go(0)
    toast.success('Your draft is deleted.')
  }

  return (
    <>
      <div ref={top} tabIndex={-1} className='flex flex-col gap-3 outline-none'>
        <div className='flex items-center justify-between gap-3 text-sm'>
          <span className='font-semibold'>
            {step ? `Step ${at + 1} of ${PREVIEW}` : 'Your CV'}
          </span>
          <SaveLine state={state} retry={flush} />
        </div>
        <ol className='flex gap-1.5'>
          {STEPS.map((s, i) => (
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

      {asked && (
        <section className='flex max-w-3xl flex-col gap-3 rounded-3xl bg-cream p-5'>
          <p className='text-sm leading-relaxed'>
            <b>Your portfolio has more than this CV.</b> Add{' '}
            {waiting.length > 1
              ? `${waiting.slice(0, -1).join(', ')} and ${waiting.slice(-1).join('')}`
              : waiting.join('')}
            ? Nothing you wrote here will be removed.
            {extra.left > 0 &&
              ` A CV holds ${LIMITS.projects} projects, so ${extra.left} will stay only on your portfolio.`}
          </p>
          <div className='flex flex-wrap gap-2'>
            <Button
              size='lg'
              className='rounded-2xl font-bold'
              onClick={() => {
                change(extra.cv)
                toast.success('Added from your portfolio.')
              }}
            >
              Add to my CV
            </Button>
            <Button
              size='lg'
              variant='outline'
              onClick={() => setSkipped(true)}
            >
              Not now
            </Button>
          </div>
        </section>
      )}

      {step ? (
        <section className='flex max-w-3xl flex-col gap-6'>
          <div className='flex flex-col gap-1'>
            <h2 className='text-2xl font-extrabold tracking-tight'>
              {step.title}
            </h2>
            <p className='text-sm leading-relaxed text-muted-foreground'>
              {step.intro}
            </p>
          </div>
          <StepForm
            key={step.id}
            id={step.id}
            cv={cv}
            set={change}
            notes={here}
          />
          <Notes notes={here.filter((n) => !n.row)} />
          <div className='flex gap-3 border-t pt-5'>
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
              {at === PREVIEW - 1
                ? 'See my CV'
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
          <Preview
            cv={cv}
            notes={notes}
            beforeDownload={flush}
            onEdit={(id) => go(STEPS.findIndex((s) => s.id === id))}
          />
          <section className='flex flex-col gap-3 border-t pt-5'>
            <h2 className='text-base font-bold'>Change a part</h2>
            <div className='flex flex-wrap gap-2'>
              {STEPS.map((s, i) => (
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
            <button
              type='button'
              onClick={() => setClearing(true)}
              className='min-h-11 w-fit text-sm font-semibold text-muted-foreground underline underline-offset-4'
            >
              Delete my draft and start again
            </button>
          </section>
        </>
      )}

      <ConfirmDialog
        open={clearing}
        onOpenChange={setClearing}
        destructive
        title='Delete your CV draft?'
        desc='Everything you typed here will be gone. CVs you already downloaded stay on your phone or computer.'
        cancelBtnText='Keep it'
        confirmText='Delete'
        handleConfirm={clear}
      />
    </>
  )
}

export function CvBuilder() {
  const user = useCurrentUser()
  const userId = user.isAdmin ? '' : user.id
  const { data: saved, isFetching, isError, refetch } = useCv(userId)
  const [ready, setReady] = useState(false)
  // Wait for the newest saved draft once. After that the form owns it.
  if (!ready && saved && !isFetching) setReady(true)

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
            title='My CV'
            subtitle='One small step at a time. It saves as you type.'
          />
        </div>
        {ready && saved ? (
          <Builder saved={saved} userId={userId} />
        ) : isError ? (
          <div className='flex flex-col items-center gap-3 py-12 text-center text-sm'>
            Your CV did not load. Nothing is lost.
            <Button variant='outline' size='lg' onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : user.loading || (!!userId && isFetching) ? (
          <Preparing text='Preparing your CV' />
        ) : (
          <EmptyState
            title='The CV builder is not open on your account'
            text='It opens after you start Zero to Hired.'
          />
        )}
      </Main>
    </>
  )
}
