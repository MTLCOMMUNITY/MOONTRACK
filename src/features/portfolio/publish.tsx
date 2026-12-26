import { useEffect, useMemo, useState } from 'react'
import {
  IconBrandWhatsapp,
  IconCheck,
  IconCopy,
  IconExternalLink,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { type PfNote, type PfStep } from '@/lib/portfolio/checks'
import {
  pictureUrl,
  shareCard,
  tidyPictures,
  upload,
} from '@/lib/portfolio/pictures'
import { type PageDoc, renderPortfolio } from '@/lib/portfolio/render.js'
import { type Pf, isLive, slugFor, toPage } from '@/lib/portfolio/types'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { type SavedPf } from '@/hooks/use-portfolio'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Panel, Pill } from '@/components/mt'
import { LinkName, canUse, useNameState } from './link-name'
import { PF_STEPS } from './steps'

export type Live = { slug: string | null; published: unknown; at: string }

const linkTo = (slug: string) => `${window.location.origin}/p/${slug}`

/** Every picture that something still uses. */
export const usedPictures = (...docs: unknown[]) =>
  docs.flatMap((d) => {
    const x = (d ?? {}) as Partial<PageDoc>
    return [x.photo, x.share, ...(x.projects ?? []).map((p) => p.image)].filter(
      (p): p is string => !!p
    )
  })

function Review({
  notes,
  onEdit,
}: {
  notes: PfNote[]
  onEdit: (step: PfStep) => void
}) {
  const group = (title: string, level: PfNote['level']) => {
    const list = notes.filter((n) => n.level === level)
    if (!list.length) return null
    return (
      <div className='flex flex-col gap-1'>
        <h3 className='text-sm font-bold'>{title}</h3>
        <ul className='flex flex-col'>
          {list.map((n, i) => (
            <li
              key={`${n.step}${n.row}${i}`}
              className='flex items-center justify-between gap-3 py-1.5 text-sm'
            >
              <span className='min-w-0'>
                <span className='block text-xs text-muted-foreground'>
                  {PF_STEPS.find((s) => s.id === n.step)?.title}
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
  }
  if (!notes.length) return null
  return (
    <Panel title='Before you share it'>
      {group('Fix these to publish', 'fix')}
      {group('Ideas to make it stronger', 'tip')}
    </Panel>
  )
}

/** The link, big enough to read and tap, with the ways to share it. */
function LinkBox({
  slug,
  at,
  quiet,
}: {
  slug: string
  at: string
  /** The page is out of date, so sharing must not look like the next step. */
  quiet: boolean
}) {
  const [copied, setCopied] = useState(false)
  const url = linkTo(slug)
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast('Press and hold the link above to copy it.')
    }
  }
  return (
    <div className='flex flex-col gap-3'>
      <p className='rounded-2xl bg-white px-4 py-3.5 text-base font-medium [overflow-wrap:anywhere] select-all'>
        {url.replace(/^https?:\/\//, '')}
      </p>
      <Button
        size='lg'
        variant={quiet ? 'outline' : 'default'}
        className={cn('h-12 w-full rounded-2xl font-bold', quiet && 'bg-white')}
        onClick={copy}
      >
        {copied ? <IconCheck /> : <IconCopy />}
        <span aria-live='polite'>{copied ? 'Link copied' : 'Copy link'}</span>
      </Button>
      <div className='grid grid-cols-2 gap-2'>
        <Button asChild variant='outline' size='lg' className='bg-white'>
          <a
            href={`${url}?v=${new Date(at).getTime()}`}
            target='_blank'
            rel='noopener noreferrer'
          >
            Open page <IconExternalLink />
          </a>
        </Button>
        <Button asChild variant='outline' size='lg' className='bg-white'>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Here is my portfolio: ${url}`)}`}
            target='_blank'
            rel='noopener noreferrer'
          >
            <IconBrandWhatsapp /> Share
          </a>
        </Button>
      </div>
    </div>
  )
}

/** Stays the page's own cream until the page is drawn, so there is never a white flash. */
function PreviewFrame({ html, wide }: { html: string; wide: boolean }) {
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    // Slow pictures must not keep the page hidden.
    const timer = window.setTimeout(() => setDrawn(true), 1500)
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <div
      className={cn(
        'relative h-[72svh] min-h-120 w-full overflow-hidden rounded-3xl border bg-[#fdf8ec]',
        !wide && 'lg:mx-auto lg:max-w-[400px]'
      )}
    >
      {!drawn && (
        <p className='absolute inset-0 grid place-items-center text-sm font-semibold text-[#6a6558]'>
          Preparing your page
        </p>
      )}
      <iframe
        title='Preview of your portfolio page'
        srcDoc={html}
        onLoad={() => setDrawn(true)}
        // No scripts can run in here. It only draws the page.
        sandbox='allow-same-origin allow-popups allow-popups-to-escape-sandbox'
        className={cn(
          'size-full transition-opacity duration-200',
          drawn ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  )
}

export function Publish({
  pf,
  notes,
  saved,
  live,
  setLive,
  beforePublish,
  onEdit,
}: {
  pf: Pf
  notes: PfNote[]
  saved: SavedPf
  live: Live
  setLive: (l: Live) => void
  beforePublish: () => Promise<unknown>
  onEdit: (step: PfStep) => void
}) {
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const [wide, setWide] = useState(false)
  /** What they typed for their link. Null until they touch it. */
  const [typed, setTyped] = useState<string | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [warning, setWarning] = useState(false)
  const [noPicture, setNoPicture] = useState(false)
  const first = slugFor(pf.name)
  const name = typed ?? live.slug ?? (first.length < 3 ? '' : first)
  const { state: nameState, idea } = useNameState(name)
  const page = useMemo(() => toPage(pf), [pf])
  const html = useMemo(
    () => renderPortfolio(page, { url: '', picture: pictureUrl }),
    [page]
  )
  const online = !!live.published
  const upToDate = online && isLive(pf, live.published)
  const blocked = notes.some((n) => n.level === 'fix') || saved.taken_down

  async function publish() {
    setBusy(true)
    try {
      await beforePublish()
      // The name they chose, before the page goes online for the first time.
      if (!live.slug) await rename()
      // The share picture is a nice extra. The page still goes online without it.
      const share = await shareCard(page)
        .then((b) => upload(saved.folder, b))
        .catch(() => '')
      const { data, error } = await supabase.rpc('zth_pf_publish', {
        p_draft: pf,
        p_page: share ? { ...page, share } : page,
        p_slug: name,
      })
      if (error) throw new Error(error.message)
      const now = data as {
        slug: string
        published: unknown
        published_at: string
      }
      setLive({
        slug: now.slug,
        published: now.published,
        at: now.published_at,
      })
      toast.success(
        online
          ? 'Your page is updated. Everyone sees the new one now.'
          : 'Your page is online. Copy your link.'
      )
      window.scrollTo({ top: 0, behavior: 'smooth' })
      tidyPictures(saved.folder, usedPictures(page, now.published)).catch(
        () => {}
      )
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function rename() {
    const { data, error } = await supabase.rpc('zth_pf_slug_set', {
      p_slug: name,
    })
    if (error) throw new Error(error.message)
    return data as string
  }

  async function changeLink() {
    setWarning(false)
    setBusy(true)
    try {
      setLive({ ...live, slug: await rename() })
      setRenaming(false)
      setTyped(null)
      toast.success('Your link is changed. Copy the new one.')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function takeOffline() {
    setAsking(false)
    const { error } = await supabase.rpc('zth_pf_unpublish')
    if (error) {
      toast.error(error.message)
      return
    }
    setLive({ ...live, published: null })
    toast.success('Your page is offline. Your draft is still here.')
  }

  return (
    <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]'>
      <div className='flex flex-col gap-4 lg:order-2'>
        <section className='flex flex-col gap-4 rounded-3xl bg-cream p-5'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h2 className='text-lg font-bold'>
              {online ? 'Your page is online' : 'Ready to share?'}
            </h2>
            <Pill tone={upToDate ? 'green' : online ? 'peach' : 'grey'}>
              {upToDate
                ? 'Live'
                : online
                  ? 'Changes not live yet'
                  : 'Not online'}
            </Pill>
          </div>
          {(!live.slug || renaming) && !saved.taken_down && (
            <LinkName
              value={name}
              onChange={setTyped}
              state={nameState}
              idea={idea}
            />
          )}
          {renaming && (
            <div className='grid grid-cols-2 gap-2'>
              <Button
                variant='outline'
                size='lg'
                className='bg-white'
                onClick={() => {
                  setRenaming(false)
                  setTyped(null)
                }}
              >
                Cancel
              </Button>
              <Button
                size='lg'
                className='rounded-2xl font-bold'
                disabled={busy || nameState !== 'free'}
                onClick={() => setWarning(true)}
              >
                Change link
              </Button>
            </div>
          )}
          {online && !upToDate && !renaming && (
            <p role='status' className='text-sm leading-relaxed'>
              <b>People still see your old page.</b> Tap Update my page first,
              then share your link.
            </p>
          )}
          {!upToDate && !renaming && (
            <Button
              size='lg'
              className='h-12 w-full rounded-2xl font-bold'
              disabled={blocked || busy || (!live.slug && !canUse(nameState))}
              onClick={() =>
                online || page.projects.some((p) => p.image)
                  ? publish()
                  : setNoPicture(true)
              }
            >
              {busy
                ? 'Putting it online…'
                : online
                  ? 'Update my page'
                  : 'Publish my page'}
            </Button>
          )}
          {online && live.slug && !renaming && (
            <LinkBox slug={live.slug} at={live.at} quiet={!upToDate} />
          )}
          <p className='text-xs leading-relaxed text-[#4a5060]'>
            {saved.taken_down
              ? 'This page was taken down. Please contact the MTL team.'
              : online
                ? 'Your link stays the same when you edit. Changes show after you tap Update my page.'
                : live.slug
                  ? `Your link is still ${linkTo(live.slug).replace(/^https?:\/\//, '')}. It works again when you publish.`
                  : 'Nobody can see this until you publish. It goes online at once, and nobody has to approve it.'}
          </p>
          {live.slug && !renaming && !saved.taken_down && (
            <button
              type='button'
              onClick={() => setRenaming(true)}
              className='min-h-11 w-fit text-left text-sm font-semibold underline underline-offset-4'
            >
              Change my link name
            </button>
          )}
        </section>
        <Review notes={notes} onEdit={onEdit} />
      </div>

      <div className='flex min-w-0 flex-col gap-3 lg:order-1'>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-lg font-bold'>Preview</h2>
          <div
            role='group'
            aria-label='Preview size'
            className='hidden rounded-2xl bg-muted p-1 lg:flex'
          >
            {[
              { id: false, label: 'Phone' },
              { id: true, label: 'Computer' },
            ].map((s) => (
              <button
                key={s.label}
                type='button'
                aria-pressed={wide === s.id}
                onClick={() => setWide(s.id)}
                className={cn(
                  'h-10 rounded-xl px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-gold',
                  wide === s.id ? 'bg-white shadow-sm' : 'text-muted-foreground'
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <PreviewFrame html={html} wide={wide} />
        {online && (
          <button
            type='button'
            onClick={() => setAsking(true)}
            className='min-h-11 w-fit text-sm font-semibold text-muted-foreground underline underline-offset-4'
          >
            Take my page offline
          </button>
        )}
      </div>

      <ConfirmDialog
        open={noPicture}
        onOpenChange={setNoPicture}
        title='Add one picture of your work?'
        desc='The picture is what makes people stop and look. A phone screenshot is fine.'
        cancelBtnText='Go back'
        confirmText='Add a picture'
        handleConfirm={() => onEdit('projects')}
      >
        <button
          type='button'
          onClick={() => {
            setNoPicture(false)
            publish()
          }}
          className='min-h-11 w-fit text-sm font-semibold underline underline-offset-4'
        >
          Publish without one
        </button>
      </ConfirmDialog>
      <ConfirmDialog
        open={warning}
        onOpenChange={setWarning}
        title='Change your link?'
        desc={`Your old link will stop working at once. Anyone you already sent ${linkTo(live.slug ?? '').replace(/^https?:\/\//, '')} to will see that the page is not here. You will need to send them the new one.`}
        cancelBtnText='Keep my link'
        confirmText='Change it'
        handleConfirm={changeLink}
      />
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title='Take your page offline?'
        desc='People who open your link will see that the page is not here. Your draft stays, and the same link works again when you publish.'
        cancelBtnText='Keep it online'
        confirmText='Take offline'
        handleConfirm={takeOffline}
      />
    </div>
  )
}
