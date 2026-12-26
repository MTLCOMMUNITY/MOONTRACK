import { TRACKS } from './zero-to-hired'

export type ImportRow = Record<string, unknown> & {
  name: string
  approved: boolean
}

export const IMPORT_COLUMNS = [
  'approved',
  'kind',
  'name',
  'tracks',
  'level',
  'region',
  'experience',
  'eligibility',
  'proof',
  'proof_url',
  'no_conflict',
  'pay',
  'payout_route',
  'payout_confirmed',
  'requirements',
  'apply_url',
  'closes_on',
  'last_checked_on',
  'is_preview',
]

/** Reads CSV text, including quoted commas, quotes and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src.charAt(i)
    if (quoted) {
      if (c === '"' && src.charAt(i + 1) === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src.charAt(i + 1) === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) rows.push([...row, cell])
  return rows.filter((r) => r.some((v) => v.trim() !== ''))
}

const yes = (v: unknown) =>
  v === true || /^(yes|true|y|1)$/i.test(String(v ?? '').trim())

const text = (v: unknown) => {
  const s = String(v ?? '').trim()
  return s === '' ? null : s
}

const slug = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')

function toTracks(v: unknown): string[] {
  const list = Array.isArray(v) ? v.map(String) : String(v ?? '').split(/[;|]/)
  const ids = list.map(slug).filter(Boolean)
  return ids.includes('all') ? TRACKS.map((t) => t.id) : [...new Set(ids)]
}

function toKind(v: unknown) {
  const s = slug(String(v ?? ''))
  if (['job', 'open-now', 'live-job'].includes(s)) return 'job'
  return s === 'place' || s === 'places' ? 'place' : s
}

function toLevel(v: unknown) {
  const s = slug(String(v ?? ''))
  if (/^(beginner|entry|junior)/.test(s)) return 'beginner'
  return /^(experienced|mid)/.test(s) ? 'experienced' : text(v)
}

function toRow(raw: Record<string, unknown>): ImportRow {
  return {
    approved: yes(raw.approved),
    kind: toKind(raw.kind),
    name: text(raw.name) ?? '',
    tracks: toTracks(raw.tracks),
    level: toLevel(raw.level),
    region: text(raw.region)?.toLowerCase() ?? null,
    experience: text(raw.experience),
    eligibility: text(raw.eligibility)?.toLowerCase() ?? null,
    proof: text(raw.proof),
    proof_url: text(raw.proof_url),
    no_conflict: yes(raw.no_conflict),
    pay: text(raw.pay),
    payout_route: text(raw.payout_route),
    payout_confirmed: yes(raw.payout_confirmed),
    requirements: text(raw.requirements),
    apply_url: text(raw.apply_url) ?? '',
    closes_on: text(raw.closes_on),
    last_checked_on: text(raw.last_checked_on),
    ...(text(raw.is_preview) === null
      ? {}
      : { is_preview: yes(raw.is_preview) }),
  }
}

/** Accepts a CSV file with a header row, or a JSON list. */
export function parseImport(input: string): ImportRow[] {
  const src = input.trim()
  if (src.startsWith('[')) {
    return (JSON.parse(src) as Record<string, unknown>[]).map(toRow)
  }
  const [head, ...rows] = parseCsv(src)
  if (!head) return []
  const cols = head.map((h) => slug(h).replace(/-/g, '_'))
  const missing = ['approved', 'name', 'apply_url'].filter(
    (c) => !cols.includes(c)
  )
  if (missing.length)
    throw new Error(`The file has no column called ${missing.join(', ')}`)
  return rows.map((r) =>
    toRow(Object.fromEntries(cols.map((c, i) => [c, r.slice(i, i + 1).join()])))
  )
}
