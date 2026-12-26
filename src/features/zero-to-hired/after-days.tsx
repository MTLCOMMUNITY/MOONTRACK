import { type ZthStatus } from '@/lib/zero-to-hired'
import { Panel } from '@/components/mt'

/** What happens after the 60 days, in the same words everywhere. */
export function AfterDays({ state }: { state: ZthStatus['state'] }) {
  const ended = state === 'ended'
  const parts = [
    {
      title: ended ? 'What has ended' : 'What ends',
      text: ended
        ? 'New jobs and platforms. Your list is from your last day and no longer updates, so check a job is still open before you apply.'
        : 'New jobs and platforms stop coming in. Your list stays as it was on your last day.',
    },
    {
      title: 'What you keep',
      text: 'Your tracker and everything you made here: your CV, your portfolio page and its link, your pitches and your interview prep. You can still edit them.',
    },
    {
      title: 'Renewal',
      text: 'This is a one time reward. It does not renew, there is nothing to cancel, and you will never be charged for it.',
    },
  ]
  return (
    <Panel title={ended ? 'Your 60 days have ended' : 'After your 60 days'}>
      <dl className='grid gap-3 md:grid-cols-3'>
        {parts.map((p) => (
          <div
            key={p.title}
            className='flex flex-col gap-1.5 rounded-2xl bg-warm p-5'
          >
            <dt className='text-base font-bold'>{p.title}</dt>
            <dd className='text-sm leading-relaxed text-[#4a5060]'>{p.text}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}
