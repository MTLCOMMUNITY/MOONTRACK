import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { IconCheck } from '@tabler/icons-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { type Entry, type ZthStatus } from '@/lib/zero-to-hired'
import { useCurrentUser } from '@/hooks/use-current-user'
import {
  useZthAction,
  useZthPreviews,
  useZthStatus,
} from '@/hooks/use-zero-to-hired'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { EmptyState, PageHeading, Panel } from '@/components/mt'
import { EntryCard } from './entry-card'
import { EntryDetails } from './entry-details'
import { Opened } from './opened'

function Seats({ status }: { status: ZthStatus }) {
  const done = Math.min(status.paid, status.needed)
  return (
    <>
      <span className='text-sm font-medium text-[#6b4e1f]'>
        People who paid through your link since 26 Dec
      </span>
      <span className='text-4xl font-extrabold tracking-tight md:text-5xl'>
        {done} of {status.needed}
      </span>
      <div className='my-2 flex max-w-sm gap-2' aria-hidden>
        {Array.from({ length: status.needed }).map((_, i) => (
          <span
            key={i}
            className={cn(
              'flex h-3 flex-1 items-center justify-center rounded-full',
              i < done ? 'bg-gold' : 'bg-white'
            )}
          />
        ))}
      </div>
    </>
  )
}

const steps = [
  {
    title: 'Bring 3 paid people',
    text: 'Share your link. Everyone who pays from 26 December 2026 counts, and you still earn your commission on each one.',
  },
  {
    title: 'Start your 60 days',
    text: 'At 3 paid people it unlocks. No form and no approval. Tap the button to start when you are ready.',
  },
  {
    title: 'Pick, apply, track',
    text: 'See jobs and work platforms that accept Nigerians, and keep track of where you applied.',
  },
]

function HowItWorks({ done }: { done: number }) {
  return (
    <Panel title='How it works'>
      <ol className='grid gap-3 md:grid-cols-3'>
        {steps.map((s, i) => (
          <li
            key={s.title}
            className='flex flex-col gap-2 rounded-2xl bg-warm p-5'
          >
            <span className='flex size-9 items-center justify-center rounded-full bg-cream text-sm font-extrabold text-[#6b4e1f]'>
              {i < done ? <IconCheck size={18} stroke={2.6} /> : i + 1}
            </span>
            <b className='text-base'>{s.title}</b>
            <span className='text-sm text-[#4a5060]'>{s.text}</span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

function Previews({ userId }: { userId: string }) {
  const { data } = useZthPreviews(userId)
  const [viewing, setViewing] = useState<Entry | null>(null)
  if (!data?.length) return null
  return (
    <section className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-baseline justify-between gap-2'>
        <h2 className='text-lg font-bold'>A look inside</h2>
        <span className='text-sm text-muted-foreground'>
          You can apply to these now
        </span>
      </div>
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
        {data.map((e) => (
          <EntryCard key={e.id} entry={e} onDetails={() => setViewing(e)} />
        ))}
      </div>
      <EntryDetails entry={viewing} onClose={() => setViewing(null)} />
    </section>
  )
}

export function ZeroToHired() {
  const user = useCurrentUser()
  const userId = user.isAdmin ? '' : user.id
  const { data: status, isPending } = useZthStatus(userId)
  const act = useZthAction()
  const [opening, setOpening] = useState(false)
  const loading = user.loading || (!!userId && isPending)

  // This page already shows the days left, so opening it counts as seeing the reminder.
  const notice = status?.notice
  useEffect(() => {
    if (notice && notice !== 'ready')
      supabase.rpc('zth_dismiss', { p_notice: notice }).then(() => {})
  }, [notice])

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

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Zero to Hired'
          subtitle='Jobs and work platforms that accept Nigerians, checked before we list them.'
        />

        {loading ? (
          <Skeleton className='h-56 w-full rounded-3xl' />
        ) : !status ? (
          <EmptyState
            title='This page is not available on your account'
            text='Your links, earnings and payouts work as usual.'
          />
        ) : status.state === 'active' || status.state === 'ended' ? (
          <Opened status={status} userId={userId} />
        ) : (
          <>
            <section className='flex flex-col gap-2 rounded-3xl bg-cream p-5 md:p-7'>
              <Seats status={status} />
              {status.state === 'ready' ? (
                <>
                  <p className='text-lg font-bold'>
                    {status.test
<<<<<<< HEAD
                      ? 'Test access: opened early for you.'
=======
                      ? 'The MTL team opened this for you.'
>>>>>>> cv-builder
                      : 'Unlocked. Tap to start.'}
                  </p>
                  <p className='max-w-xl text-sm text-[#4a5060]'>
                    Your 60 days start as soon as you tap, and cannot be paused.
                    When they end, you keep your tracker and the list as it was
                    on your last day.
                  </p>
                  <Button
                    size='lg'
                    className='mt-3 w-full rounded-2xl font-bold sm:w-fit'
                    disabled={opening}
                    onClick={open}
                  >
                    {opening ? 'Starting…' : 'Start my 60 days'}
                  </Button>
                </>
              ) : (
                <>
                  <p className='max-w-xl text-sm text-[#4a5060]'>
                    At 3 paid people it unlocks. Then you tap to start your 60
                    days with the full list.
                  </p>
                  <Button
                    asChild
                    size='lg'
                    className='mt-3 w-full rounded-2xl font-bold sm:w-fit'
                  >
                    <Link to='/referrals'>Get my link</Link>
                  </Button>
                </>
              )}
            </section>
            <HowItWorks
              done={status.state === 'ready' && !status.test ? 1 : 0}
            />
            {status.state === 'locked' && <Previews userId={userId} />}
          </>
        )}
      </Main>
    </>
  )
}
