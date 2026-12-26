import { type ReactNode, useState } from 'react'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { GUIDES, guideFor, summaryIdeas } from '@/lib/cv/tracks'
import { type Cv, type Track, blankJob, readCv } from '@/lib/cv/types'
import { type PfNote, type PfStep } from '@/lib/portfolio/checks'
import {
  PF_LIMITS,
  PF_LINKS,
  type Pf,
  type PfLink,
  blankPfLink,
  blankPfProject,
  blankProof,
  buildLine,
  nameCase,
  socialProblem,
  tidySocial,
} from '@/lib/portfolio/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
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
    title: 'About',
    intro:
      'One strong line, then a short paragraph. An employer should understand you in 5 seconds.',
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
    title: 'Contact',
    intro:
      'You choose what shows. LinkedIn and email come first, because employers use them most. Everyone with your link can see what you switch on.',
  },
]

function You({ pf, set, folder, tidy }: PfStepProps) {
  const [fixed, setFixed] = useState(false)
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
          onLeave={() => {
            // Once only, so someone who really wants small letters can have them.
            const name = nameCase(pf.name)
            if (fixed || name === pf.name) return
            setFixed(true)
            set({ name })
          }}
        />
        <Field
          label='Location'
          example='City and country only, like Lagos, Nigeria'
          maxLength={80}
          value={pf.location}
          onChange={(location) => set({ location })}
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
      set={({ track, level, skills }) =>
        set({
          ...(track === undefined ? {} : { track }),
          ...(level === undefined ? {} : { level }),
          ...(skills ? { skills } : {}),
        })
      }
    />
  )
}

/** Examples for each track, so nobody starts from an empty box. */
const EXAMPLES: Record<Track, [line: string, about: string]> = {
  'product-design': [
    'I design simple phone screens that help small shops sell online.',
    'I sketch first, then test with real people. Three friends tried my food app, and I moved the pay button after watching them.',
  ],
  'web-development': [
    'I build fast websites that help small businesses get found.',
    'I start with the phone view and keep pages light. My bakery website is live, and you can read the code on GitHub.',
  ],
  'data-analysis': [
    'I turn messy sales sheets into charts small teams can use.',
    'I check the numbers before I draw anything. My sales report shows the chart, the data and how I cleaned it.',
  ],
  cybersecurity: [
    'I help small offices keep their accounts and staff safe online.',
    'I explain risks in plain words. I wrote a one page guide on spotting fake emails, and it is in my projects.',
  ],
  'digital-marketing': [
    'I plan posts that help small brands get more messages.',
    'I read the comments before I write. My project shows 12 posts I planned, with the captions I wrote.',
  ],
  'ai-automation': [
    'I connect apps so small teams stop copying and pasting.',
    'I ask what people repeat every day, then fix that first. My order form project has a short video that shows it working.',
  ],
  'video-editing': [
    'I edit short videos that help coaches keep people watching.',
    'I cut the slow parts first, then add captions. You can watch 3 of my edits in my projects.',
  ],
}

/** Three small blanks that become one strong line. */
function LineHelper({ onChange }: { onChange: (line: string) => void }) {
  const [parts, setParts] = useState({ make: '', who: '', can: '' })
  const put = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch }
    setParts(next)
    const line = buildLine(next.make, next.who, next.can)
    if (line) onChange(line)
  }
  return (
    <div className='flex flex-col gap-4 rounded-3xl border bg-white p-4 sm:p-5'>
      <p className='text-sm font-semibold'>
        Fill these three and we write the line for you
      </p>
      <Field
        label='I …'
        example='What you do. Example: design simple phone screens'
        maxLength={42}
        value={parts.make}
        onChange={(make) => put({ make })}
      />
      <Field
        label='for …'
        example='Who you do it for. Example: small shops'
        maxLength={32}
        value={parts.who}
        onChange={(who) => put({ who })}
      />
      <Field
        label='so they can …'
        example='What it helps them do. Example: sell online'
        maxLength={38}
        value={parts.can}
        onChange={(can) => put({ can })}
      />
    </div>
  )
}

function About({ pf, set }: PfStepProps) {
  const [help, setHelp] = useState(!pf.headline.trim())
  const [line, short] =
    Object.entries(EXAMPLES).find(([k]) => k === pf.track)?.[1] ??
    EXAMPLES['product-design']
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
  }).slice(0, 2)
  const n = pf.about.trim().length
  return (
    <div className='flex flex-col gap-7'>
      {help && <LineHelper onChange={(headline) => set({ headline })} />}
      <div className='flex flex-col items-start gap-1'>
        <div className='w-full'>
          <Field
            label='Your main line'
            example={`Say what you do and who it helps. It shows big under your name. Example: ${line}`}
            rows={2}
            maxLength={140}
            value={pf.headline}
            onChange={(headline) => set({ headline })}
          />
        </div>
        {!help && (
          <button
            type='button'
            onClick={() => setHelp(true)}
            className='min-h-11 text-sm font-semibold text-gold underline-offset-4 hover:underline'
          >
            Help me write it
          </button>
        )}
      </div>
      <div className='flex flex-col gap-1.5'>
        <Field
          label='Short paragraph about you'
          example={`Two or three short lines: how you work, and one real thing people can check. Example: ${short}`}
          rows={4}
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
        {!pf.about.trim() && ideas.length > 0 && (
          <div className='mt-2 grid gap-3 md:grid-cols-2'>
            {ideas.map((idea) => (
              <button
                key={idea}
                type='button'
                onClick={() => set({ about: idea })}
                className='rounded-2xl border bg-white p-4 text-left text-sm leading-relaxed outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-gold'
              >
                {idea}
                <span className='mt-2 block font-semibold text-gold'>
                  Start with this
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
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
            hint='A phone screenshot is fine. We show the whole screen.'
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
            label='Link to see it (optional)'
            example={`Adds a View project button. No link? Leave it empty and the button stays off. Example: ${eg.link}`}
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

const box = 'flex flex-col gap-3 rounded-3xl border bg-white p-4 sm:p-5'

/** One place, such as LinkedIn: the link, and whether it shows. */
function LinkCard({
  link,
  eg,
  onChange,
  onRemove,
}: {
  link: PfLink
  eg: string
  onChange: (patch: Partial<PfLink>) => void
  onRemove?: () => void
}) {
  const [left, setLeft] = useState(link.url !== '')
  const site = !PF_LINKS.find((p) => p.kind === link.kind)?.site
  const name = site
    ? link.kind === 'Portfolio'
      ? 'Another website'
      : 'Other link'
    : link.kind
  return (
    <div className={box}>
      <div className='flex items-start gap-2'>
        <div className='min-w-0 flex-1'>
          <Field
            label={name}
            example={`Example: ${eg}`}
            type='text'
            inputMode='url'
            autoComplete='off'
            autoCapitalize='none'
            maxLength={300}
            value={link.url}
            error={
              left && link.show ? socialProblem(link.kind, link.url) : null
            }
            onChange={(url) => onChange({ url })}
            onLeave={() => {
              setLeft(true)
              const url = tidySocial(link.kind, link.url)
              if (url !== link.url) onChange({ url })
            }}
          />
        </div>
        {onRemove && (
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='mt-6 -mr-2 size-11 text-muted-foreground'
            aria-label={`Remove ${name}`}
            onClick={onRemove}
          >
            <IconTrash />
          </Button>
        )}
      </div>
      {link.url.trim() && (
        <Show
          label={`Show ${name}`}
          on={link.show}
          onChange={(show) => onChange({ show })}
        />
      )}
    </div>
  )
}

function Contact({ pf, set }: PfStepProps) {
  // LinkedIn always has a box. It joins the list once they type in it.
  const [spare] = useState(() => blankPfLink('LinkedIn'))
  const linkedin = pf.links.find((l) => l.kind === 'LinkedIn') ?? spare
  const others = pf.links.filter((l) => l.id !== linkedin.id)
  const edit = (id: string, patch: Partial<PfLink>) =>
    set({
      links: pf.links.some((l) => l.id === id)
        ? pf.links.map((l) => (l.id === id ? { ...l, ...patch } : l))
        : [{ ...spare, ...patch }, ...pf.links],
    })
  const egFor = (kind: string) =>
    PF_LINKS.find((p) => p.kind === kind)?.eg ?? ''
  const free = PF_LINKS.filter(
    (p) =>
      p.kind !== 'LinkedIn' &&
      (p.kind === 'Other' || !others.some((l) => l.kind === p.kind))
  )
  return (
    <div className='flex flex-col gap-8'>
      <section className='flex flex-col gap-4'>
        <h2 className='text-lg font-bold'>Main contact</h2>
        <div className='grid items-start gap-4 md:grid-cols-2'>
          <LinkCard
            key={linkedin.id}
            link={linkedin}
            eg={egFor('LinkedIn')}
            onChange={(patch) => edit(linkedin.id, patch)}
          />
          <div className={box}>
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
              label='Show email'
              on={pf.showEmail}
              onChange={(showEmail) => set({ showEmail })}
            />
          </div>
        </div>
      </section>
      <section className='flex flex-col gap-4'>
        <div>
          <h2 className='text-lg font-bold'>
            Other places{' '}
            <span className='font-normal text-muted-foreground'>
              (optional)
            </span>
          </h2>
          <p className='text-sm text-muted-foreground'>
            Add only pages that show your work.
          </p>
        </div>
        {others.length > 0 && (
          <div className='grid items-start gap-4 md:grid-cols-2'>
            {others.map((l) => (
              <LinkCard
                key={l.id}
                link={l}
                eg={egFor(l.kind)}
                onChange={(patch) => edit(l.id, patch)}
                onRemove={() =>
                  set({ links: pf.links.filter((x) => x.id !== l.id) })
                }
              />
            ))}
          </div>
        )}
        {pf.links.length < PF_LIMITS.links && (
          <div className='flex flex-wrap gap-2'>
            {free.map((p) => (
              <button
                key={p.kind}
                type='button'
                aria-label={`Add ${p.kind}`}
                onClick={() =>
                  set({ links: [...pf.links, blankPfLink(p.kind)] })
                }
                className='flex min-h-11 items-center gap-1.5 rounded-full border bg-white px-4 text-sm font-semibold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-gold'
              >
                <IconPlus size={16} />
                {p.kind === 'Portfolio' ? 'Another website' : p.kind}
              </button>
            ))}
          </div>
        )}
      </section>
      <section className='flex flex-col gap-4'>
        <div>
          <h2 className='text-lg font-bold'>
            WhatsApp{' '}
            <span className='font-normal text-muted-foreground'>
              (optional)
            </span>
          </h2>
          <p className='text-sm text-muted-foreground'>
            Most employers use LinkedIn or email. Your number stays hidden
            unless you switch it on.
          </p>
        </div>
        <div className={cn(box, 'md:max-w-md')}>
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
            label='Show WhatsApp'
            on={pf.showWhatsapp}
            onChange={(showWhatsapp) => set({ showWhatsapp })}
          />
        </div>
      </section>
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
