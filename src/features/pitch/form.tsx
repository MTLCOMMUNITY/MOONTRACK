import { type ReactNode, useMemo } from 'react'
import { IconCheck } from '@tabler/icons-react'
import { type PitchNote } from '@/lib/pitch/checks'
import { isBroad } from '@/lib/pitch/needs'
import {
  ASKS,
  FOUND,
  type Me,
  NO_PROOF,
  type Pitch,
  type Proof,
  TONES,
  firstSentences,
} from '@/lib/pitch/types'
import {
  asked,
  bestProject,
  matchNeeds,
  suggestNeed,
  suggestNotice,
} from '@/lib/pitch/write'
import { cn } from '@/lib/utils'
import { Field, LinkField, Notes } from '@/features/cv/fields'

type Props = {
  pitch: Pitch
  me: Me
  set: (patch: Partial<Pitch>) => void
  /** They wrote their own "need" sentence, so we stop suggesting one. */
  ownNeed: boolean
  setOwnNeed: (v: boolean) => void
  /** The same, for what they noticed. */
  ownNotice: boolean
  setOwnNotice: (v: boolean) => void
  ownProof: boolean
  setOwnProof: (v: boolean) => void
  notes: PitchNote[]
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <fieldset className='flex min-w-0 flex-col gap-2'>
      <legend className='mb-2 text-sm font-semibold'>{label}</legend>
      <div className='flex flex-wrap gap-2'>
        {options.map((o) => (
          <button
            key={o.id}
            type='button'
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={cn(
              'min-h-11 rounded-full border px-4 text-left text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-gold',
              value === o.id
                ? 'border-gold bg-cream'
                : 'bg-white hover:bg-muted'
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Part({
  n,
  title,
  text,
  children,
}: {
  n: number
  title: string
  text?: string
  children: ReactNode
}) {
  return (
    <section className='flex flex-col gap-5 rounded-3xl border bg-white p-4 sm:p-6'>
      <div className='flex items-start gap-3'>
        <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-cream text-sm font-extrabold text-[#6b4e1f]'>
          {n}
        </span>
        <div className='min-w-0 pt-1'>
          <h2 className='text-lg leading-tight font-bold'>{title}</h2>
          {text && (
            <p className='mt-1 text-sm leading-relaxed text-muted-foreground'>
              {text}
            </p>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}

/** What they ask for, next to what this person can really show. */
function Matches({ pitch, me }: { pitch: Pitch; me: Me }) {
  const m = matchNeeds(pitch, me)
  const rows = [
    { label: 'Your project shows', list: m.shown, tone: 'text-[#1d6b3f]' },
    { label: 'In your skills only', list: m.skill, tone: 'text-[#6b4e1f]' },
    {
      label: 'Not in your work yet',
      list: m.missing.filter((x) => !isBroad(x)),
      tone: 'text-[#9b1c1c]',
    },
  ].filter((r) => r.list.length)
  if (!rows.length) return null
  return (
    <dl className='flex flex-col gap-2 rounded-2xl bg-warm p-4 text-sm'>
      {rows.map((r) => (
        <div key={r.label}>
          <dt className={cn('font-semibold', r.tone)}>{r.label}</dt>
          <dd className='leading-relaxed'>
            {r.list.map((x) => x.label).join(', ')}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function PitchForm({
  pitch,
  me,
  set,
  ownNeed,
  setOwnNeed,
  ownNotice,
  setOwnNotice,
  ownProof,
  setOwnProof,
  notes,
}: Props) {
  const best = useMemo(() => bestProject(asked(pitch), me), [pitch, me])
  const job = pitch.for === 'job'
  const at = (...where: PitchNote['at'][]) =>
    notes.filter((n) => where.includes(n.at))

  /** New requirements can change the best project and the opening line, until they choose their own. */
  function read(patch: Pick<Partial<Pitch>, 'asks' | 'role' | 'for'>) {
    const next = { ...pitch, ...patch }
    if (!ownProof) next.proof = bestProject(asked(next), me) ?? pitch.proof
    if (!ownNeed) next.need = suggestNeed(next, me)
    if (!ownNotice)
      next.notice = next.for === 'client' ? suggestNotice(next.asks) : ''
    set({
      ...patch,
      proof: next.proof,
      need: next.need,
      notice: next.notice,
    })
  }
  function choose(proof: Proof) {
    setOwnProof(true)
    const next = { ...pitch, proof, did: '' }
    set({
      proof,
      did: '',
      ...(ownNeed ? {} : { need: suggestNeed(next, me) }),
    })
  }

  const own = pitch.proof.from === 'own'
  // Real things they already wrote about this project or their work.
  const ideas = [
    pitch.proof.changed,
    ...firstSentences(pitch.proof.made).slice(1),
    ...me.did,
  ]
    .filter((x) => x.trim() && x.length <= 200 && !/example\s*:/i.test(x))
    .slice(0, 4)

  return (
    <div className='flex max-w-3xl flex-col gap-5'>
      <Part n={1} title='Who is it for?'>
        <Choice
          label='This is for'
          options={[
            { id: 'job', label: 'A job' },
            { id: 'client', label: 'A client' },
          ]}
          value={pitch.for}
          onChange={(v) => read({ for: v })}
        />
        <div className='grid gap-5 sm:grid-cols-2'>
          <Field
            label={job ? 'Role title' : 'What you would do for them'}
            example={
              job
                ? 'Example: Junior Product Designer'
                : 'A role, like Video editor or Website designer'
            }
            maxLength={90}
            value={pitch.role}
            onChange={(role) => read({ role })}
          />
          <Field
            label={job ? 'Company' : 'Client or business name'}
            example={job ? 'Example: Paystack' : 'Example: Lilian Hair'}
            maxLength={90}
            value={pitch.company}
            onChange={(company) => set({ company })}
          />
        </div>
        <Choice
          label='Where did you find it?'
          options={FOUND}
          value={pitch.found}
          onChange={(found) => set({ found })}
        />
        {pitch.found === 'referral' && (
          <Field
            label='Who told you?'
            example='Their name. Only if they are happy for you to use it.'
            maxLength={60}
            value={pitch.referrer}
            onChange={(referrer) => set({ referrer })}
          />
        )}
        <Notes notes={at('job')} />
      </Part>

      <Part
        n={2}
        title={job ? 'What do they want?' : 'What did you notice?'}
        text={
          job
            ? 'We read this to match it with your work. We never copy it into your pitch.'
            : 'This opens your pitch, so say one true thing you saw. It shows you looked before you wrote.'
        }
      >
        <Field
          label={
            job
              ? 'Paste the job post, or type what they need'
              : 'What did you see on their page?'
          }
          example={
            job
              ? 'Paste all of it if you can. The more you paste, the better the match.'
              : 'One real thing, in your own words. Example: Their menu prices are hard to read on a phone'
          }
          rows={6}
          maxLength={6000}
          value={pitch.asks}
          onChange={(asks) => read({ asks })}
        />
        <Matches pitch={pitch} me={me} />
        <Field
          label='I noticed…'
          optional={job}
          example={
            job
              ? 'One thing in the post that stood out to you. Example: you want to see how a designer thinks'
              : ownNotice || !pitch.notice
                ? 'This opens your pitch. Speak to them, like: your menu prices are hard to read on a phone'
                : 'This opens your pitch. We changed it to speak to them. Fix any word that sounds wrong.'
          }
          rows={2}
          maxLength={200}
          value={pitch.notice}
          onChange={(notice) => {
            setOwnNotice(notice.trim() !== '')
            set({ notice })
          }}
        />
        <div className='flex flex-col gap-1'>
          <Field
            label='They need someone who can…'
            example={
              ownNeed || !pitch.need
                ? 'Finish the sentence in your own words. Example: edit short videos'
                : 'We wrote this from what they ask for and what you can show. Change it if you like.'
            }
            rows={2}
            maxLength={160}
            value={pitch.need}
            onChange={(need) => {
              setOwnNeed(need.trim() !== '')
              set({ need })
            }}
          />
        </div>
        <Notes notes={at('need')} />
      </Part>

      <Part
        n={3}
        title='Your best proof'
        text='One project that is closest to this work. Practice projects count, and the pitch will say it was practice.'
      >
        <div
          role='group'
          aria-label='Choose a project'
          className='grid gap-2 sm:grid-cols-2'
        >
          {me.projects.map((p) => {
            const on = pitch.proof.from === p.from
            return (
              <button
                key={p.from}
                type='button'
                aria-pressed={on}
                onClick={() => choose(p)}
                className={cn(
                  'flex min-h-14 items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-gold',
                  on ? 'border-gold bg-cream' : 'bg-white hover:bg-muted'
                )}
              >
                <span className='min-w-0'>
                  <b className='block text-sm break-words'>{p.title}</b>
                  {best?.from === p.from && (
                    <span className='text-xs font-semibold text-[#1d6b3f]'>
                      Best match
                    </span>
                  )}
                </span>
                {on && <IconCheck size={18} className='shrink-0 text-gold' />}
              </button>
            )
          })}
          <button
            type='button'
            aria-pressed={own}
            onClick={() => choose({ ...NO_PROOF, from: 'own' })}
            className={cn(
              'min-h-14 rounded-2xl border border-dashed px-4 py-3 text-left text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-gold',
              own ? 'border-gold bg-cream' : 'bg-white hover:bg-muted'
            )}
          >
            Type another project
          </button>
        </div>
        {own && (
          <div className='flex flex-col gap-5'>
            <Field
              label='Project name'
              maxLength={90}
              value={pitch.proof.title}
              onChange={(title) => set({ proof: { ...pitch.proof, title } })}
            />
            <Field
              label='What did you make?'
              example='Start with what you did. Example: Built a website where people book a haircut.'
              rows={3}
              maxLength={600}
              value={pitch.proof.made}
              onChange={(made) => set({ proof: { ...pitch.proof, made } })}
            />
            <Field
              label='Who was it for?'
              example='A real client, a shop, or practice. Say the true one.'
              maxLength={90}
              value={pitch.proof.audience}
              onChange={(audience) =>
                set({ proof: { ...pitch.proof, audience } })
              }
            />
            <LinkField
              label='Link to it (optional)'
              example='Leave it empty if there is none.'
              value={pitch.proof.link}
              onChange={(link) => set({ proof: { ...pitch.proof, link } })}
            />
          </div>
        )}
        <Field
          label='One real thing you did that fits'
          optional
          example='Only something that really happened. Never make up a number.'
          rows={2}
          maxLength={260}
          value={pitch.did}
          onChange={(did) => set({ did })}
        />
        {!pitch.did.trim() && ideas.length > 0 && (
          <div className='-mt-2 flex flex-col gap-2'>
            <p className='text-xs text-muted-foreground'>
              From your CV and portfolio. Tap one to use it.
            </p>
            {ideas.map((x) => (
              <button
                key={x}
                type='button'
                onClick={() => set({ did: x })}
                className='min-h-11 rounded-2xl border bg-white px-4 py-2.5 text-left text-sm leading-relaxed outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-gold'
              >
                {x}
              </button>
            ))}
          </div>
        )}
        <Notes notes={at('proof')} />
      </Part>

      <Part n={4} title='Links and tone'>
        <div className='grid gap-5 sm:grid-cols-2'>
          <LinkField
            label='Portfolio link'
            example={
              me.portfolioLink
                ? 'Your published portfolio.'
                : 'Publish your portfolio to get one, or paste another page that shows your work.'
            }
            value={pitch.portfolioLink}
            onChange={(portfolioLink) => set({ portfolioLink })}
          />
          <LinkField
            label='CV link (optional)'
            example='If your CV is on Google Drive, paste the link here and let anyone with the link view it. If not, attach the PDF yourself.'
            value={pitch.cvLink}
            onChange={(cvLink) => set({ cvLink })}
          />
        </div>
        <Choice
          label='How should it sound?'
          options={TONES}
          value={pitch.tone}
          onChange={(tone) => set({ tone })}
        />
        <Choice
          label='Your small ask at the end'
          options={ASKS}
          value={pitch.ask}
          onChange={(ask) => set({ ask })}
        />
        <Notes notes={at('links')} />
      </Part>
    </div>
  )
}
