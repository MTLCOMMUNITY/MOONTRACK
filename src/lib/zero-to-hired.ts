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

export type Notice = 'ready' | 'started' | 'left14' | 'left3' | 'ended'

export type ZthStatus = {
  state: 'locked' | 'ready' | 'active' | 'ended'
  paid: number
  needed: number
  opened_at: string | null
  ends_at: string | null
  days_left: number | null
  notice: Notice | null
}

export type Entry = {
  id: string
  kind: 'place' | 'job'
  name: string
  tracks: string[]
  level: 'beginner' | 'experienced'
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
  beginner: boolean
  kind: 'all' | 'place' | 'job'
}

export function filterEntries(entries: Entry[], f: Filters) {
  return entries.filter(
    (e) =>
      (f.track === 'all' || e.tracks.includes(f.track)) &&
      (!f.beginner || e.level === 'beginner') &&
      (f.kind === 'all' || e.kind === f.kind)
  )
}

/** Groups by track. An entry open to every track is listed once, in its own group. */
export function groupEntries(entries: Entry[], track: string) {
  const everyTrack = (e: Entry) => e.tracks.length === TRACKS.length
  const groups = TRACKS.filter((t) => track === 'all' || t.id === track).map(
    (t) => ({
      id: t.id as string,
      name: t.name as string,
      entries: entries.filter((e) => e.tracks.includes(t.id) && !everyTrack(e)),
    })
  )
  groups.unshift({
    id: 'every',
    name: 'Every track',
    entries: entries.filter(everyTrack),
  })
  return groups.filter((g) => g.entries.length > 0)
}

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
