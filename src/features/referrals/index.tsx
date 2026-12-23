import { useState } from 'react'
import QRCode from 'qrcode'
import { useReferrals, type ReferralLink } from '@/hooks/use-referrals'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { EmptyState, PageHeading, Panel } from '@/components/mt'

const LINK_BASE = 'https://moontechlife.com/scholarship?ref='

function LinkCard({ link }: { link: ReferralLink }) {
  const [copied, setCopied] = useState<'link' | 'code' | null>(null)
  const full = LINK_BASE + link.ref_code
  const signups = link.conversion_count ?? 0
  const rate =
    link.click_count > 0
      ? ((signups / link.click_count) * 100).toFixed(1) + '%'
      : '—'
  const shareText = `Apply for the 100 Days Tech Challenge scholarship: ${full}`
  async function copy(text: string, what: 'link' | 'code') {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      /* clipboard blocked */
    }
  }
  async function downloadQr() {
    const url = await QRCode.toDataURL(full, {
      width: 1024,
      margin: 2,
      color: { dark: '#111624', light: '#ffffff' },
    })
    const el = document.createElement('a')
    el.href = url
    el.download = `moontechlife-${link.ref_code}-qr.png`
    el.click()
  }
  const outline =
    'inline-flex min-h-11 items-center rounded-full border border-input px-5 text-sm font-medium hover:bg-white'
  return (
    <section className='grid gap-4 lg:grid-cols-5'>
      <div className='flex min-w-0 flex-col gap-5 rounded-3xl bg-muted p-5 md:p-7 lg:col-span-3'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <p className='text-sm font-medium text-muted-foreground'>
              Your code
            </p>
            <p className='text-2xl font-extrabold tracking-tight'>
              {link.ref_code}
            </p>
          </div>
          <span
            className={
              link.is_active
                ? 'rounded-full bg-peach px-3 py-1 text-xs font-semibold text-[#7a4510]'
                : 'rounded-full bg-white px-3 py-1 text-xs font-semibold text-muted-foreground'
            }
          >
            {link.is_active ? 'Active' : 'Paused'}
          </span>
        </div>
        <div className='flex flex-col gap-3 sm:flex-row'>
          <div className='min-w-0 flex-1 rounded-2xl bg-white px-4 py-3.5 text-base font-medium [overflow-wrap:anywhere]'>
            moontechlife.com/scholarship?ref=
            <span className='whitespace-nowrap text-gold'>{link.ref_code}</span>
          </div>
          <button
            type='button'
            onClick={() => copy(full, 'link')}
            className='min-h-12 rounded-2xl bg-primary px-6 text-base font-bold text-primary-foreground hover:bg-primary/85'
          >
            {copied === 'link' ? 'Copied' : 'Copy link'}
          </button>
        </div>
        <div className='flex flex-wrap gap-2.5'>
          <a
            className={outline}
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target='_blank'
            rel='noopener noreferrer'
          >
            Share on WhatsApp
          </a>
          <a
            className={outline}
            href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`}
            target='_blank'
            rel='noopener noreferrer'
          >
            Share on X
          </a>
          <button
            type='button'
            onClick={() => copy(link.ref_code, 'code')}
            className={outline}
          >
            {copied === 'code' ? 'Code copied' : 'Copy code only'}
          </button>
          <button type='button' onClick={downloadQr} className={outline}>
            Download QR code
          </button>
        </div>
        <p className='mt-auto rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed text-[#4a5060]'>
          <b className='text-foreground'>Tip:</b> pin your link in your bio and
          say your code out loud in your videos. Anyone who applies through it
          within 30 days is counted for you.
        </p>
      </div>
      <div className='flex flex-col gap-2 rounded-3xl bg-cream p-5 md:p-7 lg:col-span-2'>
        <span className='text-sm font-medium text-[#6b4e1f]'>Link clicks</span>
        <span className='text-4xl font-extrabold tracking-tight md:text-5xl'>
          {link.click_count.toLocaleString('en-NG')}
        </span>
        <span className='text-sm text-[#4a5060]'>
          People who opened your link
        </span>
        <div className='my-3 h-px bg-[#e8d9ae]' />
        <div className='flex items-center justify-between gap-3 text-sm'>
          <span className='text-[#4a5060]'>Sign-ups</span>
          <span className='font-bold'>{signups.toLocaleString('en-NG')}</span>
        </div>
        <div className='flex items-center justify-between gap-3 text-sm'>
          <span className='text-[#4a5060]'>From click to sign-up</span>
          <span className='font-bold'>{rate}</span>
        </div>
      </div>
    </section>
  )
}

export function Referrals() {
  const { links, loading, error } = useReferrals()
  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Referral links'
          subtitle='Put your link in your videos and posts. Anyone who applies through it is counted for you.'
        />
        {error && (
          <p className='rounded-2xl bg-[#fde8e8] px-4 py-3 text-sm text-[#9b1c1c]'>
            We couldn't load your links. Please refresh the page.
          </p>
        )}
        {loading ? (
          <Skeleton className='h-64 w-full rounded-3xl' />
        ) : links.length === 0 ? (
          <Panel>
            <EmptyState
              title="You don't have a link yet"
              text='The MTL team will set one up for you and it will appear here.'
            />
          </Panel>
        ) : (
          <div className='flex flex-col gap-6'>
            {links.map((l) => (
              <LinkCard key={l.id} link={l} />
            ))}
          </div>
        )}
        <Panel title='How it works'>
          <ol className='grid gap-3 md:grid-cols-3'>
            <li className='flex flex-col gap-2 rounded-2xl bg-warm p-5'>
              <span className='flex size-9 items-center justify-center rounded-full bg-cream text-sm font-extrabold text-[#6b4e1f]'>
                1
              </span>
              <b className='text-base'>Share your link</b>
              <span className='text-sm text-[#4a5060]'>
                Put it in your videos, captions, status and bio.
              </span>
            </li>
            <li className='flex flex-col gap-2 rounded-2xl bg-warm p-5'>
              <span className='flex size-9 items-center justify-center rounded-full bg-cream text-sm font-extrabold text-[#6b4e1f]'>
                2
              </span>
              <b className='text-base'>They apply and pay</b>
              <span className='text-sm text-[#4a5060]'>
                We remember your link for 30 days, even if they come back later.
              </span>
            </li>
            <li className='flex flex-col gap-2 rounded-2xl bg-warm p-5'>
              <span className='flex size-9 items-center justify-center rounded-full bg-cream text-sm font-extrabold text-[#6b4e1f]'>
                3
              </span>
              <b className='text-base'>You earn</b>
              <span className='text-sm text-[#4a5060]'>
                Every person who pays earns you commission. Request a payout any
                time.
              </span>
            </li>
          </ol>
        </Panel>
      </Main>
    </>
  )
}
