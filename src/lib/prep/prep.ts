import { LONG_NUMBER, SENSITIVE } from '@/lib/cv/checks'
import { clean } from '@/lib/cv/text'
import { GUIDES, guideFor } from '@/lib/cv/tracks'
import { type Track } from '@/lib/cv/types'
import { numbers, wordCount } from '@/lib/pitch/checks'
import {
  type For,
  type Me,
  type Pitch,
  type Proof,
  firstSentences,
} from '@/lib/pitch/types'
import { isPractice, tidyNeed, tidyNotice } from '@/lib/pitch/write'
import { type Ask, ASK_THEM, TRACK_ASKS } from './questions'

export type Answer = { id: string; q: string; want: string; text: string }
export type Prep = {
  for: For
  role: string
  company: string
  track: Track
  answers: Answer[]
  /** Questions to ask them, one on each line. */
  ask: string
  /** Checklist steps they ticked. */
  done: string[]
}

export type SavedPrep = {
  name: string | null
  email: string | null
  cv: unknown
  portfolio: unknown
  slug: string | null
  from_pitch: unknown
  prep: { id: string; data: unknown } | null
}

export type Start = {
  for: For
  role: string
  company: string
  track: Track
  project: Proof | null
  did: string
  need: string
  notice: string
  /** The pay the listing shows, when it shows one. */
  pay: string
  /** The employer is outside Nigeria. */
  abroad: boolean
}

/** What to say in short points. "Designed 8 screens." becomes "designed 8 screens". */
const point = (s: string) => {
  const t = clean(s)
    .replace(/^I\s+/, '')
    .replace(/[\s.]+$/, '')
  return /^[A-Z][a-z]/.test(t) ? t.slice(0, 1).toLowerCase() + t.slice(1) : t
}

const list = (x: (string | false)[]) => x.filter(Boolean).join('\n')

/** Five common questions, then three for the track. Every fact comes from their own work. The rest is left for them. */
export function startAnswers(s: Start, me: Me): Answer[] {
  const p = s.project
  const title = p ? clean(p.title) : ''
  const job = s.for === 'job'
  const company = clean(s.company) || (job ? 'the company' : 'the client')
  const facts = p ? firstSentences(p.made).slice(0, 2).map(point) : []
  const result = p ? point(s.did || p.changed) : ''
  const need = tidyNeed(s.need)
  const notice = tidyNotice(s.notice, !job)
  const named = title || '[your best project]'

  const common: Ask[] = [
    {
      id: 'intro',
      q: 'Tell me about yourself.',
      want: 'A short start. Who you are, one piece of work, and why you are here. Under one minute.',
      points: list([
        `Who I am: ${[me.name, me.title && `${me.title}`, me.city].filter(Boolean).join(', ') || '[name, what you do, city]'}`,
        `What I use: ${me.skills.slice(0, 3).join(', ') || '[2 or 3 skills]'}`,
        `One piece of work: ${named}${p && isPractice(p) ? ', a practice project' : ''}`,
        `Why I am here: [one honest reason you want this]`,
      ]),
    },
    {
      id: 'why',
      q: job
        ? `Why do you want to work at ${company}?`
        : `Why should ${company} choose you?`,
      want: job
        ? 'They want to know you read the post and did not send the same thing to everyone.'
        : 'They want to know you looked at their business, not only at the money.',
      points: list([
        notice
          ? `What I noticed: ${notice}`
          : need
            ? `What caught my eye: you need someone who can ${need}`
            : `What caught my eye: [one real thing about ${company}]`,
        `What I can bring: ${title ? `what I did in ${title}` : '[one thing you can do for them]'}`,
        job
          ? 'What I want to learn: [one thing]'
          : 'What you will get from me: [what you will hand over, and when]',
      ]),
    },
    {
      id: 'story',
      q: 'Tell me about your best project.',
      want: 'A small story in order: the problem, what you did, the tools, the result. This is the answer to practise most.',
      points: list([
        `Project: ${named}${p && isPractice(p) ? ' (practice)' : ''}`,
        'Problem: [what was hard or missing before you started]',
        `What I did: ${facts.join('. Then ') || '[the main thing you did yourself]'}`,
        `Tools: ${(p && clean(p.tools)) || '[what you used]'}`,
        `Result: ${result || '[what got better, or what you learned]'}`,
      ]),
    },
    {
      id: 'hard',
      q: 'Tell me about a time something went wrong.',
      want: 'They are not looking for perfect people. They want to see that you noticed, fixed it and learned.',
      points: list([
        'What went wrong: [one small, true thing]',
        'What I did: [how you fixed it or who you asked]',
        'What I do now: [what you changed after that]',
      ]),
    },
    {
      id: 'money',
      q: job ? 'What salary do you expect?' : 'How much will this cost?',
      want: job
        ? 'Say a range, not a story about your bills. Check what similar roles pay first, and know your lowest number before the call.'
        : 'Say one price and what is inside it. Agree how many changes, and ask for part of the money before you start.',
      points: job
        ? list([
            s.pay
              ? `Their post says: ${clean(s.pay)}`
              : 'If the post does not show the pay, I ask first: What range do you have for this role?',
            'My range: [lowest you will accept] to [the number you want], every month',
            !s.pay &&
              'If they want my number first: I say my range and stop talking',
            'Why this range: [what similar roles pay, or what you can already do]',
            'What I say next: I am open to talk once I know the full work',
            s.abroad
              ? 'What I ask: How do you pay people in Nigeria, and on what day?'
              : 'What I ask: Is that before or after tax, and when do you pay?',
          ])
        : list([
            'My price: [your price for the full work]',
            'What is inside: [what they get, how many, and by when]',
            'Changes: [how many free changes]',
            'How I am paid: [part before I start, the rest when it is done]',
            'If it is too high: [what I can remove, not just a lower price]',
          ]),
    },
  ]
  const track = (
    Object.entries(TRACK_ASKS).find(([k]) => k === s.track)?.[1] ?? []
  ).map((a) => ({ ...a, points: a.points.replace(/\{project\}/g, named) }))
  return [...common, ...track].map(({ id, q, want, points }) => ({
    id,
    q,
    want,
    text: points,
  }))
}

export function newPrep(s: Start, me: Me): Prep {
  return {
    for: s.for,
    role: s.role.trim(),
    company: s.company.trim(),
    track: s.track,
    answers: startAnswers(s, me),
    ask: (s.for === 'job' ? ASK_THEM.job : ASK_THEM.client).join('\n'),
    done: [],
  }
}

export const startFromPitch = (p: Pitch, track: Track): Start => ({
  for: p.for,
  role: p.role,
  company: p.company,
  track,
  project: p.proof.title ? p.proof : null,
  did: p.did,
  need: p.need,
  notice: p.notice,
  pay: '',
  abroad: false,
})

const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.slice(0, max) : ''

/** Opens a saved prep safely, even an old or incomplete one. */
export function readPrep(saved: unknown): Prep {
  const s = (saved ?? {}) as Partial<Record<keyof Prep, unknown>>
  const track = text(s.track, 40)
  return {
    for: s.for === 'client' ? 'client' : 'job',
    role: text(s.role, 90),
    company: text(s.company, 90),
    track: guideFor(track) ? (track as Track) : 'product-design',
    answers: (Array.isArray(s.answers) ? s.answers : [])
      .slice(0, 12)
      .map((a) => {
        const x = (a ?? {}) as Partial<Record<keyof Answer, unknown>>
        return {
          id: text(x.id, 20),
          q: text(x.q, 200),
          want: text(x.want, 300),
          text: text(x.text, 2000),
        }
      }),
    ask: text(s.ask, 1000),
    done: (Array.isArray(s.done) ? s.done : [])
      .map((x) => text(x, 20))
      .filter(Boolean)
      .slice(0, 40),
  }
}

export const trackNames = Object.entries(GUIDES).map(([id, g]) => ({
  id: id as Track,
  label: g.name,
}))

/** How many [parts] still wait for their own words. */
export const blanks = (s: string) => (s.match(/\[[^\]]*\]/g) ?? []).length

const BEG =
  /\b(beg|desperate|anything you can pay|any amount|whatever you (want|like) to pay|i really need (this|the) (job|money))\b/i

/** Short advice on one answer. */
export function checkAnswer(a: Answer, me: Me): string[] {
  const out: string[] = []
  const body = a.text.trim()
  if (!body) return ['Write at least one point.']
  const left = blanks(body)
  if (left)
    out.push(
      `${left} ${left === 1 ? 'part' : 'parts'} left for you to fill. Replace the words in [brackets] with your own.`
    )
  const rows = body.split('\n').filter((l) => l.trim())
  if (rows.some((l) => wordCount(l) > 28))
    out.push(
      'One point is long, so it will sound read out. Cut it to a few words.'
    )
  else if (wordCount(body) > 110)
    out.push('Too much to remember. Keep the points that matter most.')
  if (SENSITIVE.test(body) || LONG_NUMBER.test(body))
    out.push('Never share your BVN, NIN or bank details in an interview.')
  if (a.id === 'money') {
    if (!left && !/\d/.test(body))
      out.push('Add a real number, so you are not guessing when they ask.')
    if (BEG.test(body))
      out.push(
        'This sounds like you will take anything. Say your number and stop.'
      )
  } else {
    const known = [
      ...me.projects.flatMap((x) => [x.title, x.made, x.changed]),
      ...me.did,
      a.q,
    ].join(' ')
    const odd = numbers(body.replace(/\[[^\]]*\]/g, '')).find(
      (x) => Number(x) >= 10 && !numbers(known).includes(x)
    )
    if (odd)
      out.push(
        `The number ${odd} is not in your CV or portfolio. Say it only if you can prove it.`
      )
  }
  return out
}
