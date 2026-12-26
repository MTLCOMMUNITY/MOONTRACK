import { clean, webLink } from '@/lib/cv/text'
import { guideFor, titleFor } from '@/lib/cv/tracks'
import { isEmptyRow, readCv } from '@/lib/cv/types'
import { readPf } from '@/lib/portfolio/types'

export type For = 'job' | 'client'
export type Found = 'job_place' | 'linkedin' | 'dm' | 'email' | 'referral'
export type Tone = 'confident' | 'simple' | 'friendly'
export type Ask = 'call' | 'send' | 'follow'

export const FOUND: { id: Found; label: string }[] = [
  { id: 'job_place', label: 'Job place' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'dm', label: 'DM' },
  { id: 'email', label: 'Email' },
  { id: 'referral', label: 'Someone told me' },
]
export const TONES: { id: Tone; label: string }[] = [
  { id: 'simple', label: 'Simple' },
  { id: 'confident', label: 'Confident' },
  { id: 'friendly', label: 'Friendly' },
]
export const ASKS: { id: Ask; label: string }[] = [
  { id: 'call', label: 'Are you open to a short call?' },
  { id: 'send', label: 'Can I send more of my work?' },
  { id: 'follow', label: 'When should I follow up?' },
]

export type Proof = {
  /** Which saved project it came from, "own" for a new one, or empty. */
  from: string
  title: string
  made: string
  audience: string
  tools: string
  link: string
  changed: string
}
export const NO_PROOF: Proof = {
  from: '',
  title: '',
  made: '',
  audience: '',
  tools: '',
  link: '',
  changed: '',
}

export const KINDS = [
  'application',
  'dm',
  'email',
  'followup',
  'intro',
] as const
export type Kind = (typeof KINDS)[number]
export type Texts = Record<Kind | 'subject', string>

export type Pitch = {
  for: For
  role: string
  company: string
  found: Found
  referrer: string
  /** The job description or main requirements, as pasted. Never copied into a pitch. */
  asks: string
  /** Finishes "I noticed": one real thing they saw. The best opening line there is. */
  notice: string
  /** Finishes "They need someone who can". */
  need: string
  proof: Proof
  /** One real thing they did that fits. */
  did: string
  tone: Tone
  ask: Ask
  portfolioLink: string
  cvLink: string
  /** The finished messages, with any change they made. Null until written. */
  texts: Texts | null
}

/** What we already know about them, from the CV and the portfolio. */
export type Me = {
  name: string
  title: string
  city: string
  skills: string[]
  projects: Proof[]
  /** Real things they wrote about their work, to pick from. */
  did: string[]
  portfolioLink: string
  cvLink: string
}

export type SavedPitch = {
  name: string | null
  email: string | null
  cv: unknown
  portfolio: unknown
  slug: string | null
  cv_link: string | null
  pitch: {
    id: string
    data: unknown
    tracker_id: string | null
    status: string | null
  } | null
}

export const firstSentences = (text: string) =>
  text
    .split(/\n|(?<=[.!?])\s+/)
    .map(clean)
    .filter(Boolean)

/** Joins the CV and the portfolio. The portfolio wins, because it is newer. */
export function meFrom(s: SavedPitch, origin: string): Me {
  const cv = readCv(s.cv, s)
  const pf = readPf(s.portfolio)
  const base = guideFor(pf.track) ? pf : cv
  const seen = new Set<string>()
  const once = (t: string) => {
    const k = clean(t).toLowerCase()
    if (!k || seen.has(k)) return false
    seen.add(k)
    return true
  }
  const projects = [
    ...pf.projects.filter((p) => !isEmptyRow(p)),
    ...cv.projects
      .filter((p) => !isEmptyRow(p))
      .map((p) => ({ ...p, changed: '' })),
  ]
    .filter((p) => once(p.title))
    .map((p) => ({
      from: clean(p.title).toLowerCase(),
      title: p.title,
      made: p.made,
      audience: p.audience,
      tools: p.tools,
      link: p.link,
      changed: p.changed,
    }))
  seen.clear()
  const skills = [...pf.skills, ...cv.skills].filter(once)
  seen.clear()
  const did = [
    ...pf.proof.flatMap((p) => firstSentences(p.did)),
    ...cv.jobs.flatMap((j) => firstSentences(j.did)),
  ].filter(once)
  return {
    name: clean(pf.name || cv.name || (s.name ?? '')),
    title: titleFor(base),
    city:
      clean(pf.location || cv.location)
        .split(',')[0]
        ?.trim() ?? '',
    skills: skills.map(clean),
    projects,
    did,
    portfolioLink: s.slug ? `${origin}/p/${s.slug}` : '',
    cvLink: s.cv_link ?? '',
  }
}

export const blankPitch = (me: Me): Pitch => ({
  for: 'job',
  role: '',
  company: '',
  found: 'job_place',
  referrer: '',
  asks: '',
  notice: '',
  need: '',
  proof: NO_PROOF,
  did: '',
  tone: 'simple',
  ask: 'call',
  portfolioLink: me.portfolioLink,
  cvLink: me.cvLink,
  texts: null,
})

const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.slice(0, max) : ''
const pick = <T extends string>(v: unknown, from: { id: T }[], d: T): T =>
  from.find((x) => x.id === v)?.id ?? d

/** Opens a saved pitch safely, even an old or incomplete one. */
export function readPitch(saved: unknown): Pitch {
  const s = (saved ?? {}) as Partial<Record<keyof Pitch, unknown>>
  const p = (s.proof ?? {}) as Partial<Record<keyof Proof, unknown>>
  const t = s.texts as Partial<Record<keyof Texts, unknown>> | null | undefined
  return {
    for: s.for === 'client' ? 'client' : 'job',
    role: text(s.role, 90),
    company: text(s.company, 90),
    found: pick(s.found, FOUND, 'job_place'),
    referrer: text(s.referrer, 60),
    asks: text(s.asks, 6000),
    notice: text(s.notice, 200),
    need: text(s.need, 160),
    proof: {
      from: text(p.from, 120),
      title: text(p.title, 90),
      made: text(p.made, 600),
      audience: text(p.audience, 90),
      tools: text(p.tools, 120),
      link: text(p.link, 300),
      changed: text(p.changed, 260),
    },
    did: text(s.did, 260),
    tone: pick(s.tone, TONES, 'simple'),
    ask: pick(s.ask, ASKS, 'call'),
    portfolioLink: text(s.portfolioLink, 300),
    cvLink: text(s.cvLink, 300),
    texts: t
      ? {
          application: text(t.application, 4000),
          dm: text(t.dm, 4000),
          email: text(t.email, 4000),
          followup: text(t.followup, 4000),
          intro: text(t.intro, 4000),
          subject: text(t.subject, 200),
        }
      : null,
  }
}

export const goodLink = (raw: string) => webLink(raw) ?? ''
