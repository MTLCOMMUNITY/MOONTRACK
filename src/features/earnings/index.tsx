import { useEarnings, type Payment } from '@/hooks/use-earnings'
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
  Payment['status'],
  { tone: 'green' | 'peach' | 'red'; label: string }
> = {
  confirmed: { tone: 'green', label: 'Confirmed' },
  pending: { tone: 'peach', label: 'Pending' },
  reversed: { tone: 'red', label: 'Reversed' },
}

export function Earnings() {
  const { payments, summary, loading, error } = useEarnings()

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Earnings'
          subtitle='Every paid sign-up through your link, and what you earned from it.'
        />

        {error && (
          <p className='rounded-2xl bg-[#fde8e8] px-4 py-3 text-sm text-[#9b1c1c]'>
            We couldn't load your earnings. Please refresh the page.
          </p>
        )}

        <section className='grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4'>
          <StatTile
            tone='mint'
            label='Earned in total'
            value={naira(summary.totalEarned)}
            loading={loading}
          />
          <StatTile
            tone='grey'
            label='Paid out so far'
            value={naira(summary.totalPaidOut)}
            loading={loading}
          />
          <StatTile
            tone='cream'
            label='Not yet paid out'
            value={naira(summary.pendingBalance)}
            loading={loading}
          />
        </section>

        <Panel
          title='Paid sign-ups'
          action={
            <span className='text-sm text-muted-foreground'>
              {payments.length} in total
            </span>
          }
        >
          {loading ? (
            <div className='flex flex-col gap-3'>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className='h-11 w-full rounded-xl' />
              ))}
            </div>
          ) : payments.length === 0 ? (
            <EmptyState
              title='No paid sign-ups yet'
              text='When someone pays through your link, they will show up here with what you earned.'
            />
          ) : (
            <DataTable
              head={[
                { label: 'Date' },
                { label: 'Name' },
                { label: 'Fee paid', align: 'right' },
                { label: 'You earned', align: 'right' },
                { label: 'Status' },
              ]}
            >
              {payments.map((p) => {
                const st = statusPill[p.status] ?? statusPill.pending
                return (
                  <tr key={p.id}>
                    <td className='whitespace-nowrap text-muted-foreground'>
                      {fmtDate(p.payment_date)}
                    </td>
                    <td className='font-semibold'>
                      {p.conversions?.student_name ?? 'Applicant'}
                    </td>
                    <td className='text-right whitespace-nowrap'>
                      {Number.isFinite(Number(p.amount))
                        ? naira(Number(p.amount))
                        : '—'}
                    </td>
                    <td className='text-right font-bold whitespace-nowrap text-[#1f6b3a]'>
                      +{naira(p.commission_earned)}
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
