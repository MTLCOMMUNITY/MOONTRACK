import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useHome } from '@/hooks/use-home'
import { usePayouts, type Payout } from '@/hooks/use-payouts'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import {
  DataTable,
  EmptyState,
  PageHeading,
  Panel,
  Pill,
  StatTile,
  fmtDate,
  naira,
} from '@/components/mt'

const statusPill: Record<
  Payout['status'],
  { tone: 'green' | 'peach' | 'red'; label: string }
> = {
  paid: { tone: 'green', label: 'Paid' },
  pending: { tone: 'peach', label: 'Requested' },
  failed: { tone: 'red', label: 'Failed' },
}

export function Payouts() {
  const { payouts, loading, totalPaid } = usePayouts()
  const home = useHome()
  const [requesting, setRequesting] = useState(false)
  const { owed, requested, bankLabel } = home.data

  async function requestPayout() {
    setRequesting(true)
    const { data, error } = await supabase.rpc('request_payout')
    setRequesting(false)
    if (error) {
      toast.error(error.message)
      return
    }
    const amt = Number((data as { amount?: number } | null)?.amount ?? 0)
    toast.success(
      `Payout of ${naira(amt)} requested. The MTL team will send it to your bank.`
    )
    home.reload()
    window.setTimeout(() => window.location.reload(), 1200)
  }

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Payouts'
          subtitle='Request your money whenever you want it. The MTL team sends it to your bank.'
        />

        <section className='grid gap-4 lg:grid-cols-3'>
          <div className='flex flex-col gap-2 rounded-3xl bg-cream p-5 md:p-7 lg:col-span-2'>
            <span className='text-sm font-medium text-[#6b4e1f]'>
              Ready to pay out
            </span>
            {home.loading ? (
              <Skeleton className='h-12 w-40 bg-white/60' />
            ) : (
              <span className='text-4xl font-extrabold tracking-tight md:text-5xl'>
                {naira(owed)}
              </span>
            )}
            <span className='text-sm text-[#4a5060]'>
              {requested > 0
                ? `You have a request of ${naira(requested)} in progress.`
                : bankLabel
                  ? `Goes to ${bankLabel}`
                  : 'Add your bank details before you request a payout.'}
            </span>
            <div className='mt-3'>
              {home.loading ? null : !bankLabel ? (
                <Link
                  to='/bank'
                  className='text-sm font-bold text-gold underline-offset-4 hover:underline'
                >
                  Add bank details
                </Link>
              ) : requested > 0 ? null : owed > 0 ? (
                <button
                  type='button'
                  onClick={requestPayout}
                  disabled={requesting}
                  className='min-h-11 rounded-2xl bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-50'
                >
                  {requesting ? 'Requesting…' : `Request ${naira(owed)}`}
                </button>
              ) : (
                <span className='text-sm text-[#4a5060]'>
                  Nothing to pay out yet.
                </span>
              )}
            </div>
          </div>
          <div className='grid grid-cols-2 gap-3 lg:grid-cols-1'>
            <StatTile
              tone='mint'
              label='Paid out so far'
              value={naira(totalPaid)}
              loading={loading}
            />
            <StatTile
              tone='peach'
              label='Requested'
              value={naira(requested)}
              loading={home.loading}
            />
          </div>
        </section>

        <Panel title='Payout history'>
          {loading ? (
            <div className='flex flex-col gap-3'>
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className='h-11 w-full rounded-xl' />
              ))}
            </div>
          ) : payouts.length === 0 ? (
            <EmptyState
              title='No payouts yet'
              text='Your payout requests and payments will show here.'
            />
          ) : (
            <DataTable
              head={[
                { label: 'Date' },
                { label: 'Amount', align: 'right' },
                { label: 'Method' },
                { label: 'Reference' },
                { label: 'Status' },
              ]}
            >
              {payouts.map((p) => {
                const st = statusPill[p.status] ?? statusPill.pending
                return (
                  <tr key={p.id}>
                    <td className='whitespace-nowrap text-muted-foreground'>
                      {fmtDate(p.payout_date)}
                    </td>
                    <td className='text-right font-bold whitespace-nowrap'>
                      {naira(p.amount)}
                    </td>
                    <td className='capitalize'>
                      {(p.method || '').replace(/_/g, ' ') || '—'}
                    </td>
                    <td className='text-muted-foreground'>
                      {p.reference || '—'}
                    </td>
                    <td>
                      <Pill tone={st.tone}>{st.label}</Pill>
                    </td>
                  </tr>
                )
              })}
            </DataTable>
          )}
        </Panel>
      </Main>
    </>
  )
}
