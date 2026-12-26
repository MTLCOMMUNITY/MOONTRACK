import { clean } from '@/lib/cv/text'
import { NEEDS, type Need, findNeeds, isBroad, isTool, proves } from './needs'
import {
  type Me,
  type Pitch,
  type Proof,
  type Texts,
  firstSentences,
  goodLink,
} from './types'

/** Everything a project says about itself, for matching. */
const proofText = (p: Proof, did = '') =>
  [p.title, p.made, p.changed, p.tools, did].join(' ')

export type Match = {
  /** Shown by the project or by what they did. */
  shown: Need[]
  /** In their skills, but this project does not show it. */
  skill: Need[]
  /** Nowhere in their CV, portfolio or this pitch. */
  missing: Need[]
}

/** The title says what they want too, and some posts say little else. */
export const asked = (p: Pick<Pitch, 'role' | 'asks'>) => `${p.role}. ${p.asks}`

export function matchNeeds(pitch: Pitch, me: Me): Match {
  const mine = proofText(pitch.proof, pitch.did)
  const skills = me.skills.join(', ')
  const out: Match = { shown: [], skill: [], missing: [] }
  for (const x of findNeeds(asked(pitch)))
    (proves(x, mine)
      ? out.shown
      : x.find.test(skills)
        ? out.skill
        : out.missing
    ).push(x)
  return out
}

/** The needs their opening line talks about. Our own phrases count, and so do their own words. */
export function needsIn(need: string): Need[] {
  const ours = NEEDS.filter((x) => need.includes(x.can))
  const rest = ours.reduce((t, x) => t.replace(x.can, ' '), need)
  return [...ours, ...findNeeds(rest)]
}

const SMALL = new Set(
  'make that with their your someone them they this from into have want need'.split(
    ' '
  )
)

/** Their project really shows what the opening line says. Only then may a pitch say "I did this". */
export function isProven(p: Pitch): boolean {
  const said = needsIn(p.need)
  const mine = proofText(p.proof, p.did)
  if (said.length) return said.every((x) => proves(x, mine))
  // Their own words: most of them must also be in the project.
  const want = [...words(p.need)].filter((w) => !SMALL.has(w))
  const have = words(mine)
  return (
    want.length > 1 &&
    want.filter((w) => have.has(w)).length / want.length >= 0.6
  )
}

const words = (s: string) =>
  new Set((s.toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? []) as string[])
/** True when two sentences say nearly the same thing, so a pitch never repeats itself. */
export function alike(x: string, y: string): boolean {
  const [a, b] = [words(x), words(y)]
  const less = Math.min(a.size, b.size)
  return less > 0 && [...a].filter((w) => b.has(w)).length / less >= 0.6
}

/** The project that shows most of what they ask for. Null when none does. */
export function bestProject(asks: string, me: Me): Proof | null {
  const needs = findNeeds(asks)
  let best: Proof | null = null
  let top = 0
  for (const p of me.projects) {
    const n = needs.filter((x) => proves(x, proofText(p))).length
    if (n > top) {
      top = n
      best = p
    }
  }
  return best
}

/**
 * Finishes "They need someone who can". Starts with what this person can prove,
 * so the first line and the proof line are about the same thing.
 */
export function suggestNeed(pitch: Pitch, me: Me): string {
  const m = matchNeeds(pitch, me)
  // Two things at most, and never one they can prove next to one they cannot.
  for (const group of [m.shown, m.skill, m.missing]) {
    const exact = group.filter((x) => !isTool(x) && !isBroad(x))
    const broad = group.filter(isBroad)
    const use = exact.length
      ? exact.slice(0, 2)
      : broad.length
        ? broad.slice(0, 1)
        : group.slice(0, 1)
    if (use.length) return use.map((x) => x.can).join(' and ')
  }
  return ''
}

const stop = (s: string) => {
  const t = s.replace(/[\s,;:.]+$/, '')
  return t && !/[!?]$/.test(t) ? `${t}.` : t
}
const cap = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1)
/** Small first letter, unless it is a name like "SQL" or "WordPress". */
const low = (s: string) =>
  /^[A-Z][a-z]+(\s|,|$)/.test(s) ? s.slice(0, 1).toLowerCase() + s.slice(1) : s
const a = (s: string) =>
  /^(u[ix]\b|uni|use|euro|one)/i.test(s)
    ? 'a'
    : /^([aeiou]|SEO|SQL|HTML|HR\b|MS\b)/i.test(s)
      ? 'an'
      : 'a'

const PAST =
  /^(\w+ed|built|made|wrote|ran|set|cut|shot|led|did|drew|took|kept|found|taught|sold|got|put|grew|gave|sent|began|brought|chose)$/i

/** "Designed 8 screens." becomes "I designed 8 screens." Null when it does not start with what they did. */
export function iSay(sentence: string): string | null {
  const s = clean(sentence).replace(
    /^(successfully|recently|also|then|personally)\s+/i,
    ''
  )
  if (/^(I|We)\b/.test(s)) return stop(s)
  const first = s.split(/\s/)[0] ?? ''
  return PAST.test(first) ? stop(`I ${low(s)}`) : null
}
const say = (s: string) => iSay(s) ?? stop(cap(clean(s)))

/** Cuts a long sentence at a comma, for messages that must stay short. */
export function short(s: string, max: number): string {
  if (s.length <= max) return s
  const at = s.lastIndexOf(',', max)
  if (at > 40) return stop(s.slice(0, at))
  const and = s.slice(0, max).lastIndexOf(' and ')
  return and > 40 ? stop(s.slice(0, and)) : s
}

export const tidyNeed = (raw: string) =>
  low(
    clean(raw)
      .replace(
        /^((they|we|i)\s+)?(need|want|are looking for|looking for)\s+/i,
        ''
      )
      .replace(/^(someone|somebody|a person)\s+(who|that|to)\s+/i, '')
      .replace(/^(can|to|will)\s+/i, '')
  ).replace(/[\s.,;:!]+$/, '')

/** "She posts" becomes "you post", because the pitch speaks to the person. */
function toYou(s: string): string {
  const verb = (v: string) =>
    ({ is: 'are', was: 'were', has: 'have', does: 'do' })[
      v.toLowerCase() as 'is'
    ] ??
    v
      .replace(/ies$/, 'y')
      .replace(/(ss|sh|ch|x|z)es$/, '$1')
      .replace(/([^s])s$/, '$1')
  return s
    .replace(/\b(?:she|he)\s+(\w+)/gi, (_, v: string) => `you ${verb(v)}`)
    .replace(
      /(\byou \w+\b.*?\band )(misses|needs|gets|loses|has|is|does|posts|replies|answers|uses|forgets|sells|makes)\b/i,
      (_, before: string, v: string) => before + verb(v)
    )
    .replace(/\bthey\b/gi, 'you')
    .replace(/\btheir\b/gi, 'your')
    .replace(/\b(her|his)\b(?=\s+\p{L})/giu, 'your')
    .replace(/\b(her|him|them)\b/gi, 'you')
}

/** Common first words that lose their capital in the middle of a sentence. A name like Instagram keeps it. */
const STARTS =
  /^(your?|the|an?|there|customers?|people|some|many|most|it|this|no|long|short|new|old|all|every|each|when|how|orders?|prices?|videos?|photos?|pictures?)\b/i

/** Finishes "I noticed", said to the person. */
export function tidyNotice(raw: string, client: boolean): string {
  const s = clean(raw)
    .replace(/^i\s+(noticed|saw|see)\s+(that\s+)?/i, '')
    .replace(/[\s.,;:!]+$/, '')
  const t = client ? toYou(s) : s
  return STARTS.test(t) ? t.slice(0, 1).toLowerCase() + t.slice(1) : t
}

/** For a client, what they typed about them is usually the thing they noticed. A need alone is not. */
export function suggestNotice(asks: string): string {
  const one = (firstSentences(asks)[0] ?? '').split(
    /,\s*(?:and\s+|so\s+)?(?:(?:she|he|they)\s+)?(?:needs?|wants?)\b/i
  )[0]
  const t = tidyNotice(one ?? '', true)
  return !t || t.length > 140 || /^(you\s+)?(needs?|wants?)\b/i.test(t) ? '' : t
}

const tidyRole = (raw: string) =>
  clean(raw.replace(/\s*\([^)]*\)/g, '')).replace(
    /\s+(role|position|job|vacancy)$/i,
    ''
  )

export const isPractice = (p: Proof) =>
  /practice|challenge|class|school|course|training|bootcamp|assignment/i.test(
    p.audience
  )

/** The words for the project, saying plainly when it was practice. */
function projectName(p: Proof) {
  const title = clean(p.title).replace(/[.\s]+$/, '')
  const kind = isPractice(p) ? 'practice project' : 'project'
  return { title, kind }
}

/** For the same day as an interview or a call. `about` is one thing they really talked about. */
export function writeThanks(p: Pitch, me: Me, about: string): string {
  const job = p.for === 'job'
  const company = clean(p.company).replace(/[.,\s]+$/, '')
  const topic = clean(about).replace(/[.,\s]+$/, '')
  return [
    `${p.tone === 'friendly' ? 'Hi' : 'Hello'} ${company}${job && !/\bteam$/i.test(company) ? ' team' : ''},`,
    [
      job
        ? `Thank you for speaking with me today about the ${tidyRole(p.role)} role.`
        : 'Thank you for speaking with me today about your project.',
      topic && `I enjoyed talking about ${topic}.`,
    ]
      .filter(Boolean)
      .join(' '),
    job
      ? 'I am still interested. If you need anything else from me, please tell me.'
      : 'If you have any question before you decide, please ask me.',
    ['Thank you,', me.name].filter(Boolean).join('\n'),
  ].join('\n\n')
}

export function writePitch(p: Pitch, me: Me): Texts {
  const role = tidyRole(p.role)
  const company = clean(p.company).replace(/[.,\s]+$/, '')
  const need =
    p.for === 'client'
      ? tidyNeed(p.need).replace(/\b(her|his)\b/gi, 'your')
      : tidyNeed(p.need)
  const job = p.for === 'job'
  const first = me.name.split(' ')[0] ?? ''
  const { title, kind } = projectName(p.proof)
  const proven = isProven(p)
  // "I can help with that" is only for things in their project, their skills or their own words.
  const known = `${proofText(p.proof, p.did)} ${me.skills.join(', ')}`
  const able = needsIn(p.need).every((x) => proves(x, known))
  const link = goodLink(p.portfolioLink)
  const cv = goodLink(p.cvLink)
  const seeWork = link || goodLink(p.proof.link)

  const hello = `${p.tone === 'friendly' ? 'Hi' : 'Hello'} ${company}${
    job && !/\bteam$/i.test(company) ? ' team' : ''
  },`

  // Notice
  const who = clean(p.referrer)
  const post = `${a(role)} ${role}`
  const notice = tidyNotice(p.notice, !job)
  const saw = job
    ? {
        job_place: `I saw your ${role} role.`,
        linkedin: `I saw your LinkedIn post for ${post}.`,
        dm: `I saw your message that you need ${post}.`,
        email: `I saw your email about the ${role} role.`,
        referral: `${who || 'Someone I know'} told me about your ${role} role.`,
      }[p.found]
    : {
        job_place: `I saw that you are looking for ${post}.`,
        linkedin: `I saw your page on LinkedIn.`,
        dm: `I was looking at your page.`,
        email: `I was reading about your work.`,
        referral: `${who || 'Someone I know'} told me about you.`,
      }[p.found]
  // What they noticed is worth more than repeating the need, so it takes its place.
  const opening = notice
    ? job || p.found === 'job_place' || p.found === 'referral'
      ? `${saw} I noticed ${notice}.`
      : `${saw.replace(/\.$/, '')} and noticed ${notice}.`
    : ''
  const needLine = !need
    ? ''
    : job
      ? {
          simple: `You need someone who can ${need}.`,
          confident: `You need someone who can ${need}${able ? ', and I can help with that' : ''}.`,
          friendly: `The part that caught my eye is that you need someone who can ${need}.`,
        }[p.tone]
      : {
          simple: `I noticed you need someone who can ${need}.`,
          confident: `You need someone who can ${need}${able ? ', and I can help with that' : ''}.`,
          friendly: `It looks like you could use someone who can ${need}.`,
        }[p.tone]

  // Proof
  // Lead with what matches the role. One more sentence only when it matches something else they need.
  const facts = firstSentences(p.proof.made)
  const said = needsIn(p.need)
  const hits = facts.filter((f) => said.some((x) => proves(x, f)))
  const chosen = hits.length
    ? facts
        .filter((f, i) => (i === 0 && iSay(f)) || hits.includes(f))
        .slice(0, 2)
    : facts.slice(0, 1)
  const main = chosen.map(say).join(' ')
  // The result they typed, or the "What changed?" answer from the same project. Both are their own words.
  const outcome = p.did.trim() || p.proof.changed.trim()
  const did = outcome ? say(outcome) : ''
  const result = did && !alike(main, did) ? did : ''
  /** Says "In a practice project" once, in front of what they did. */
  const placed = (sentence: string, name: string) =>
    (isPractice(p.proof)
      ? `In a practice project${name}, `
      : name
        ? `In my project${name}, `
        : '') + sentence
  const doing = iSay(chosen[0] ?? '')?.startsWith('I ')
  const bridge =
    !title || !proven
      ? ''
      : {
          simple: 'I have done something close to this.',
          confident: 'I have done this kind of work.',
          friendly: 'I have made something close to this.',
        }[p.tone]
  const skills = me.skills.slice(0, 3)
  const list = (x: string[]) =>
    x.length < 2
      ? x.join('')
      : `${x.slice(0, -1).join(', ')} and ${x.slice(-1).join()}`
  const proof = title
    ? [
        bridge,
        doing
          ? placed(main, `, ${title}`)
          : `My ${kind}, ${title}, is one example. ${main}`,
        result,
      ]
        .filter(Boolean)
        .join(' ')
    : [skills.length ? `I work with ${list(skills)}.` : '', result]
        .filter(Boolean)
        .join(' ')

  // Links
  const links = [
    seeWork && `You can see my work here: ${seeWork}`,
    cv && `My CV is here: ${cv}`,
  ].filter(Boolean) as string[]

  // Small ask
  const ask = !seeWork
    ? 'Can I send my portfolio?'
    : {
        call: 'Are you open to a short call this week?',
        send: cv ? 'Can I send you more of my work?' : 'Can I send you my CV?',
        follow: 'When is a good day for me to follow up?',
      }[p.ask]

  const paras = (...x: (string | false)[]) => x.filter(Boolean).join('\n\n')
  const sign = ['Thank you,', me.name, me.title].filter(Boolean).join('\n')

  const application = paras(
    hello,
    opening || [saw, needLine].filter(Boolean).join(' '),
    proof,
    links.join('\n'),
    ask,
    sign
  )

  // DM: four lines at most.
  const dmNeed = need ? ` who can ${need}` : ''
  const dmFirst = notice
    ? job
      ? `${saw} I noticed ${notice}.`
      : p.found === 'referral'
        ? `${saw} I noticed ${notice}.`
        : `I noticed ${notice}.`
    : job
      ? {
          job_place: `I saw you need ${post}${dmNeed}.`,
          linkedin: `I saw your LinkedIn post for ${post}${dmNeed}.`,
          dm: `I saw you need ${post}${dmNeed}.`,
          email: `I saw you need ${post}${dmNeed}.`,
          referral: `${who || 'Someone I know'} told me you need ${post}${dmNeed}.`,
        }[p.found]
      : p.found === 'referral'
        ? `${who || 'Someone I know'} told me about you. I noticed you need someone${dmNeed}.`
        : need
          ? `I noticed you need someone${dmNeed}.`
          : saw
  const dmMain = chosen[0] ? say(chosen[0]) : ''
  const dmResult = did && !alike(dmMain, did) ? did : ''
  const dmFact = short(dmMain, dmResult ? 110 : 130)
  const dmProof = title
    ? [
        !dmFact
          ? `My closest work is my ${kind}, ${title}.`
          : doing
            ? placed(dmFact, '')
            : `My ${kind}, ${title}, is one example. ${dmFact}`,
        dmResult,
      ]
        .filter(Boolean)
        .join(' ')
    : skills.length
      ? `I work with ${list(skills)}.`
      : ''
  const dm = [
    `${hello} ${dmFirst}`,
    [
      first &&
        (p.tone === 'confident' && able && need && (!job || !notice)
          ? `I am ${first}, and I can help.`
          : `I am ${first}.`),
      dmProof,
    ]
      .filter(Boolean)
      .join(' '),
    seeWork ? `See my work here: ${seeWork}` : cv ? `My CV: ${cv}` : '',
    ask.replace(' this week', ''),
  ]
    .filter(Boolean)
    .join('\n')

  // Email: says who they are first, because it lands with no profile beside it.
  const tools = clean(p.proof.tools)
    .split(/\s*,\s*/)
    .filter(Boolean)
  // No need to say the same title twice in two sentences.
  const sameTitle = role.toLowerCase().includes(me.title.toLowerCase())
  const intro = [
    `I am ${me.name || first}`,
    me.title && !sameTitle ? `, ${a(me.title)} ${me.title}` : '',
    me.city
      ? me.title && !sameTitle
        ? ` in ${me.city}`
        : `, based in ${me.city}`
      : '',
    '.',
  ].join('')
  const email = paras(
    hello,
    [intro, opening || saw].join(' '),
    [!opening && needLine, proof].filter(Boolean).join(' ') +
      (title && tools.length ? ` I used ${list(tools)}.` : ''),
    links.join('\n'),
    ask,
    sign
  )
  const subject = job
    ? `${role} role: ${me.name}`
    : `${cap(role)} for ${company}`

  // One follow up, short, with the same proof and one easy question.
  const followup = paras(
    hello,
    job
      ? `I wrote to you a few days ago about the ${role} role. I am still interested.`
      : notice
        ? `I wrote to you a few days ago because I noticed ${notice}.`
        : need
          ? `I wrote to you a few days ago about finding someone who can ${need}.`
          : `I wrote to you a few days ago about ${post}.`,
    seeWork
      ? title
        ? `In case you missed it, my ${kind}, ${title}, is here: ${goodLink(p.proof.link) || seeWork}`
        : `In case you missed it, my work is here: ${seeWork}`
      : title && `My closest work is my ${kind}, ${title}.`,
    job ? 'Is the role still open?' : 'Do you still need help with this?',
    ['Thank you,', first].filter(Boolean).join('\n')
  )

  // Points to say out loud, not a script to read.
  const points = [
    [`My name is ${me.name}`, me.title && `I am ${a(me.title)} ${me.title}`]
      .filter(Boolean)
      .join('. ') + (me.city ? ` in ${me.city}.` : '.'),
    skills.length > 0 && `I work mostly with ${list(skills)}.`,
    title && `One ${kind} I can talk about is ${title}. ${main}`.trim(),
    result,
    need &&
      (proven
        ? `You need someone who can ${need}, and that project shows how I do it.`
        : `You need someone who can ${need}, and that is the kind of work I want to do more of.`),
  ].filter(Boolean) as string[]
  const talk = points.map((x, i) => `${i + 1}. ${x}`).join('\n')

  return { application, dm, email, subject, followup, intro: talk }
}
