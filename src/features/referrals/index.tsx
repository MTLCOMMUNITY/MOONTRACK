import { useState } from 'react'
import { useReferrals, type ReferralLink } from '@/hooks/use-referrals'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { EmptyState, PageHeading, Panel, Pill, StatTile } from '@/components/mt'

const LINK_BASE = 'https://moontechlife.com/scholarship?ref='

function LinkCard({ link }: { link: ReferralLink }) {
  const [copied, setCopied] = useState<'link' | 'code' | null>(null)
  const full = LINK_BASE + link.ref_code
  async function copy(text: string, what: 'link' | 'code') {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      /* clipboard blocked */
    }
  }
  return (
    <Panel
      title={
        <span className='flex items-center gap-3'>Code {link.ref_code}</span>
      }
      action={
        <Pill tone={link.is_active ? 'green' : 'grey'}>
          {link.is_active ? 'Active' : 'Paused'}
        </Pill>
      }
    >
      <div className='flex flex-col gap-3 rounded-3xl bg-muted p-4 md:p-5'>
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
        <button
          type='button'
          onClick={() => copy(link.ref_code, 'code')}
          className='self-start text-sm font-semibold text-gold underline-offset-4 hover:underline'
        >
          {copied === 'code' ? 'Code copied' : 'Copy the code only'}
        </button>
      </div>
      <div className='grid grid-cols-2 gap-3'>
        <StatTile
          tone='grey'
          label='Link clicks'
          value={link.click_count.toLocaleString('en-NG')}
        />
        <StatTile
          tone='sky'
          label='Sign-ups'
          value={(link.conversion_count ?? 0).toLocaleString('en-NG')}
          note='Applied or paid through this link'
        />
      </div>
    </Panel>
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
          <div className='grid gap-5 lg:grid-cols-2'>
            {links.map((l) => (
              <LinkCard key={l.id} link={l} />
            ))}
          </div>
        )}
        <Panel title='How it works'>
          <ol className='grid gap-3 text-sm text-[#4a5060] md:grid-cols-3'>
            <li className='rounded-2xl bg-warm p-4'>
              <b className='block text-foreground'>1. Share your link</b>In your
              videos, captions, status and bio.
            </li>
            <li className='rounded-2xl bg-warm p-4'>
              <b className='block text-foreground'>2. They apply and pay</b>We
              remember your link for 30 days, even if they come back later.
            </li>
            <li className='rounded-2xl bg-warm p-4'>
              <b className='block text-foreground'>3. You earn</b>For every
              person who pays, you earn your commission. Request a payout any
              time.
            </li>
          </ol>
        </Panel>
      </Main>
    </>
  )
}
