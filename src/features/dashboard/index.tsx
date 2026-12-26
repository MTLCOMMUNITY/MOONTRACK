import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  IconCheck,
  IconChevronDown,
  IconCreditCard,
  IconFileText,
} from '@tabler/icons-react'
import QRCode from 'qrcode'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { useCurrentUser } from '@/hooks/use-current-user'
import { type ActivityItem, useHome } from '@/hooks/use-home'
import { usePastPrograms } from '@/hooks/use-past-programs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ZeroToHiredHomeLine } from '@/features/zero-to-hired/home-line'

const LINK_BASE = 'https://moontechlife.com/scholarship?ref='

const naira = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG')

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} hours ago`
  if (s < 172800) return 'Yesterday'
  return new Date(iso).toLocaleDateString('en-GB', {
    weekday: 'long',
  })
}

export function Dashboard() {
  const currentUser = useCurrentUser()
  const navigate = useNavigate()
  const { data, loading, reload } = useHome()
  const { programs: pastPrograms, hasPast } = usePastPrograms()
  const [copied, setCopied] = useState(false)
  const [requesting, setRequesting] = useState(false)

  async function requestPayout() {
    setRequesting(true)
    const { data: res, error } = await supabase.rpc('request_payout')
    setRequesting(false)
    if (error) {
      toast.error(error.message)
      return
    }
    const amt = Number((res as { amount?: number } | null)?.amount ?? 0)
    toast.success(
      `Payout of ${naira(amt)} requested. The MTL team will send it to your bank.`
    )
    reload()
  }

  // Admins belong in the Control Panel
  useEffect(() => {
    if (!currentUser.loading && currentUser.isAdmin)
      navigate({ to: '/optcontrol' })
  }, [currentUser.loading, currentUser.isAdmin, navigate])

  const fullLink = data.refCode ? LINK_BASE + data.refCode : ''
  const shownLink = fullLink.replace(/^https:\/\//, '')
  const shareText = `Apply for the ${data.campaign || 'MoonTechLife'} scholarship: ${fullLink}`

  async function copy() {
    if (!fullLink) return
    try {
      await navigator.clipboard.writeText(fullLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked: the link is visible to select by hand */
    }
  }

  async function downloadQr() {
    if (!fullLink) return
    const url = await QRCode.toDataURL(fullLink, {
      width: 1024,
      margin: 2,
      color: { dark: '#111624', light: '#ffffff' },
    })
    const a = document.createElement('a')
    a.href = url
    a.download = `moontechlife-${data.refCode}-qr.png`
    a.click()
  }

  const maxWeek = Math.max(1, ...data.weekly)
  const applyRate =
    data.clicks > 0 ? ((data.applied / data.clicks) * 100).toFixed(1) : null

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 px-4 py-6 md:px-10 md:py-10'>
        {/* Heading */}
        <header className='flex flex-col gap-3'>
          {data.campaign &&
            (hasPast ? (
              <DropdownMenu>
                <DropdownMenuTrigger className='flex w-fit items-center gap-1 rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-[#4b2e83] outline-none focus-visible:ring-2 focus-visible:ring-gold'>
                  {data.campaign}
                  <IconChevronDown size={14} />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align='start'
                  className='rounded-2xl p-1.5'
                >
                  <DropdownMenuItem className='rounded-xl font-semibold'>
                    {data.campaign}
                    <span className='ml-auto pl-3 text-xs text-muted-foreground'>
                      Now
                    </span>
                  </DropdownMenuItem>
                  {pastPrograms.map((p) => (
                    <DropdownMenuItem
                      key={p.program}
                      className='rounded-xl'
                      onSelect={() =>
                        navigate({
                          to: '/history',
                          search: { program: p.program },
                        })
                      }
                    >
                      {p.name}
                      <span className='ml-auto pl-3 text-xs text-muted-foreground'>
                        Past
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <span className='w-fit rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-[#4b2e83]'>
                {data.campaign}
              </span>
            ))}
          <h1 className='text-3xl font-extrabold tracking-tight md:text-4xl'>
            {greeting()}
            {data.firstName ? `, ${data.firstName}` : ''}
          </h1>
          {data.perSignup > 0 && (
            <p className='text-base text-muted-foreground'>
              You earn {naira(data.perSignup)} for every person who pays through
              your link.
            </p>
          )}
        </header>

        <ZeroToHiredHomeLine
          userId={currentUser.isAdmin ? '' : currentUser.id}
        />

        {/* Link + owed */}
        <section className='grid gap-5 lg:grid-cols-3'>
          <div className='flex min-w-0 flex-col gap-5 rounded-3xl bg-muted p-5 md:p-7 lg:col-span-2'>
            <div className='flex items-center justify-between gap-3'>
              <h2 className='text-lg font-bold'>Your link</h2>
              {!loading && data.refCode && (
                <span
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold',
                    data.linkActive
                      ? 'bg-peach text-[#7a4510]'
                      : 'bg-white text-muted-foreground'
                  )}
                >
                  {data.linkActive ? 'Active' : 'Paused'}
                </span>
              )}
            </div>
            {loading ? (
              <Skeleton className='h-14 w-full rounded-2xl' />
            ) : data.refCode ? (
              <>
                <div className='flex flex-col gap-3 sm:flex-row'>
                  <div className='min-w-0 flex-1 rounded-2xl bg-white px-4 py-3.5 text-base font-medium [overflow-wrap:anywhere] md:text-lg'>
                    {shownLink.slice(0, shownLink.length - data.refCode.length)}
                    <span className='whitespace-nowrap text-gold'>
                      {data.refCode}
                    </span>
                  </div>
                  <button
                    type='button'
                    onClick={copy}
                    className='min-h-12 rounded-2xl bg-primary px-6 text-base font-bold text-primary-foreground hover:bg-primary/85'
                  >
                    {copied ? 'Copied' : 'Copy link'}
                  </button>
                </div>
                <div className='flex flex-wrap gap-2.5'>
                  <a
                    className='inline-flex min-h-11 items-center rounded-full border border-input px-5 text-sm font-medium hover:bg-white'
                    href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                    target='_blank'
                    rel='noopener noreferrer'
                  >
                    Share on WhatsApp
                  </a>
                  <a
                    className='inline-flex min-h-11 items-center rounded-full border border-input px-5 text-sm font-medium hover:bg-white'
                    href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`}
                    target='_blank'
                    rel='noopener noreferrer'
                  >
                    Share on X
                  </a>
                  <button
                    type='button'
                    onClick={downloadQr}
                    className='inline-flex min-h-11 items-center rounded-full border border-input px-5 text-sm font-medium hover:bg-white'
                  >
                    Download QR code
                  </button>
                </div>
              </>
            ) : (
              <p className='text-sm text-muted-foreground'>
                You don't have a link yet. The MTL team will set one up for you.
              </p>
            )}
          </div>

          <div className='flex flex-col gap-2 rounded-3xl bg-cream p-5 md:p-7'>
            <span className='text-sm font-medium text-[#6b4e1f]'>
              Owed to you
            </span>
            {loading ? (
              <Skeleton className='h-12 w-40 bg-white/60' />
            ) : (
              <span className='text-4xl font-extrabold tracking-tight md:text-5xl'>
                {naira(data.owed)}
              </span>
            )}
            <span className='text-sm text-[#4a5060]'>
              {data.requested > 0
                ? `${naira(data.requested)} requested, the MTL team is sending it`
                : 'Earned and not yet paid out'}
            </span>
            <div className='my-3 h-px bg-[#e8d9ae]' />
            <div className='flex items-center justify-between gap-3 text-sm'>
              <span className='text-[#4a5060]'>Paid to</span>
              {data.bankLabel ? (
                <span className='font-bold'>{data.bankLabel}</span>
              ) : (
                <Link
                  to='/bank'
                  className='font-bold text-gold underline-offset-4 hover:underline'
                >
                  Add bank details
                </Link>
              )}
            </div>
            {!loading &&
              data.owed > 0 &&
              data.requested === 0 &&
              (data.bankLabel ? (
                <button
                  type='button'
                  onClick={requestPayout}
                  disabled={requesting}
                  className='mt-3 self-start text-sm font-bold text-gold underline-offset-4 hover:underline disabled:opacity-50'
                >
                  {requesting
                    ? 'Requesting…'
                    : `Request payout of ${naira(data.owed)}`}
                </button>
              ) : (
                <span className='mt-3 text-sm text-[#4a5060]'>
                  Add your bank details to request a payout.
                </span>
              ))}
          </div>
        </section>

        {/* Funnel */}
        <section className='flex flex-col gap-5 rounded-3xl border bg-white p-5 md:p-7'>
          <div className='flex flex-wrap items-baseline justify-between gap-2'>
            <h2 className='text-lg font-bold'>From click to paid</h2>
            <span className='text-sm text-muted-foreground'>
              Selected applicants have 24 hours to pay
            </span>
          </div>
          <div className='grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4'>
            <Tile
              tone='bg-muted'
              label='Link clicks'
              labelColor='text-[#4a5060]'
              value={data.clicks}
              note='People who opened your link'
              loading={loading}
            />
            <Tile
              tone='bg-sky'
              label='Applied'
              labelColor='text-[#2b3f80]'
              value={data.applied}
              note={
                applyRate
                  ? `${applyRate}% of clicks`
                  : 'Applications through your link'
              }
              loading={loading}
            />
            <Tile
              tone='bg-peach'
              label='Waiting to pay'
              labelColor='text-[#7a4510]'
              value={data.waiting}
              note='A nudge from you helps'
              loading={loading}
            />
            <Tile
              tone='bg-mint'
              label='Paid'
              labelColor='text-[#1f6b3a]'
              value={data.paid}
              note={`${naira(data.earned)} earned in total`}
              loading={loading}
            />
          </div>
        </section>

        {/* Activity + chart */}
        <section className='grid gap-5 lg:grid-cols-2'>
          <div className='flex flex-col gap-2 rounded-3xl border bg-white p-5 md:p-7'>
            <h2 className='mb-2 text-lg font-bold'>Latest activity</h2>
            {loading ? (
              [1, 2, 3].map((i) => (
                <Skeleton key={i} className='h-14 w-full rounded-xl' />
              ))
            ) : data.activity.length === 0 ? (
              <p className='py-6 text-sm text-muted-foreground'>
                Nothing yet. Share your link to get started.
              </p>
            ) : (
              <ul className='flex flex-col'>
                {data.activity.map((a, i) => (
                  <ActivityRow
                    key={a.id}
                    item={a}
                    last={i === data.activity.length - 1}
                    bank={data.bankLabel}
                  />
                ))}
              </ul>
            )}
          </div>

          <div className='flex flex-col gap-5 rounded-3xl border bg-white p-5 md:p-7'>
            <div className='flex items-baseline justify-between gap-2'>
              <h2 className='text-lg font-bold'>Paid sign-ups by week</h2>
              <span className='text-sm text-muted-foreground'>
                Last 6 weeks
              </span>
            </div>
            <div
              role='img'
              aria-label={`Paid sign-ups per week, oldest first: ${data.weekly.join(', ')}`}
              className='flex h-44 items-end gap-3 border-b px-1'
            >
              {data.weekly.map((n, i) => (
                <div
                  key={i}
                  className='flex flex-1 flex-col items-center gap-1.5'
                >
                  <span className='text-xs font-bold'>{n}</span>
                  <div
                    className={cn(
                      'w-full rounded-t-lg rounded-b-sm',
                      i === 5 ? 'bg-gold' : 'bg-lavender'
                    )}
                    style={{ height: `${Math.max(6, (n / maxWeek) * 128)}px` }}
                  />
                </div>
              ))}
            </div>
            <div className='flex justify-between px-1 text-xs text-muted-foreground'>
              <span>6 wks ago</span>
              <span>This week</span>
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <div className='rounded-2xl bg-warm px-4 py-3'>
                <div className='text-xs text-[#4a5060]'>Earned in total</div>
                <div className='text-xl font-extrabold'>
                  {naira(data.earned)}
                </div>
              </div>
              <div className='rounded-2xl bg-warm px-4 py-3'>
                <div className='text-xs text-[#4a5060]'>Paid out so far</div>
                <div className='text-xl font-extrabold'>
                  {naira(data.paidOut)}
                </div>
              </div>
            </div>
          </div>
        </section>
      </Main>
    </>
  )
}

function Tile(props: {
  tone: string
  label: string
  labelColor: string
  value: number
  note: string
  loading: boolean
}) {
  return (
    <div
      className={cn('flex flex-col gap-1 rounded-2xl p-4 md:p-5', props.tone)}
    >
      <span className={cn('text-sm font-medium', props.labelColor)}>
        {props.label}
      </span>
      {props.loading ? (
        <Skeleton className='h-9 w-16 bg-white/60' />
      ) : (
        <span className='text-3xl font-extrabold'>
          {props.value.toLocaleString('en-NG')}
        </span>
      )}
      <span className='text-xs text-[#4a5060]'>{props.note}</span>
    </div>
  )
}

function ActivityRow({
  item,
  last,
  bank,
}: {
  item: ActivityItem
  last: boolean
  bank: string | null
}) {
  const who = item.name ? ` · ${item.name}` : ''
  const cfg = {
    paid: {
      icon: IconCheck,
      tile: 'bg-mint text-[#1f6b3a]',
      title: `Paid${who}`,
    },
    applied: {
      icon: IconFileText,
      tile: 'bg-sky text-[#2b3f80]',
      title: `Applied${who}`,
    },
    payout: {
      icon: IconCreditCard,
      tile: 'bg-cream text-[#6b4e1f]',
      title: bank ? `Payout sent to ${bank}` : 'Payout sent',
    },
  }[item.kind]
  return (
    <li className={cn('flex items-center gap-3.5 py-3.5', !last && 'border-b')}>
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-xl',
          cfg.tile
        )}
      >
        <cfg.icon className='size-[18px]' aria-hidden='true' />
      </span>
      <div className='min-w-0 flex-1'>
        <div className='truncate text-sm font-semibold'>{cfg.title}</div>
        <div className='text-xs text-muted-foreground'>{timeAgo(item.at)}</div>
      </div>
      {item.kind === 'paid' && item.amount != null && (
        <span className='text-sm font-bold text-[#1f6b3a]'>
          +{naira(item.amount)}
        </span>
      )}
      {item.kind === 'applied' && (
        <span className='text-sm text-muted-foreground'>Pending</span>
      )}
      {item.kind === 'payout' && item.amount != null && (
        <span className='text-sm font-bold'>{naira(item.amount)}</span>
      )}
    </li>
  )
}
