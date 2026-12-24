import { usePastPrograms } from '@/hooks/use-past-programs'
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
  naira,
} from '@/components/mt'

export function AdminPastPrograms() {
  const { programs, loading } = usePastPrograms()
  const groups = new Map<string, typeof programs>()
  for (const p of programs)
    groups.set(p.name, [...(groups.get(p.name) ?? []), p])

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Past programs'
          subtitle='Closed programs, kept for reference. They do not count towards current earnings or payouts.'
        />
        {loading ? (
          <Skeleton className='h-72 w-full rounded-3xl' />
        ) : groups.size === 0 ? (
          <EmptyState title='No past programs yet' />
        ) : (
          [...groups.entries()].map(([name, rows]) => {
            const sum = (k: 'clicks' | 'signups' | 'paid' | 'earned') =>
              rows.reduce((t, r) => t + r[k], 0)
            return (
              <div key={name} className='flex flex-col gap-5'>
                <div className='flex flex-wrap items-center gap-3'>
                  <h2 className='text-2xl font-extrabold tracking-tight'>
                    {name}
                  </h2>
                  <Pill tone='green'>Closed · all paid</Pill>
                </div>
                <section className='grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4'>
                  <StatTile
                    tone='sky'
                    label='Link clicks'
                    value={sum('clicks').toLocaleString('en-NG')}
                  />
                  <StatTile
                    tone='grey'
                    label='Sign-ups'
                    value={sum('signups').toLocaleString('en-NG')}
                  />
                  <StatTile
                    tone='peach'
                    label='Paid sign-ups'
                    value={sum('paid').toLocaleString('en-NG')}
                  />
                  <StatTile
                    tone='cream'
                    label='Commission earned'
                    value={naira(sum('earned'))}
                  />
                </section>
                <Panel title='By influencer'>
                  <DataTable
                    head={[
                      { label: 'Influencer' },
                      { label: 'Clicks', align: 'right' },
                      { label: 'Sign-ups', align: 'right' },
                      { label: 'Paid', align: 'right' },
                      { label: 'Earned', align: 'right' },
                    ]}
                  >
                    {rows.map((r) => (
                      <tr key={r.influencerId}>
                        <td className='font-medium'>
                          {r.influencerName || '—'}
                        </td>
                        <td className='text-right'>
                          {r.clicks.toLocaleString('en-NG')}
                        </td>
                        <td className='text-right'>{r.signups}</td>
                        <td className='text-right'>{r.paid}</td>
                        <td className='text-right font-semibold'>
                          {naira(r.earned)}
                        </td>
                      </tr>
                    ))}
                  </DataTable>
                </Panel>
              </div>
            )
          })
        )}
      </Main>
    </>
  )
}
