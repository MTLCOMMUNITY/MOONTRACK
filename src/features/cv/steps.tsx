import { type ReactNode, useState } from 'react'
import { IconCheck, IconPlus, IconX } from '@tabler/icons-react'
import { type Note, type StepId } from '@/lib/cv/checks'
import {
  GUIDES,
  guideFor,
  isTrack,
  retitle,
  summaryIdeas,
  titleFor,
} from '@/lib/cv/tracks'
import {
  type Cv,
  LIMITS,
  LINK_KINDS,
  type Level,
  blankCert,
  blankJob,
  blankLink,
  blankProject,
  blankSchool,
} from '@/lib/cv/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Field, LinkField, MonthPick, Rows } from './fields'

type StepProps = { cv: Cv; set: (patch: Partial<Cv>) => void; notes: Note[] }

export const STEPS: { id: StepId; title: string; intro: string }[] = [
  {
    id: 'about',
    title: 'About you',
    intro: 'How employers can reach you. No photo needed.',
  },
  {
    id: 'skills',
    title: 'Track and skills',
    intro: 'Pick your track, then tap the skills you can really use.',
  },
  {
    id: 'projects',
    title: 'Projects',
    intro:
      'This is your proof. Show what you made, not what your duties were. Practice projects count, just say so.',
  },
  {
    id: 'experience',
    title: 'Experience',
    intro:
      'Paid work, internships, volunteering or helping a small business. No experience yet? Skip this step.',
  },
  {
    id: 'education',
    title: 'Education',
    intro: 'School, university or a course. Certificates are optional.',
  },
  {
    id: 'links',
    title: 'Links',
    intro: 'Places where people can see your work.',
  },
  {
    id: 'summary',
    title: 'Short summary',
    intro: 'Two or three simple lines that go at the top of your CV.',
  },
]

function About({ cv, set }: StepProps) {
  return (
    <div className='grid gap-5 sm:grid-cols-2'>
      <Field
        label='Full name'
        example='Example: Adaeze Okafor'
        autoComplete='name'
        maxLength={120}
        value={cv.name}
        onChange={(name) => set({ name })}
      />
      <Field
        label='Email'
        example='Use a simple one, like adaezeokafor@gmail.com'
        type='text'
        inputMode='email'
        autoComplete='email'
        autoCapitalize='none'
        maxLength={160}
        value={cv.email}
        onChange={(email) => set({ email })}
      />
      <Field
        label='Phone'
        example='Example: +234 803 000 0000'
        type='tel'
        inputMode='tel'
        autoComplete='tel'
        maxLength={40}
        value={cv.phone}
        onChange={(phone) => set({ phone })}
      />
      <Field
        label='Location'
        example='City and country only, like Ibadan, Nigeria. No home address.'
        maxLength={80}
        value={cv.location}
        onChange={(location) => set({ location })}
      />
    </div>
  )
}

export const LEVELS: { id: Level; when: string }[] = [
  { id: 'aspiring', when: 'Still learning, or only practice projects so far.' },
  { id: 'junior', when: 'Finished your training and ready for a first role.' },
  {
    id: 'none',
    when: 'You have already done this work for a company or client.',
  },
]

/** Track, title and skills. The portfolio uses this same step. */
export function Skills({
  cv,
  set,
  on = 'CV',
}: Pick<StepProps, 'set'> & {
  cv: Cv
  on?: 'CV' | 'page'
}) {
  const [typed, setTyped] = useState('')
  const guide = guideFor(cv.track)
  const has = (s: string) =>
    cv.skills.some((x) => x.toLowerCase() === s.toLowerCase())
  const full = cv.skills.length >= LIMITS.skills
  function add(raw: string) {
    const next = [...cv.skills]
    for (const s of raw.split(',').map((x) => x.trim().slice(0, 40)))
      if (
        s &&
        next.length < LIMITS.skills &&
        !next.some((x) => x.toLowerCase() === s.toLowerCase())
      )
        next.push(s)
    set({ skills: next })
    setTyped('')
  }
  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-col gap-1.5 sm:max-w-sm'>
        <label htmlFor='cv-track' className='text-sm font-semibold'>
          Your track
        </label>
        <select
          id='cv-track'
          value={cv.track}
          onChange={(e) =>
            set(
              retitle(cv, {
                track: isTrack(e.target.value) ? e.target.value : '',
              })
            )
          }
          className='h-12 w-full rounded-2xl border border-input bg-white px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-gold md:text-sm'
        >
          <option value=''>Choose your track</option>
          {Object.entries(GUIDES).map(([id, g]) => (
            <option key={id} value={id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {guide && (
        <>
          <fieldset className='flex flex-col'>
            <legend className='mb-2 text-sm font-semibold'>
              Your title on the {on}
            </legend>
            <div className='grid gap-2 md:grid-cols-3'>
              {LEVELS.map((l) => (
                <label
                  key={l.id}
                  className={cn(
                    'flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-sm has-focus-visible:ring-2 has-focus-visible:ring-gold',
                    cv.level === l.id
                      ? 'border-gold bg-cream'
                      : 'bg-white hover:bg-muted'
                  )}
                >
                  <input
                    type='radio'
                    name='cv-level'
                    value={l.id}
                    checked={cv.level === l.id}
                    onChange={() => set(retitle(cv, { level: l.id }))}
                    className='mt-0.5 size-4 shrink-0 accent-[#9b7641]'
                  />
                  <span className='min-w-0'>
                    <b className='block'>
                      {titleFor({ track: cv.track, level: l.id })}
                    </b>
                    <span className='text-xs text-[#4a5060]'>{l.when}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className='flex flex-col gap-2'>
            <legend className='mb-2 text-sm font-semibold'>
              Tap the skills you have
            </legend>
            <div className='flex flex-wrap gap-2'>
              {guide.skills.map((s) => (
                <button
                  key={s}
                  type='button'
                  aria-pressed={has(s)}
                  disabled={!has(s) && full}
                  onClick={() =>
                    has(s)
                      ? set({
                          skills: cv.skills.filter(
                            (x) => x.toLowerCase() !== s.toLowerCase()
                          ),
                        })
                      : add(s)
                  }
                  className={cn(
                    'flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-50',
                    has(s)
                      ? 'border-gold bg-cream font-semibold'
                      : 'bg-white hover:bg-muted'
                  )}
                >
                  {has(s) ? <IconCheck size={16} /> : <IconPlus size={16} />}
                  {s}
                </button>
              ))}
            </div>
          </fieldset>

          <form
            className='flex flex-col gap-1.5 sm:max-w-sm'
            onSubmit={(e) => {
              e.preventDefault()
              add(typed)
            }}
          >
            <label htmlFor='cv-skill' className='text-sm font-semibold'>
              Add another skill
            </label>
            <div className='flex gap-2'>
              <Input
                id='cv-skill'
                value={typed}
                maxLength={120}
                enterKeyHint='done'
                onChange={(e) => setTyped(e.target.value)}
                onBlur={() => typed.trim() && add(typed)}
                className='h-12 rounded-2xl bg-white px-4 text-base md:text-sm'
              />
              <Button
                type='submit'
                variant='outline'
                className='h-12'
                disabled={!typed.trim() || full}
              >
                Add
              </Button>
            </div>
            <p className='text-xs text-muted-foreground'>
              Only add what you can explain if someone asks.
            </p>
          </form>

          {cv.skills.length > 0 && (
            <div className='flex flex-col gap-2'>
              <p className='text-sm font-semibold'>
                On your {on} ({cv.skills.length})
              </p>
              <ul className='flex flex-wrap gap-2'>
                {cv.skills.map((s) => (
                  <li
                    key={s}
                    className='flex items-center rounded-full bg-muted pl-3.5 text-sm font-medium'
                  >
                    <span className='max-w-56 truncate'>{s}</span>
                    <button
                      type='button'
                      aria-label={`Remove ${s}`}
                      onClick={() =>
                        set({ skills: cv.skills.filter((x) => x !== s) })
                      }
                      className='flex size-11 items-center justify-center rounded-full text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-gold'
                    >
                      <IconX size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export const AUDIENCES = [
  'Practice project',
  '100 Days Tech Challenge project',
  'A friend or family business',
]

function Projects({ cv, set, notes }: StepProps) {
  const eg = (guideFor(cv.track) ?? GUIDES['product-design']).project
  return (
    <Rows
      items={cv.projects}
      onChange={(projects) => set({ projects })}
      blank={blankProject}
      max={LIMITS.projects}
      noun='Project'
      addLabel={cv.projects.length ? 'Add another project' : 'Add a project'}
      title={(p) => p.title}
      notes={notes}
    >
      {(p, edit) => (
        <>
          <Field
            label='Project name'
            example={`Example: ${eg.title}`}
            maxLength={90}
            value={p.title}
            onChange={(title) => edit({ title })}
          />
          <Field
            label='What did you make?'
            example={`Example: ${eg.made}`}
            rows={4}
            maxLength={500}
            value={p.made}
            onChange={(made) => edit({ made })}
          />
          <div className='flex flex-col gap-2'>
            <Field
              label='Who was it for?'
              example='A real client, a shop, a class or just practice. Say the true one.'
              maxLength={90}
              value={p.audience}
              onChange={(audience) => edit({ audience })}
            />
            <div className='flex flex-wrap gap-1.5'>
              {AUDIENCES.map((a) => (
                <button
                  key={a}
                  type='button'
                  aria-pressed={p.audience === a}
                  onClick={() => edit({ audience: a })}
                  className={cn(
                    'min-h-10 rounded-full border px-3.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-gold',
                    p.audience === a
                      ? 'border-gold bg-cream'
                      : 'bg-white hover:bg-muted'
                  )}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          <Field
            label='What tools did you use?'
            example={`Example: ${eg.tools}`}
            maxLength={120}
            value={p.tools}
            onChange={(tools) => edit({ tools })}
          />
          <LinkField
            label='Link to see it'
            example={`Example: ${eg.link}`}
            value={p.link}
            onChange={(link) => edit({ link })}
          />
        </>
      )}
    </Rows>
  )
}

function Experience({ cv, set, notes }: StepProps) {
  const eg = (guideFor(cv.track) ?? GUIDES['product-design']).did
  return (
    <Rows
      items={cv.jobs}
      onChange={(jobs) => set({ jobs })}
      blank={blankJob}
      max={LIMITS.jobs}
      noun='Job'
      addLabel={cv.jobs.length ? 'Add another job' : 'Add experience'}
      title={(j) => [j.role, j.company].filter(Boolean).join(', ')}
      notes={notes}
    >
      {(j, edit) => (
        <>
          <div className='grid gap-4 sm:grid-cols-2'>
            <Field
              label='Your role'
              example='Example: Intern, Sales assistant, Freelance designer'
              maxLength={80}
              value={j.role}
              onChange={(role) => edit({ role })}
            />
            <Field
              label='Company or client'
              example='The real name. A small shop is fine.'
              maxLength={80}
              value={j.company}
              onChange={(company) => edit({ company })}
            />
            <MonthPick
              label='Started'
              value={j.start}
              onChange={(start) => edit({ start })}
            />
            <MonthPick
              label='Ended'
              value={j.current ? '' : j.end}
              disabled={j.current}
              onChange={(end) => edit({ end })}
            />
          </div>
          <label className='flex min-h-11 items-center gap-2.5 text-sm'>
            <Checkbox
              checked={j.current}
              onCheckedChange={(v) => edit({ current: !!v, end: '' })}
            />
            I still work here
          </label>
          <Field
            label='What did you do?'
            example={`Put each task on its own line. Example: ${eg}`}
            rows={4}
            maxLength={600}
            value={j.did}
            onChange={(did) => edit({ did })}
          />
        </>
      )}
    </Rows>
  )
}

function Education({ cv, set, notes }: StepProps) {
  return (
    <div className='flex flex-col gap-8'>
      <Rows
        items={cv.education}
        onChange={(education) => set({ education })}
        blank={blankSchool}
        max={LIMITS.education}
        noun='School'
        addLabel={
          cv.education.length ? 'Add another school' : 'Add a school or course'
        }
        title={(e) => e.school}
        notes={notes}
      >
        {(e, edit) => (
          <>
            <Field
              label='School'
              example='Example: University of Lagos'
              maxLength={100}
              value={e.school}
              onChange={(school) => edit({ school })}
            />
            <Field
              label='What you studied'
              example='Example: BSc Economics, or WAEC'
              maxLength={100}
              value={e.course}
              onChange={(course) => edit({ course })}
            />
            <Field
              label='Year'
              example='Example: 2024, or 2022 to now'
              maxLength={24}
              value={e.year}
              onChange={(year) => edit({ year })}
            />
          </>
        )}
      </Rows>
      <div className='flex flex-col gap-4'>
        <h2 className='text-lg font-bold'>
          Certifications{' '}
          <span className='text-sm font-normal text-muted-foreground'>
            (optional)
          </span>
        </h2>
        <Rows
          items={cv.certs}
          onChange={(certs) => set({ certs })}
          blank={blankCert}
          max={LIMITS.certs}
          noun='Certificate'
          addLabel={
            cv.certs.length ? 'Add another certificate' : 'Add a certificate'
          }
          title={(c) => c.name}
          notes={notes}
        >
          {(c, edit) => (
            <>
              <Field
                label='Certificate'
                example='Example: 100 Days Tech Challenge. Add it only if you have finished it.'
                maxLength={100}
                value={c.name}
                onChange={(name) => edit({ name })}
              />
              <div className='grid gap-4 sm:grid-cols-2'>
                <Field
                  label='Who gave it'
                  example='Example: MoonTech Life'
                  maxLength={80}
                  value={c.issuer}
                  onChange={(issuer) => edit({ issuer })}
                />
                <Field
                  label='Year'
                  example='Example: 2026'
                  maxLength={24}
                  value={c.year}
                  onChange={(year) => edit({ year })}
                />
              </div>
            </>
          )}
        </Rows>
      </div>
    </div>
  )
}

function Links({ cv, set, notes }: StepProps) {
  const next =
    LINK_KINDS.find((k) => !cv.links.some((l) => l.kind === k)) ?? 'Other'
  return (
    <Rows
      items={cv.links}
      onChange={(links) => set({ links })}
      blank={() => blankLink(next)}
      max={LIMITS.links}
      noun='Link'
      addLabel={cv.links.length ? 'Add another link' : 'Add a link'}
      title={(l) => l.kind}
      notes={notes}
    >
      {(l, edit) => (
        <>
          <div className='flex flex-col gap-1.5 sm:max-w-xs'>
            <label htmlFor={`kind-${l.id}`} className='text-sm font-semibold'>
              Type
            </label>
            <select
              id={`kind-${l.id}`}
              value={l.kind}
              onChange={(e) => edit({ kind: e.target.value })}
              className='h-12 rounded-2xl border border-input bg-white px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-gold md:text-sm'
            >
              {LINK_KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          <LinkField
            label='Link'
            example='Open it in your browser first, then copy the address. Example: linkedin.com/in/yourname'
            value={l.url}
            onChange={(url) => edit({ url })}
          />
        </>
      )}
    </Rows>
  )
}

function Summary({ cv, set }: StepProps) {
  const ideas = summaryIdeas(cv)
  const n = cv.summary.trim().length
  return (
    <div className='flex flex-col gap-6'>
      {ideas.length > 0 ? (
        <div className='flex flex-col gap-3'>
          <div>
            <h2 className='text-base font-bold'>Need a start?</h2>
            <p className='text-sm text-muted-foreground'>
              These use only what you typed. Pick one, then change it until
              every word is true for you.
            </p>
          </div>
          <div className='grid gap-3 md:grid-cols-2'>
            {ideas.map((idea) => (
              <button
                key={idea}
                type='button'
                onClick={() => set({ summary: idea })}
                aria-pressed={cv.summary === idea}
                className={cn(
                  'rounded-2xl border p-4 text-left text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-gold',
                  cv.summary === idea
                    ? 'border-gold bg-cream'
                    : 'bg-white hover:bg-muted'
                )}
              >
                {idea}
                <span className='mt-2 block font-semibold text-gold'>
                  {cv.summary === idea ? 'In use' : 'Use this'}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className='rounded-2xl bg-warm p-4 text-sm text-[#4a5060]'>
          Choose your track in step 2 and we can suggest a start.
        </p>
      )}
      <div className='flex flex-col gap-1.5'>
        <Field
          label='Your summary'
          example='Say what you do, what you use and what you have made. Write it the way you would say it.'
          rows={5}
          maxLength={700}
          value={cv.summary}
          onChange={(summary) => set({ summary })}
        />
        <p
          className={cn(
            'text-xs font-medium',
            n > 300 ? 'text-[#9b1c1c]' : 'text-muted-foreground'
          )}
        >
          {n} of about 300 letters
        </p>
      </div>
    </div>
  )
}

export function StepForm({ id, ...props }: StepProps & { id: StepId }) {
  const forms: [StepId, ReactNode][] = [
    ['about', <About key='a' {...props} />],
    ['skills', <Skills key='b' {...props} />],
    ['projects', <Projects key='c' {...props} />],
    ['experience', <Experience key='d' {...props} />],
    ['education', <Education key='e' {...props} />],
    ['links', <Links key='f' {...props} />],
    ['summary', <Summary key='g' {...props} />],
  ]
  return <>{forms.find(([k]) => k === id)?.[1]}</>
}
