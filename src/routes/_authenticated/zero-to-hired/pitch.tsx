import { createFileRoute } from '@tanstack/react-router'
import { BuilderLoading } from '@/components/page-loading'
import { PitchBuilder } from '@/features/pitch'

type Search = {
  id?: string
  job?: string
  track?: string
  show?: 'followup' | 'thanks'
  new?: true
}
const id = (v: unknown) =>
  typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v) ? v : undefined

export const Route = createFileRoute('/_authenticated/zero-to-hired/pitch')({
  /** `id` opens a saved pitch, `job` and `track` start one from the list or the tracker. */
  validateSearch: (s: Record<string, unknown>): Search => ({
    id: id(s.id),
    job: id(s.job),
    track: id(s.track),
    show: s.show === 'followup' || s.show === 'thanks' ? s.show : undefined,
    new: s.new === true ? true : undefined,
  }),
  component: PitchBuilder,
  pendingComponent: () => (
    <BuilderLoading
      title='My pitches'
      subtitle='Short messages made from your own work. You copy and send them yourself.'
      text='Getting your work ready'
    />
  ),
  pendingMs: 0,
  pendingMinMs: 0,
})
