import { CLAIMS, LONG_NUMBER, SENSITIVE, wording } from '@/lib/cv/checks'
import { linkProblem } from '@/lib/cv/text'
import { isBroad, proves, yearsAsked } from './needs'
import {
  type Kind,
  type Me,
  type Pitch,
  type Texts,
  firstSentences,
  goodLink,
} from './types'
import { iSay, matchNeeds, needsIn, tidyNeed } from './write'

/** `fix` stops writing. `tip` is advice they can ignore. */
export type PitchNote = {
  level: 'fix' | 'tip'
  at: 'job' | 'need' | 'proof' | 'links' | 'text'
  text: string
}

/** Words and lines an employer reads as begging. */
const BEGGING =
  /\b(beg(ging)?|desperate(ly)?|please,? please|kindly consider me|consider me|give me a chance|any job|i really need (this|a) job|help me|god bless|pity|do anything)\b/i
/** Things nobody can promise. */
const PROMISE =
  /\b(guarantee[ds]?|i promise|100 ?%|double your|triple your|will (increase|grow|boost|double) your|get you (more )?(sales|customers|followers)|best in|number one|world class)\b/i
const ROBOT =
  /\b(i hope this (email|message) finds you well|i am writing to express|esteemed|dear (sir|hiring manager)|to whom it may concern|perfect fit|fast[- ]paced|results[- ]driven|leverag\w+|synerg\w+|delve|cutting[- ]edge|utili[sz]e\w*|seamless\w*|passionate about)\b/i

export const numbers = (s: string) =>
  (s.replace(/https?:\S+/g, '').match(/\d[\d,.]*\d|\d/g) ?? []).map((x) =>
    x.replace(/[,.]/g, '')
  )

/** True when a message repeats eight words in a row from the job description. */
export function copiesJob(message: string, asks: string): boolean {
  const w = (s: string) => s.toLowerCase().match(/[\p{L}\d]+/gu) ?? []
  const said = ` ${w(message).join(' ')} `
  const job = w(asks)
  return job.some(
    (_, i) =>
      i + 8 <= job.length && said.includes(` ${job.slice(i, i + 8).join(' ')} `)
  )
}

export function checkPitch(p: Pitch, me: Me): PitchNote[] {
  const out: PitchNote[] = []
  const add = (level: PitchNote['level'], at: PitchNote['at'], text: string) =>
    out.push({ level, at, text })
  const typed = [
    p.role,
    p.company,
    p.notice,
    p.need,
    p.did,
    p.proof.title,
    p.proof.made,
  ]

  if (!p.role.trim()) add('fix', 'job', 'Add the role.')
  if (!p.company.trim()) add('fix', 'job', 'Add the company or client name.')
  if (p.found === 'referral' && !p.referrer.trim())
    add('tip', 'job', 'Add the name of the person who told you about it.')
  if (typed.some((x) => /\bexample\s*:/i.test(x)))
    add('fix', 'proof', 'This still has our example in it. Use your own words.')
  if (typed.some((x) => SENSITIVE.test(x) || LONG_NUMBER.test(x)))
    add(
      'fix',
      'proof',
      'Remove private numbers such as BVN, NIN or bank details.'
    )

  const need = tidyNeed(p.need)
  const client = p.for === 'client'
  if (!need && !p.notice.trim())
    add(
      'fix',
      'need',
      client
        ? 'Say one real thing you noticed about them. It shows this is not a message you send to everyone.'
        : 'Finish the sentence: they need someone who can… This is how they know you read their post.'
    )
  else if (need.length > 110)
    add(
      'tip',
      'need',
      'This is long. Pick the one or two things that matter most.'
    )
  if (p.notice.trim().length > 140)
    add('tip', 'need', 'What you noticed is long. One clear thing is enough.')
  if (client && need && !p.notice.trim())
    add(
      'tip',
      'need',
      'Add one real thing you noticed about them. It makes the first line much stronger.'
    )
  if (
    !client &&
    p.asks.trim() &&
    (copiesJob(need, p.asks) || copiesJob(p.notice, p.asks))
  )
    add('tip', 'need', 'This copies their post. Say it in your own words.')

  const m = matchNeeds(p, me)
  const names = (x: { label: string }[]) => x.map((y) => y.label).join(', ')
  if (!p.proof.title.trim() || !p.proof.made.trim())
    add(
      'tip',
      'proof',
      'No proof project. The pitch will be weak without one. Practice work counts.'
    )
  else {
    const said = needsIn(p.need)
    const mine = [
      p.proof.title,
      p.proof.made,
      p.proof.changed,
      p.proof.tools,
      p.did,
    ].join(' ')
    const gap = said.filter((x) => !proves(x, mine))
    if (gap.length)
      add(
        'tip',
        'proof',
        `This project does not show: ${names(gap)}. Choose another project, or change what you say they need.`
      )
    const first = firstSentences(p.proof.made)[0] ?? ''
    if (first && !iSay(first))
      add(
        'tip',
        'proof',
        'Start with what you did, like “Designed”, “Built” or “Edited”, so it reads well.'
      )
  }
  // The opening line is checked above, so only the rest is listed here.
  const opening = needsIn(p.need)
  const gaps = m.missing.filter((x) => !isBroad(x) && !opening.includes(x))
  if (gaps.length)
    add(
      'tip',
      'need',
      `They also ask for: ${names(gaps)}. Not in your CV or portfolio, so the pitch leaves it out. Be ready if they ask.`
    )
  const years = yearsAsked(p.asks)
  if (years >= 3)
    add(
      'tip',
      'need',
      `They ask for about ${years} years. You can still try, but let your project do the talking.`
    )

  if (
    /\b(degree|hnd|b\.?sc)\b/i.test(p.asks) &&
    !/\b(no|not|without)\b[^.]{0,40}\bdegree|degree[^.]{0,30}\bnot (required|needed)|or (practical )?training/i.test(
      p.asks
    )
  )
    add(
      'tip',
      'need',
      'They ask for a degree. If you have one, make sure it is on your CV. Do not claim one you do not have.'
    )

  // A result is only as good as its proof.
  const did = p.did.trim()
  if (did) {
    const known = [
      ...me.projects.flatMap((x) => [x.title, x.made, x.changed]),
      ...me.did,
      p.proof.made,
    ].join(' ')
    const new_ = numbers(did).filter((n) => !numbers(known).includes(n))
    if (CLAIMS.test(did) || new_.length)
      add(
        'tip',
        'proof',
        new_.length
          ? `The number ${new_[0]} is not in your CV or portfolio. Keep it only if you can prove it.`
          : 'This number may sound made up. Keep it only if you can prove it.'
      )
  }
  if ([did, p.proof.made].some((x) => PROMISE.test(x)))
    add('tip', 'proof', 'Do not promise results. Say what you did instead.')
  wording(`${did} ${p.proof.made} ${p.need}`).forEach((t) =>
    add('tip', 'proof', t)
  )

  for (const [name, url] of [
    ['portfolio', p.portfolioLink],
    ['CV', p.cvLink],
  ] as const) {
    const bad = linkProblem(url)
    if (bad) add('fix', 'links', `Your ${name} link: ${bad}`)
  }
  if (!goodLink(p.portfolioLink) && !goodLink(p.proof.link))
    add(
      'tip',
      'links',
      'No link to your work. Publish your portfolio first, so they can see it at once.'
    )
  return out
}

const LONG: Record<Kind, number> = {
  application: 130,
  dm: 75,
  email: 150,
  followup: 70,
  intro: 150,
}

/** Counts words, with a link as one word. */
export const wordCount = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length

/** Looks at a finished message, including any change they made to it. */
export function checkText(
  kind: Kind,
  texts: Texts,
  p: Pitch,
  me: Me
): string[] {
  const body = texts[kind]
  const plain = body.replace(/https?:\S+/g, '')
  const out: string[] = []
  const n = wordCount(body)
  if (!body.trim()) return ['This is empty.']
  if (n > LONG[kind])
    out.push(`Too long: ${n} words. Try to keep it under ${LONG[kind]}.`)
  if (kind === 'dm' && body.split('\n').filter((l) => l.trim()).length > 4)
    out.push('A DM should be under five lines.')
  if (kind === 'email' && texts.subject.length > 70)
    out.push('The subject is long. Phones cut it after about 40 letters.')
  if (BEGGING.test(plain))
    out.push(
      'This sounds like begging. Show your work and ask one small question.'
    )
  if (PROMISE.test(plain))
    out.push(
      'This promises something you cannot prove. Say what you did instead.'
    )
  if (ROBOT.test(plain))
    out.push('This sounds copied. Use words you would say yourself.')
  if (/[\u2012-\u2015]|\s-+\s/.test(plain))
    out.push('Take out the dash. A full stop or comma reads better.')
  // For a client, that box holds their own words about them, not a job post.
  if (p.for === 'job' && copiesJob(plain, p.asks))
    out.push('This copies their job post. Say it in your own words.')
  const known = [
    ...me.projects.flatMap((x) => [x.title, x.made, x.changed, x.tools]),
    ...me.did,
    ...me.skills,
    p.role,
    p.company,
    p.need,
    p.notice,
    p.did,
    p.proof.title,
    p.proof.made,
  ].join(' ')
  const odd =
    kind === 'intro'
      ? []
      : numbers(plain).filter((x) => !numbers(known).includes(x))
  if (odd.length)
    out.push(
      `The number ${odd[0]} is not in your CV or portfolio. Keep it only if you can prove it.`
    )
  if (SENSITIVE.test(plain) || LONG_NUMBER.test(plain))
    out.push('Remove private numbers such as BVN, NIN or bank details.')
  return out
}
