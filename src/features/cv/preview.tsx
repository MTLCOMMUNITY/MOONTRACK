import { useEffect, useState } from 'react'
import {
  IconDownload,
  IconLoader2,
  IconZoomIn,
  IconZoomOut,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { type Note, type StepId } from '@/lib/cv/checks'
import { type Op, PAGE } from '@/lib/cv/layout'
import { makePdf, previewCv } from '@/lib/cv/pdf'
import { type Cv } from '@/lib/cv/types'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/mt'
import { STEPS } from './steps'

function Page({ ops, label }: { ops: Op[]; label: string }) {
  return (
    <svg
      viewBox={`0 0 ${PAGE.width} ${PAGE.height}`}
      role='group'
      aria-label={label}
      className='w-full rounded-lg border bg-white shadow-sm'
    >
      {ops.map((o, i) =>
        o.t === 'rect' ? (
          <rect
            key={i}
            x={o.x}
            y={o.y}
            width={o.width}
            height={o.height}
            fill={o.color}
          />
        ) : (
          <text
            key={i}
            x={o.x}
            y={o.y}
            fontSize={o.size}
            fill={o.color}
            style={{ fontFamily: `'CV ${o.w}'`, whiteSpace: 'pre' }}
          >
            {o.s}
          </text>
        )
      )}
    </svg>
  )
}

function Review({
  notes,
  onEdit,
}: {
  notes: Note[]
  onEdit: (step: StepId) => void
}) {
  const fixes = notes.filter((n) => n.level === 'fix')
  const tips = notes.filter((n) => n.level === 'tip')
  const group = (title: string, list: Note[]) =>
    list.length > 0 && (
      <div className='flex flex-col gap-1'>
        <h3 className='text-sm font-bold'>{title}</h3>
        <ul className='flex flex-col divide-y'>
          {list.map((n, i) => (
            <li
              key={`${n.step}${n.row}${i}`}
              className='flex items-center justify-between gap-3 py-2 text-sm'
            >
              <span className='min-w-0'>
                <span className='block text-xs text-muted-foreground'>
                  {STEPS.find((s) => s.id === n.step)?.title}
                </span>
                {n.text}
              </span>
              <Button
                variant='ghost'
                size='lg'
                className='shrink-0 text-gold'
                aria-label={`Edit ${n.step}: ${n.text}`}
                onClick={() => onEdit(n.step)}
              >
                Edit
              </Button>
            </li>
          ))}
        </ul>
      </div>
    )
  if (!notes.length)
    return (
      <p className='rounded-2xl bg-mint px-4 py-3 text-sm text-[#1f6b3a]'>
        Nothing to fix. Read it once more, then download it.
      </p>
    )
  return (
    <Panel title='Before you send it'>
      {group('Fix these to download', fixes)}
      {group('Ideas to make it stronger', tips)}
    </Panel>
  )
}

export function Preview({
  cv,
  notes,
  onEdit,
  beforeDownload,
}: {
  cv: Cv
  notes: Note[]
  onEdit: (step: StepId) => void
  beforeDownload: () => Promise<unknown>
}) {
  const [pages, setPages] = useState<Op[][] | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [big, setBig] = useState(false)

  useEffect(() => {
    let alive = true
    previewCv(cv)
      .then((p) => {
        if (!alive) return
        setPages(p)
        setFailed(false)
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [cv, attempt])

  const blocked = notes.some((n) => n.level === 'fix')
  const tooLong = (pages?.length ?? 0) > 2

  async function download() {
    setBusy(true)
    try {
      await beforeDownload()
      const { blob, name } = await makePdf(cv)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = name
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      toast.success(`${name} is downloading.`)
    } catch {
      toast.error(
        'The download did not work. Check your internet and try again.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]'>
      <div className='flex flex-col gap-4 lg:order-2'>
        <Button
          size='lg'
          className='h-12 w-full rounded-2xl font-bold'
          disabled={blocked || tooLong || !pages || busy}
          onClick={download}
        >
          <IconDownload />
          {busy
            ? 'Making your PDF…'
            : !pages && !failed
              ? 'Preparing your preview…'
              : 'Download PDF'}
        </Button>
        {tooLong && (
          <p className='rounded-2xl bg-[#fde8e8] px-4 py-3 text-sm text-[#9b1c1c]'>
            Your CV is {pages?.length} pages. Two is the most employers will
            read. Remove an older job or shorten a project.
          </p>
        )}
        {pages && !tooLong && !blocked && (
          <p className='text-center text-xs text-muted-foreground'>
            {pages.length === 1
              ? 'One page. Good. It downloads exactly as you see it.'
              : 'Two pages. It downloads exactly as you see it.'}
          </p>
        )}
        {(pages || notes.length > 0) && (
          <Review notes={notes} onEdit={onEdit} />
        )}
      </div>
      <div className='flex min-w-0 flex-col gap-4 lg:order-1'>
        {pages && (
          <Button
            variant='outline'
            size='lg'
            className='w-fit sm:hidden'
            aria-pressed={big}
            onClick={() => setBig((v) => !v)}
          >
            {big ? <IconZoomOut /> : <IconZoomIn />}
            {big ? 'Show the whole page' : 'Make it bigger'}
          </Button>
        )}
        {failed ? (
          <div className='flex flex-col items-center gap-3 rounded-3xl border bg-white p-8 text-center text-sm'>
            The preview did not load. Your draft is safe.
            <Button
              variant='outline'
              size='lg'
              onClick={() => setAttempt((n) => n + 1)}
            >
              Try again
            </Button>
          </div>
        ) : pages ? (
          pages.map((ops, i) => (
            <div key={i} className={big ? 'overflow-x-auto' : undefined}>
              <div className={big ? 'w-[200%] sm:w-full' : undefined}>
                <Page
                  ops={ops}
                  label={`CV preview, page ${i + 1} of ${pages.length}`}
                />
              </div>
            </div>
          ))
        ) : (
          <div
            role='status'
            className='flex aspect-[1/1.414] w-full flex-col items-center justify-center gap-3 rounded-lg border bg-white text-center'
          >
            <IconLoader2 size={28} className='animate-spin text-gold' />
            <p className='text-base font-bold'>Preparing your preview</p>
            <p className='text-sm text-muted-foreground'>
              This takes a few seconds the first time.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
