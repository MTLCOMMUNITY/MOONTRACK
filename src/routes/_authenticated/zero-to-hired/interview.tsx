import { createFileRoute } from '@tanstack/react-router'
import { BuilderLoading } from '@/components/page-loading'
import { InterviewPrep } from '@/features/prep'

type Search = { id?: string; pitch?: string; track?: string; new?: true }
const id = (v: unknown) =>
  typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v) ? v : undefined

export const Route = createFileRoute('/_authenticated/zero-to-hired/interview')(
  {
    /** `id` opens a saved prep. `pitch` and `track` start one for a pitch or a tracked job. */
    validateSearch: (s: Record<string, unknown>): Search => ({
      id: id(s.id),
      pitch: id(s.pitch),
      track: id(s.track),
      new: s.new === true ? true : undefined,
    }),
    component: InterviewPrep,
    pendingComponent: () => (
      <BuilderLoading
        title='Interview prep'
        subtitle='Likely questions, with short points in your own words.'
        text='Getting your questions ready'
      />
    ),
    pendingMs: 0,
    pendingMinMs: 0,
  }
)
