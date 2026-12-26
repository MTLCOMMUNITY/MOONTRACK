import { type ReactNode } from 'react'
import { GUIDES, guideFor, summaryIdeas } from '@/lib/cv/tracks'
import {
  type Cv,
  LINK_KINDS,
  blankJob,
  blankLink,
  readCv,
} from '@/lib/cv/types'
import { type PfNote, type PfStep } from '@/lib/portfolio/checks'
import {
  PF_LIMITS,
  type Pf,
  autoHeadline,
  blankPfProject,
  blankProof,
  patchHeader,
} from '@/lib/portfolio/types'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { Field, LinkField, Rows } from '@/features/cv/fields'
import { AUDIENCES, Skills } from '@/features/cv/steps'
import { PictureField } from './picture-field'

export type PfStepProps = {
  pf: Pf
  set: (patch: Partial<Pf>) => void
  notes: PfNote[]
  folder: string
  tidy: () => Promise<unknown>
}

export const PF_STEPS: { id: PfStep; title: string; intro: string }[] = [
  {
    id: 'you',
    title: 'About you',
    intro: 'This goes at the top of your page.',
  },
  {
    id: 'skills',
    title: 'Track and skills',
    intro: 'Pick your track and title, then the skills you can really use.',
  },
  {
    id: 'about',
    title: 'Headline and about',
    intro: 'What you do, in words you would use yourself.',
  },
  {
    id: 'projects',
    title: 'Projects',
    intro:
      'The most important part. Put your best project first and add a picture if you have one.',
  },
  {
    id: 'proof',
    title: 'Experience or practice',
    intro:
      'Work, internships, challenges or volunteering. Nothing yet? Skip this and the page will leave it out.',
  },
  {
    id: 'contact',
    title: 'Contact and links',
    intro:
      'Anyone with your link can open the page, so you choose what shows. Email and WhatsApp stay hidden until you switch them on.',
  },
]

function You({ pf, set, folder, tidy }: PfStepProps) {
  return (
    <div className='flex flex-col gap-5'>
      <div className='grid gap-5 sm:grid-cols-2'>
        <Field
          label='Name'
          example='Example: Adaeze Okafor'
          autoComplete='name'
          maxLength={120}
          value={pf.name}
          onChange={(name) => set({ name })}
        />
        <Field
          label='Location'
          example='City and country only, like Lagos, Nigeria'
          maxLength={80}
          value={pf.location}
          onChange={(location) => set(patchHeader(pf, { location }))}
        />
      </div>
      <PictureField
        label='Photo of you'
        hint='Not needed. If you add one, it shows small beside your name.'
        use='photo'
        value={pf.photo}
        folder={folder}
        beforeUpload={tidy}
        onChange={(photo) => set({ photo })}
      />
    </div>
  )
}

/** The CV's own step, fed from the portfolio. */
function TrackAndSkills({ pf, set }: PfStepProps) {
  const cv = {
    ...readCv({}),
    track: pf.track,
    level: pf.level,
    skills: pf.skills,
  }
  return (
    <Skills
      on='page'
      cv={cv}
      set={({ track, level, skills }) => {
        const header = {
          ...(track === undefined ? {} : { track }),
          ...(level === undefined ? {} : { level }),
        }
        set({
          ...(Object.keys(header).length ? patchHeader(pf, header) : {}),
          ...(skills ? { skills } : {}),
        })
      }}
    />
  )
}

function About({ pf, set }: PfStepProps) {
  const auto = autoHeadline(pf)
  const first = pf.proof.find((p) => p.what.trim() && p.where.trim())
  const ideas = summaryIdeas({
    ...readCv({}),
    track: pf.track,
    level: pf.level,
    location: pf.location,
    skills: pf.skills,
    projects: pf.projects as unknown as Cv['projects'],
    jobs: first
      ? [{ ...blankJob(), role: first.what, company: first.where }]
      : [],
  })
  const n = pf.about.trim().length
  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-col items-start gap-2'>
        <div className='w-full'>
          <Field
            label='Headline'
            example='Example: Junior Product Designer in Lagos'
            maxLength={100}
            value={pf.headline}
            onChange={(headline) => set({ headline })}
          />
        </div>
        {auto && pf.headline !== auto && (
          <button
            type='button'
            onClick={() => set({ headline: auto })}
            className='min-h-10 rounded-full border bg-white px-4 text-left text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-gold'
          >
            Use “{auto}”
          </button>
        )}
      </div>
      <div className='flex flex-col gap-1.5'>
        <Field
          label='Short about'
          example='Two or three simple lines. What do you make, and what do you use?'
          rows={5}
          maxLength={700}
          value={pf.about}
          onChange={(about) => set({ about })}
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
      {!pf.about.trim() && ideas.length > 0 && (
        <div className='flex flex-col gap-3'>
          <p className='text-sm text-muted-foreground'>
            Need a start? These use only what you typed. Pick one, then change
            it until every word is true for you.
          </p>
          <div className='grid gap-3 md:grid-cols-2'>
            {ideas.map((idea) => (
              <button
                key={idea}
                type='button'
                onClick={() => set({ about: idea })}
                className='rounded-2xl border bg-white p-4 text-left text-sm leading-relaxed outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-gold'
              >
                {idea}
                <span className='mt-2 block font-semibold text-gold'>
                  Use this
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Projects({ pf, set, notes, folder, tidy }: PfStepProps) {
  const eg = (guideFor(pf.track) ?? GUIDES['product-design']).project
  return (
    <Rows
      items={pf.projects}
      onChange={(projects) => set({ projects })}
      blank={blankPfProject}
      max={PF_LIMITS.projects}
      noun='Project'
      addLabel={pf.projects.length ? 'Add another project' : 'Add a project'}
      title={(p) => p.title}
      notes={notes}
      canMove
    >
      {(p, edit) => (
        <>
          <PictureField
            label='Picture'
            hint='A clear screenshot works best. Without one, the card shows the project name on a plain colour.'
            use='project'
            value={p.image}
            folder={folder}
            beforeUpload={tidy}
            onChange={(image) => edit({ image })}
          />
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
            label='What changed?'
            optional
            example='What got better, or what you learned. Example: The menu is now easy to use on a small phone. Never make up numbers.'
            rows={2}
            maxLength={260}
            value={p.changed}
            onChange={(changed) => edit({ changed })}
          />
          <Field
            label='What tools did you use?'
            example={`Example: ${eg.tools}`}
            maxLength={120}
            value={p.tools}
            onChange={(tools) => edit({ tools })}
          />
          <LinkField
            label='Link to see it'
            example={`This becomes the View project button. Example: ${eg.link}`}
            value={p.link}
            onChange={(link) => edit({ link })}
          />
        </>
      )}
    </Rows>
  )
}

function Proof({ pf, set, notes }: PfStepProps) {
  return (
    <Rows
      items={pf.proof}
      onChange={(proof) => set({ proof })}
      blank={blankProof}
      max={PF_LIMITS.proof}
      noun='Experience'
      addLabel={pf.proof.length ? 'Add another' : 'Add experience or practice'}
      title={(p) => p.what}
      notes={notes}
    >
      {(p, edit) => (
        <>
          <Field
            label='What was it?'
            example='Example: Design intern, or 30 day design challenge'
            maxLength={90}
            value={p.what}
            onChange={(what) => edit({ what })}
          />
          <div className='grid gap-4 sm:grid-cols-2'>
            <Field
              label='Where'
              optional
              example='The real company, school or group'
              maxLength={90}
              value={p.where}
              onChange={(where) => edit({ where })}
            />
            <Field
              label='When'
              optional
              example='Example: May 2026 to now'
              maxLength={40}
              value={p.when}
              onChange={(when) => edit({ when })}
            />
          </div>
          <Field
            label='What did you do?'
            optional
            example='One or two real things, each on its own line.'
            rows={3}
            maxLength={500}
            value={p.did}
            onChange={(did) => edit({ did })}
          />
          <LinkField
            label='Proof link (optional)'
            example='A certificate, a post or a page that shows it. Leave it empty if there is none.'
            value={p.link}
            onChange={(link) => edit({ link })}
          />
        </>
      )}
    </Rows>
  )
}

function Show({
  label,
  on,
  onChange,
}: {
  label: string
  on: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className='flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-semibold'>
      <span>
        {label}
        <span className='block text-xs font-normal text-muted-foreground'>
          {on ? 'Everyone with your link will see it.' : 'Hidden'}
        </span>
      </span>
      <Switch checked={on} onCheckedChange={onChange} aria-label={label} />
    </label>
  )
}

function Contact({ pf, set, notes }: PfStepProps) {
  const next =
    LINK_KINDS.find((k) => !pf.links.some((l) => l.kind === k)) ?? 'Other'
  return (
    <div className='flex flex-col gap-8'>
      <div className='grid gap-4 md:grid-cols-2'>
        <div className='flex flex-col gap-3 rounded-3xl border bg-white p-4 sm:p-5'>
          <Field
            label='Email'
            example='Example: adaezeokafor@gmail.com'
            type='text'
            inputMode='email'
            autoComplete='email'
            autoCapitalize='none'
            maxLength={160}
            value={pf.email}
            onChange={(email) => set({ email })}
          />
          <Show
            label='Show an email button'
            on={pf.showEmail}
            onChange={(showEmail) => set({ showEmail })}
          />
        </div>
        <div className='flex flex-col gap-3 rounded-3xl border bg-white p-4 sm:p-5'>
          <Field
            label='WhatsApp number'
            example='Example: +234 803 000 0000'
            type='tel'
            inputMode='tel'
            autoComplete='tel'
            maxLength={40}
            value={pf.whatsapp}
            onChange={(whatsapp) => set({ whatsapp })}
          />
          <Show
            label='Show a WhatsApp button'
            on={pf.showWhatsapp}
            onChange={(showWhatsapp) => set({ showWhatsapp })}
          />
        </div>
      </div>
      <div className='flex flex-col gap-4'>
        <div>
          <h2 className='text-lg font-bold'>Links</h2>
          <p className='text-sm text-muted-foreground'>
            These always show, because they are your proof.
          </p>
        </div>
        <Rows
          items={pf.links}
          onChange={(links) => set({ links })}
          blank={() => blankLink(next)}
          max={PF_LIMITS.links}
          noun='Link'
          addLabel={pf.links.length ? 'Add another link' : 'Add a link'}
          title={(l) => l.kind}
          notes={notes}
        >
          {(l, edit) => (
            <>
              <div className='flex flex-col gap-1.5 sm:max-w-xs'>
                <label
                  htmlFor={`kind-${l.id}`}
                  className='text-sm font-semibold'
                >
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
      </div>
    </div>
  )
}

export function PfStepForm({ id, ...props }: PfStepProps & { id: PfStep }) {
  const forms: [PfStep, ReactNode][] = [
    ['you', <You key='a' {...props} />],
    ['skills', <TrackAndSkills key='b' {...props} />],
    ['about', <About key='c' {...props} />],
    ['projects', <Projects key='d' {...props} />],
    ['proof', <Proof key='e' {...props} />],
    ['contact', <Contact key='f' {...props} />],
  ]
  return <>{forms.find(([k]) => k === id)?.[1]}</>
}
