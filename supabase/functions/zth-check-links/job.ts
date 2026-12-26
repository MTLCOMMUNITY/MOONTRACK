import { isPublicUrl } from './check.ts'

export type JobResult = {
  result: 'open' | 'closed' | 'unsure'
  note: string | null
}
export type Job = { name: string; eligibility: string; apply_url: string }

const UA =
  'Mozilla/5.0 (compatible; MoonTrackLinkCheck/1.0; +https://www.moontechlife.com)'
const MAX = 2_000_000

const CLOSED =
  /\b(no longer accepting (applications|applicants)|(this|the) (job|position|role|vacancy|listing|posting) (is|has been|has) (now )?(closed|expired|filled|no longer available|no longer active)|applications (are|have) (now )?closed|job (not found|has expired)|position (has been )?filled)\b/i

const WHERE = new Map([
  ['nigeria', /\b(nigeria|lagos|abuja|ibadan|port harcourt)\b/i],
  ['africa', /\b(africa|emea|nigeria)\b/i],
  [
    'worldwide',
    /\b(worldwide|world wide|anywhere|global(ly)?|fully remote|nigeria|africa)\b/i,
  ],
])

const plain = (s: string) =>
  s
    .replace(/&amp;/gi, '&')
    .replace(/&#0?39;|&rsquo;|&#x27;/gi, "'")
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** The words of the title that must be on the page. */
const titleWords = (name: string) => {
  const at = name.lastIndexOf(', ')
  return plain(at > 0 ? name.slice(0, at) : name)
    .split(' ')
    .filter((w) => w.length > 2 && !['and', 'the', 'for', 'with'].includes(w))
}
const hasTitle = (words: string[], text: string) => {
  const on = new Set(plain(text).split(' '))
  return words.length > 0 && words.every((w) => on.has(w))
}

/** The job details that sites put in the page for Google. */
function postings(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  const walk = (x: unknown, depth: number) => {
    if (depth > 5 || !x || typeof x !== 'object') return
    if (Array.isArray(x)) return x.forEach((y) => walk(y, depth + 1))
    const o = x as Record<string, unknown>
    if ([o['@type']].flat().includes('JobPosting')) out.push(o)
    walk(o['@graph'], depth + 1)
  }
  for (const m of html.matchAll(
    /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi
  )) {
    try {
      walk(JSON.parse(m[1]), 0)
    } catch {
      // Broken details on their page. We use the words instead.
    }
  }
  return out
}

/** Reads one job page. Anything it cannot be sure about is "unsure", and never keeps a job alive. */
export function readJob(html: string, job: Job, now = new Date()): JobResult {
  const words = titleWords(job.name)
  const visible = html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
  const post = postings(html).find((p) => hasTitle(words, String(p.title)))

  if (post?.validThrough) {
    const end = new Date(String(post.validThrough))
    // A day of grace for time zones.
    if (!isNaN(end.getTime()) && end.getTime() + 86_400_000 < now.getTime())
      return { result: 'closed', note: 'Their page says it has closed' }
  }
  const closed = CLOSED.exec(visible)
  if (closed)
    return { result: 'closed', note: `Their page says: ${closed[0]}` }

  const heads = [...html.matchAll(/<(title|h1)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => m[2].replace(/<[^>]+>/g, ' '))
    .join(' ')
  if (!post && !hasTitle(words, heads))
    return { result: 'unsure', note: 'Could not find the job title' }
  const where = WHERE.get(job.eligibility)
  const place = post
    ? JSON.stringify([
        post.jobLocation,
        post.applicantLocationRequirements,
        post.description,
      ])
    : ''
  if (!where || !where.test(`${visible} ${place}`))
    return { result: 'unsure', note: 'Could not find who can apply' }
  return { result: 'open', note: null }
}

export async function checkJob(
  job: Job,
  get: typeof fetch = fetch
): Promise<JobResult> {
  const unsure = (note: string): JobResult => ({ result: 'unsure', note })
  let url = job.apply_url
  try {
    for (let hop = 0; hop < 6; hop++) {
      if (!isPublicUrl(url)) return unsure('Not a public address')
      const res = await get(url, {
        redirect: 'manual',
        headers: { 'User-Agent': UA, Accept: 'text/html' },
        signal: AbortSignal.timeout(15000),
      })
      const next = res.headers.get('location')
      if (res.status >= 300 && res.status < 400 && next) {
        await res.body?.cancel()
        url = new URL(next, url).href
        continue
      }
      // Gone pages are the link check's work: it looks twice before hiding.
      if (res.status !== 200) {
        await res.body?.cancel()
        return unsure(`Answer ${res.status}`)
      }
      return readJob((await res.text()).slice(0, MAX), job)
    }
    return unsure('Too many redirects')
  } catch (e) {
    return unsure(`No answer (${(e as Error).message})`.slice(0, 160))
  }
}

/** When most sites fail at once, the trouble is on our side, so nothing is hidden. */
export const ourFault = (bad: number, all: number) =>
  bad >= 5 && bad > all * 0.4
