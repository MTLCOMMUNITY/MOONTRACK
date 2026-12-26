export const TRACKS = [
  { id: 'product-design', name: 'Product Design' },
  { id: 'web-development', name: 'Web Development' },
  { id: 'data-analysis', name: 'Data Analysis' },
  { id: 'cybersecurity', name: 'Cybersecurity' },
  { id: 'digital-marketing', name: 'Digital Marketing' },
  { id: 'ai-automation', name: 'AI Automation' },
  { id: 'video-editing', name: 'Video Editing' },
] as const

export const trackName = (id: string) =>
  TRACKS.find((t) => t.id === id)?.name ?? id

export const ELIGIBILITY = {
  nigeria: 'Nigeria',
  africa: 'Africa',
  worldwide: 'Worldwide',
} as const

/** Where the employer or platform is. Every entry accepts Nigerians either way. */
export const WORK_TYPE = {
  remote: 'Remote',
  hybrid: 'Hybrid',
  office: 'Office',
} as const

export const REGION = {
  nigeria: 'Nigeria',
  international: 'International',
} as const

export type Notice = 'ready' | 'started' | 'left14' | 'left3' | 'ended'

export type ZthStatus = {
  state: 'locked' | 'ready' | 'active' | 'ended'
  paid: number
  needed: number
  /** Opened by the MTL team before 3 paid people. The paid count is still the real one. */
  test?: boolean
  opened_at: string | null
  ends_at: string | null
  days_left: number | null
  notice: Notice | null
}

/** A job as locked people see it. The company and the link are never sent. */
export type Teaser = Pick<
  Entry,
  'tracks' | 'level' | 'region' | 'work_type' | 'experience' | 'last_checked_on'
> & { title: string; pay: string }

export type Entry = {
  id: string
  kind: 'place' | 'job'
  name: string
  tracks: string[]
  level: 'beginner' | 'experienced'
  region: keyof typeof REGION
  /** Missing when the advert does not say. */
  work_type?: keyof typeof WORK_TYPE | null
  experience: string
  eligibility: keyof typeof ELIGIBILITY
  proof: string
  proof_url: string
  pay: string | null
  payout_route: string | null
  payout_confirmed: boolean
  requirements: string
  apply_url: string
  closes_on: string | null
  last_checked_on: string
  /** The last full check, which is when we looked at how they pay. Missing on older saved lists. */
  pay_checked_on?: string
  link_ok_at: string | null
}

export type TrackerStatus = 'saved' | 'applied' | 'followed_up' | 'replied'

export type TrackerItem = {
  id: string
  entry_id: string | null
  entry_name: string
  entry_url: string
  status: TrackerStatus
  applied_on: string | null
  follow_up_on: string | null
  note: string | null
}

export type Filters = {
  track: string
  level: 'all' | Entry['level']
  region: 'all' | Entry['region']
  work: 'all' | keyof typeof WORK_TYPE
  pay: 'all' | 'shown'
}

/** True when there is a real amount, not "Rate not published" or "Set per job". */
export const showsPay = (e: Pick<Entry, 'pay'>) =>
  /[₦$€£]\s?\d|\d\s?(usdc|usd|ngn)/i.test(e.pay ?? '')

/** Entry level comes first, then the order the server gave. */
export function filterEntries(entries: Entry[], f: Filters) {
  const mid = (e: Entry) => Number(e.level !== 'beginner')
  return entries
    .filter(
      (e) =>
        (f.track === 'all' || e.tracks.includes(f.track)) &&
        (f.level === 'all' || e.level === f.level) &&
        (f.region === 'all' || e.region === f.region) &&
        // Platforms have no office, so this only sorts jobs.
        (f.work === 'all' || e.kind !== 'job' || e.work_type === f.work) &&
        (f.pay === 'all' || e.kind !== 'job' || showsPay(e))
    )
    .sort((a, b) => mid(a) - mid(b))
}

/** "Video Editor, CareerBuddy" becomes a title and a company. */
export function splitName(e: Pick<Entry, 'kind' | 'name'>) {
  const at = e.kind === 'job' ? e.name.lastIndexOf(', ') : -1
  return at < 1
    ? { title: e.name, company: null }
    : { title: e.name.slice(0, at), company: e.name.slice(at + 2) }
}

export const tracksLabel = (tracks: string[]) =>
  tracks.length === TRACKS.length
    ? 'All tracks'
    : tracks.length > 1
      ? `${tracks.length} tracks`
      : trackName(tracks[0])

/** Today's date in Nigeria, as YYYY-MM-DD. */
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(now)

export function addDays(day: string, n: number) {
  const d = new Date(day + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const isDue = (t: TrackerItem, day = today()) =>
  t.status !== 'replied' && !!t.follow_up_on && t.follow_up_on <= day

/** Only ever open ordinary web links. */
export const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined)
