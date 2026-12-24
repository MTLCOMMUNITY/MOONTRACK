import { useState } from 'react'
import { Link, useSearch } from '@tanstack/react-router'
import { usePastPrograms } from '@/hooks/use-past-programs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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

export function PastPrograms() {
  const { programs, loading } = usePastPrograms()
  const search = useSearch({ from: '/_authenticated/history/' })
  const [picked, setPicked] = useState<string | null>(search.program ?? null)
  const current =
    programs.find((p) => p.program === picked) ?? programs[0] ?? null

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Past programs'
          subtitle='Your results from programs you promoted before. These are closed and fully paid.'
        >
          <Link
            to='/dashboard'
            className='text-sm font-bold text-gold underline-offset-4 hover:underline'
          >
            Back to 100 Days Tech Challenge
          </Link>
        </PageHeading>

        {loading ? (
          <Skeleton className='h-72 w-full rounded-3xl' />
        ) : programs.length === 0 ? (
          <EmptyState
            title='No past programs'
            text='You only see this page if you promoted an earlier MTL program.'
          />
        ) : (
          current &&
          (() => {
            const p = current
            return (
              <div className='flex flex-col gap-5'>
                <div className='flex flex-wrap items-center gap-3'>
                  {programs.length > 1 ? (
                    <Select value={p.program} onValueChange={setPicked}>
                      <SelectTrigger
                        aria-label='Choose a program'
                        className='h-12 min-w-64 rounded-2xl border-input bg-white px-4 text-base font-bold'
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className='rounded-2xl'>
                        {programs.map((o) => (
                          <SelectItem
                            key={o.program}
                            value={o.program}
                            className='rounded-xl py-2.5'
                          >
                            {o.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <h2 className='text-2xl font-extrabold tracking-tight'>
                      {p.name}
                    </h2>
                  )}
                  <Pill tone='green'>Closed · all paid</Pill>
                  {programs.length > 1 && (
                    <span className='text-sm text-muted-foreground'>
                      {programs.length} past programs
                    </span>
                  )}
                </div>
                <section className='grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4'>
                  <StatTile
                    tone='sky'
                    label='Link clicks'
                    value={p.clicks.toLocaleString('en-NG')}
                  />
                  <StatTile
                    tone='grey'
                    label='Sign-ups'
                    value={p.signups.toLocaleString('en-NG')}
                  />
                  <StatTile
                    tone='peach'
                    label='Paid sign-ups'
                    value={p.paid.toLocaleString('en-NG')}
                  />
                  <StatTile
                    tone='cream'
                    label='You earned'
                    value={naira(p.earned)}
                  />
                </section>
                {p.people.length > 0 && (
                  <Panel title='People who signed up through you'>
                    <DataTable
                      head={[
                        { label: 'Name' },
                        { label: 'Date' },
                        { label: 'Status', align: 'right' },
                      ]}
                    >
                      {p.people.map((c) => (
                        <tr key={c.id}>
                          <td className='font-medium'>
                            {c.student_name || '—'}
                          </td>
                          <td className='text-muted-foreground'>
                            {fmtDate(c.registered_at)}
                          </td>
                          <td className='text-right'>
                            {c.payment_status === 'paid' ? (
                              <Pill tone='green'>Paid</Pill>
                            ) : (
                              <Pill tone='grey'>Did not pay</Pill>
                            )}
                          </td>
                        </tr>
                      ))}
                    </DataTable>
                  </Panel>
                )}
              </div>
            )
          })()
        )}
      </Main>
    </>
  )
}
