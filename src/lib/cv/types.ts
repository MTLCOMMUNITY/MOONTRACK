export type Track =
  | 'product-design'
  | 'web-development'
  | 'data-analysis'
  | 'cybersecurity'
  | 'digital-marketing'
  | 'ai-automation'
  | 'video-editing'

/** What goes before the track title, so nobody claims more than they have done. */
export type Level = 'aspiring' | 'junior' | 'none'

export type Project = {
  id: string
  title: string
  made: string
  audience: string
  tools: string
  link: string
}
/** Months are kept as "2026-03". An empty end with `current` means they still do it. */
export type Job = {
  id: string
  role: string
  company: string
  start: string
  end: string
  current: boolean
  did: string
}
export type School = {
  id: string
  school: string
  course: string
  year: string
}
export type Cert = { id: string; name: string; issuer: string; year: string }
export type ProofLink = { id: string; kind: string; url: string }

export type Cv = {
  name: string
  email: string
  phone: string
  location: string
  track: Track | ''
  level: Level
  skills: string[]
  projects: Project[]
  jobs: Job[]
  education: School[]
  certs: Cert[]
  links: ProofLink[]
  summary: string
}

export const LIMITS = {
  skills: 15,
  projects: 5,
  jobs: 5,
  education: 3,
  certs: 6,
  links: 5,
}

export const LINK_KINDS = [
  'Portfolio',
  'LinkedIn',
  'GitHub',
  'Behance',
  'YouTube',
  'Other',
]

export const newId = () => Math.random().toString(36).slice(2, 10)

export const blankProject = (): Project => ({
  id: newId(),
  title: '',
  made: '',
  audience: '',
  tools: '',
  link: '',
})
export const blankJob = (): Job => ({
  id: newId(),
  role: '',
  company: '',
  start: '',
  end: '',
  current: false,
  did: '',
})
export const blankSchool = (): School => ({
  id: newId(),
  school: '',
  course: '',
  year: '',
})
export const blankCert = (): Cert => ({
  id: newId(),
  name: '',
  issuer: '',
  year: '',
})
export const blankLink = (kind = 'Portfolio'): ProofLink => ({
  id: newId(),
  kind,
  url: '',
})

const text = (v: unknown, max = 2000) =>
  typeof v === 'string' ? v.slice(0, max) : ''
const rows = <T extends { id: string }>(
  v: unknown,
  blank: () => T,
  max: number
): T[] =>
  (Array.isArray(v) ? v : []).slice(0, max).map((r) => {
    const base = blank()
    const src = (r ?? {}) as Record<string, unknown>
    return Object.fromEntries(
      Object.entries(base).map(([k, d]) => {
        const saved = Object.entries(src).find(([n]) => n === k)?.[1]
        return [k, typeof d === 'boolean' ? saved === true : text(saved) || d]
      })
    ) as T
  })

/** Turns whatever was saved into a complete CV, so an older or half-saved draft always opens. */
export function readCv(
  saved: unknown,
  account?: { name?: string | null; email?: string | null }
): Cv {
  const s = (saved ?? {}) as Partial<Record<keyof Cv, unknown>>
  const fresh = !saved
  return {
    name: fresh ? (account?.name ?? '').trim() : text(s.name, 120),
    email: fresh ? (account?.email ?? '').trim() : text(s.email, 160),
    phone: text(s.phone, 40),
    location: text(s.location, 80),
    track: text(s.track) as Cv['track'],
    // Older drafts have no choice saved. Junior is the safer start.
    level: s.level === 'aspiring' || s.level === 'none' ? s.level : 'junior',
    skills: (Array.isArray(s.skills) ? s.skills : [])
      .map((x) => text(x, 40))
      .filter(Boolean)
      .slice(0, LIMITS.skills),
    projects: rows(s.projects, blankProject, LIMITS.projects),
    jobs: rows(s.jobs, blankJob, LIMITS.jobs),
    education: rows(s.education, blankSchool, LIMITS.education),
    certs: rows(s.certs, blankCert, LIMITS.certs),
    links: rows(s.links, blankLink, LIMITS.links),
    summary: text(s.summary, 700),
  }
}

/** True when nothing has been typed in a row, so it can be ignored. */
export const isEmptyRow = (r: object) =>
  Object.entries(r).every(
    ([k, v]) => k === 'id' || k === 'kind' || v === '' || v === false
  )
