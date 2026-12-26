import {
  clean,
  linkProblem,
  lines,
  monthName,
  tidyLink,
  webLink,
} from '@/lib/cv/text'
import { guideFor, titleFor } from '@/lib/cv/tracks'
import {
  type Cv,
  type Level,
  type ProofLink,
  blankLink,
  isEmptyRow,
  newId,
  readCv,
} from '@/lib/cv/types'
import { type PageDoc } from './render.js'

export type PfProject = {
  id: string
  title: string
  made: string
  audience: string
  changed: string
  tools: string
  link: string
  /** Where the picture is kept, or empty. */
  image: string
}
export type PfProof = {
  id: string
  what: string
  where: string
  when: string
  did: string
  link: string
}
/** The places a link can go, in the order they show on the page. */
export const PF_LINKS: {
  kind: string
  site?: RegExp
  user?: string
  eg: string
}[] = [
  {
    kind: 'LinkedIn',
    site: /(^|\.)(linkedin\.com|lnkd\.in)$/,
    user: 'https://www.linkedin.com/in/',
    eg: 'linkedin.com/in/adaezeokafor',
  },
  {
    kind: 'GitHub',
    site: /(^|\.)github\.(com|io)$/,
    user: 'https://github.com/',
    eg: 'github.com/adaeze',
  },
  {
    kind: 'Behance',
    site: /(^|\.)behance\.net$/,
    user: 'https://www.behance.net/',
    eg: 'behance.net/adaeze',
  },
  {
    kind: 'Facebook',
    site: /(^|\.)(facebook\.com|fb\.com|fb\.me)$/,
    user: 'https://www.facebook.com/',
    eg: 'facebook.com/adaeze',
  },
  {
    kind: 'Instagram',
    site: /(^|\.)instagram\.com$/,
    user: 'https://www.instagram.com/',
    eg: 'instagram.com/adaeze',
  },
  {
    kind: 'X',
    site: /(^|\.)(x|twitter)\.com$/,
    user: 'https://x.com/',
    eg: 'x.com/adaeze',
  },
  {
    kind: 'YouTube',
    site: /(^|\.)(youtube\.com|youtu\.be)$/,
    user: 'https://www.youtube.com/@',
    eg: 'youtube.com/@adaeze',
  },
  { kind: 'Portfolio', eg: 'adaeze.framer.website' },
  { kind: 'Other', eg: 'medium.com/@adaeze' },
]
const placeOf = (kind: string) => PF_LINKS.find((p) => p.kind === kind)

/** "@adaeze" in the Instagram box becomes a full link. Anything else is only tidied. */
export function tidySocial(kind: string, raw: string): string {
  const s = raw.trim()
  const at = placeOf(kind)
  const name = s.replace(/^@/, '')
  // "ada.obi" is a fine user name, but "instagram.com" or "ada.com" is a website.
  const user =
    /^[\w-]+(\.[\w-]+)*$/.test(name) &&
    (s.startsWith('@') || !name.includes('.'))
  return at?.user && user ? `${at.user}${name}` : tidyLink(s)
}

export function socialProblem(kind: string, raw: string): string | null {
  const problem = linkProblem(raw)
  const url = webLink(raw)
  if (problem || !url) return problem
  const at = placeOf(kind)
  const u = new URL(url)
  if (at?.site && !at.site.test(u.hostname))
    return `This is not a ${kind} link. It should look like ${at.eg}.`
  if (at?.site && u.pathname === '/' && !u.hostname.endsWith('github.io'))
    return `Add your own page to the end. It should look like ${at.eg}.`
  return null
}

/** "ada obi" becomes "Ada Obi". A name with any capital letter is left as they typed it. */
export const nameCase = (name: string) =>
  name === name.toLowerCase()
    ? name.replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
    : name

/** Joins the three small answers into one line. Empty until all three are there. */
export function buildLine(make: string, who: string, can: string): string {
  const tidy = (s: string, start: RegExp) =>
    clean(s)
      .replace(start, '')
      .replace(/[.,;!\s]+$/, '')
      .trim()
  const a = tidy(make, /^i\s+/i)
  const b = tidy(who, /^for\s+/i)
  const c = tidy(can, /^(so\s+)?(that\s+)?they\s+can\s+/i)
  const low = (s: string) =>
    /^[A-Z][a-z]/.test(s) ? s.slice(0, 1).toLowerCase() + s.slice(1) : s
  return a && b && c ? `I ${low(a)} for ${b}, so they can ${low(c)}.` : ''
}

export type PfLink = ProofLink & { show: boolean }
export type Pf = {
  name: string
  track: Cv['track']
  level: Level
  location: string
  /** The big line in the header: what they do and who it helps. */
  headline: string
  photo: string
  about: string
  skills: string[]
  projects: PfProject[]
  proof: PfProof[]
  email: string
  showEmail: boolean
  whatsapp: string
  showWhatsapp: boolean
  links: PfLink[]
}

export const PF_LIMITS = { projects: 8, proof: 6, links: 10 }

export const blankPfProject = (): PfProject => ({
  id: newId(),
  title: '',
  made: '',
  audience: '',
  changed: '',
  tools: '',
  link: '',
  image: '',
})
export const blankProof = (): PfProof => ({
  id: newId(),
  what: '',
  where: '',
  when: '',
  did: '',
  link: '',
})

/** The old automatic headline. The page now shows title and place by themselves, so it is dropped. */
export function autoHeadline(
  pf: Pick<Pf, 'track' | 'level' | 'location'>
): string {
  const title = titleFor(pf)
  const city = clean(pf.location).split(',')[0]?.trim()
  return title && city ? `${title} in ${city}` : title
}

const projectFrom = (p: Cv['projects'][number]): PfProject => ({
  ...blankPfProject(),
  title: p.title,
  made: p.made,
  audience: p.audience,
  tools: p.tools,
  link: p.link,
})
const proofFrom = (j: Cv['jobs'][number]): PfProof => ({
  ...blankProof(),
  what: j.role,
  where: j.company,
  when: [monthName(j.start), j.current ? 'now' : monthName(j.end)]
    .filter(Boolean)
    .join(' to '),
  did: j.did,
})
const linkFrom = (l: ProofLink): PfLink => ({ ...l, id: newId(), show: true })
export const blankPfLink = (kind: string): PfLink => ({
  ...blankLink(kind),
  show: true,
})

export const hasCv = (saved: unknown) => {
  const cv = readCv(saved ?? {})
  return cv.track !== '' || cv.projects.some((p) => !isEmptyRow(p))
}

/** The first portfolio, filled from the CV. Email and WhatsApp come across but stay hidden. */
export function pfFromCv(
  saved: unknown,
  account: { name?: string | null; email?: string | null }
): Pf {
  const cv = readCv(saved, account)
  return {
    name: nameCase(cv.name),
    track: cv.track,
    level: cv.level,
    location: cv.location,
    headline: '',
    photo: '',
    about: cv.summary,
    skills: cv.skills,
    projects: cv.projects.filter((p) => !isEmptyRow(p)).map(projectFrom),
    proof: cv.jobs.filter((j) => !isEmptyRow(j)).map(proofFrom),
    email: cv.email || (account.email ?? ''),
    showEmail: false,
    whatsapp: cv.phone,
    showWhatsapp: false,
    links: cv.links.filter((l) => l.url.trim()).map(linkFrom),
  }
}

const same = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * Brings in what is new in the CV. It fills empty boxes and adds missing projects, skills,
 * work and links. It never changes or removes anything already in the portfolio.
 */
export function addFromCv(pf: Pf, saved: unknown): { pf: Pf; added: number } {
  const cv = pfFromCv(saved, {})
  let added = 0
  const fill = (mine: string, theirs: string) => {
    if (mine.trim() || !theirs.trim()) return mine
    added++
    return theirs
  }
  const more = <T>(
    mine: T[],
    theirs: T[],
    max: number,
    match: (a: T, b: T) => boolean
  ) => {
    const fresh = theirs
      .filter((t) => !mine.some((m) => match(m, t)))
      .slice(0, Math.max(0, max - mine.length))
    added += fresh.length
    return [...mine, ...fresh]
  }
  const next: Pf = {
    ...pf,
    name: fill(pf.name, cv.name),
    track: pf.track || cv.track,
    location: fill(pf.location, cv.location),
    about: fill(pf.about, cv.about),
    email: fill(pf.email, cv.email),
    whatsapp: fill(pf.whatsapp, cv.whatsapp),
    skills: more(pf.skills, cv.skills, 15, same),
    projects: more(pf.projects, cv.projects, PF_LIMITS.projects, (a, b) =>
      same(a.title, b.title)
    ),
    proof: more(
      pf.proof,
      cv.proof,
      PF_LIMITS.proof,
      (a, b) => same(a.what, b.what) && same(a.where, b.where)
    ),
    links: more(pf.links, cv.links, PF_LIMITS.links, (a, b) =>
      same(webLink(a.url) ?? a.url, webLink(b.url) ?? b.url)
    ),
  }
  return { pf: next, added }
}

const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.slice(0, max) : ''

function rows<T extends { id: string }>(
  v: unknown,
  blank: () => T,
  max: number
): T[] {
  return (Array.isArray(v) ? v : []).slice(0, max).map((r) => {
    const src = Object.entries((r ?? {}) as Record<string, unknown>)
    return Object.fromEntries(
      Object.entries(blank()).map(([k, d]) => [
        k,
        text(src.find(([n]) => n === k)?.[1], 2000) || d,
      ])
    ) as T
  })
}

/** Opens a saved draft safely, even an old or incomplete one. */
export function readPf(saved: unknown): Pf {
  const s = (saved ?? {}) as Partial<Record<keyof Pf, unknown>>
  const hidden = (Array.isArray(s.links) ? s.links : []).flatMap((l, i) =>
    (l as Partial<PfLink> | null)?.show === false ? [i] : []
  )
  const pf: Pf = {
    name: text(s.name, 120),
    track: guideFor(text(s.track, 40)) ? (s.track as Pf['track']) : '',
    level: s.level === 'aspiring' || s.level === 'none' ? s.level : 'junior',
    location: text(s.location, 80),
    headline: text(s.headline, 150),
    photo: text(s.photo, 120),
    about: text(s.about, 700),
    skills: (Array.isArray(s.skills) ? s.skills : [])
      .map((x) => text(x, 40))
      .filter(Boolean)
      .slice(0, 15),
    projects: rows(s.projects, blankPfProject, PF_LIMITS.projects),
    proof: rows(s.proof, blankProof, PF_LIMITS.proof),
    email: text(s.email, 160),
    // Shown only when it was clearly switched on.
    showEmail: s.showEmail === true,
    whatsapp: text(s.whatsapp, 40),
    showWhatsapp: s.showWhatsapp === true,
    links: rows(s.links, blankLink, PF_LIMITS.links).map((l, i) => ({
      ...l,
      show: !hidden.includes(i),
    })),
  }
  return pf.headline === autoHeadline(pf) ? { ...pf, headline: '' } : pf
}

/** "0803 000 0000" becomes "2348030000000". Null when it cannot be a WhatsApp number. */
export function waNumber(raw: string): string | null {
  const typed = raw.trim()
  let n = typed.replace(/\D/g, '')
  if (typed.startsWith('00')) n = n.slice(2)
  else if (/^0[789][01]\d{8}$/.test(n)) n = `234${n.slice(1)}`
  else if (/^2340[789][01]\d{8}$/.test(n)) n = `234${n.slice(4)}`
  else if (/^[789][01]\d{8}$/.test(n)) n = `234${n}`
  return /^[1-9]\d{9,14}$/.test(n) ? n : null
}

/** True when a LinkedIn link that works will show on their page. */
export const showsLinkedIn = (pf: Pf) =>
  pf.links.some(
    (l) =>
      l.kind === 'LinkedIn' &&
      l.show &&
      !!l.url.trim() &&
      !socialProblem(l.kind, l.url)
  )

/** Exactly what goes on the public page: cleaned, without empty parts or hidden contact details. */
export function toPage(pf: Pf): PageDoc {
  const block = (s: string) => lines(s).join('\n')
  const wa = pf.showWhatsapp ? waNumber(pf.whatsapp) : null
  const email = pf.showEmail ? pf.email.trim() : ''
  const keep = <T extends object>(o: T) =>
    Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '')) as T
  return {
    name: clean(pf.name),
    title: titleFor(pf),
    headline: clean(pf.headline),
    location: clean(pf.location),
    about: block(pf.about),
    skills: pf.skills.map(clean).filter(Boolean),
    projects: pf.projects
      .filter((p) => clean(p.title))
      .map((p) =>
        keep({
          title: clean(p.title),
          made: block(p.made),
          audience: clean(p.audience),
          changed: clean(p.changed),
          tools: clean(p.tools),
          link: webLink(p.link) ?? '',
          image: p.image,
        })
      ),
    proof: pf.proof
      .filter((p) => clean(p.what))
      .map((p) =>
        keep({
          what: clean(p.what),
          where: clean(p.where),
          when: clean(p.when),
          did: block(p.did),
          link: webLink(p.link) ?? '',
        })
      ),
    links: PF_LINKS.flatMap(({ kind }) =>
      pf.links.flatMap((l) => {
        const url = l.kind === kind && l.show ? webLink(l.url) : ''
        return url ? [{ kind, url }] : []
      })
    ),
    ...(pf.photo ? { photo: pf.photo } : {}),
    ...(email ? { email } : {}),
    ...(wa ? { whatsapp: wa } : {}),
  }
}

/** True when the page online shows the same thing as the draft. The share picture is ignored. */
export function isLive(pf: Pf, published: unknown): boolean {
  const sorted = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sorted)
      : v && typeof v === 'object'
        ? Object.entries(v)
            .filter(([k]) => k !== 'share')
            .sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([k, x]) => [k, sorted(x)])
        : v
  return (
    !!published &&
    JSON.stringify(sorted(toPage(pf))) === JSON.stringify(sorted(published))
  )
}

/** "Olùwaṣẹ́gun Obi" becomes "oluwasegunobi", the end of their link. */
export const slugFor = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase()
    .slice(0, 30)
