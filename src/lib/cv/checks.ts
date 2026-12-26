import { linkProblem, webLink } from './text'
import { guideFor, titleFor } from './tracks'
import { type Cv, isEmptyRow } from './types'

/** `fix` stops the download. `tip` is advice they can ignore. */
export type Note = {
  level: 'fix' | 'tip'
  step: StepId
  /** The row it is about, so the form can show it in the right place. */
  row?: string
  /** Already shown right under its own box in the form. */
  inline?: boolean
  text: string
}
export type StepId =
  | 'about'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'education'
  | 'links'
  | 'summary'

const BIG_WORDS: [RegExp, string][] = [
  [/\bleverag(e|ed|es|ing)\b/i, 'used'],
  [/\butili[sz](e|ed|es|ing)\b/i, 'used'],
  [/\bspearhead(ed|ing)?\b/i, 'started'],
  [/\borchestrat(e|ed|es|ing)\b/i, 'planned'],
  [/\bfacilitat(e|ed|es|ing)\b/i, 'helped'],
  [/\bimplement(ed|ing)?\b/i, 'set up'],
  [/\bcollaborat(ed|ing) with\b/i, 'worked with'],
  [/\bstakeholders?\b/i, 'the people you worked with'],
  [/\boptimi[sz](e|ed|es|ing)\b/i, 'made better, and say how'],
  [/\b(results|detail)[- ](driven|oriented)\b/i, 'an example that shows it'],
  [/\bproven track record\b/i, 'one real example'],
  [
    /\b(cutting[- ]edge|state[- ]of[- ]the[- ]art|world[- ]class)\b/i,
    'the name of the tool',
  ],
  [/\b(synergy|synergies|holistic|paradigm)\b/i, 'plain words'],
  [
    /\b(highly motivated|dynamic|passionate|visionary|seasoned)\b/i,
    'what you can do',
  ],
]

export const CLAIMS =
  /\d[\d,.]*\s*(%|percent)|\b\d+\s?x\b|\b(million|billion)s?\b|[₦$€£]\s?\d|\b\d[\d,]{2,}\+?\s*(users|customers|clients|followers|sales|views|people|leads)\b/i

export const SENSITIVE = /\b(bvn|nin|account number|atm card|card number)\b/i
export const LONG_NUMBER = /(?<![\d+/=-])\d{10,11}(?![\d/])/

const FAKE_PLACE =
  /^(abc|xyz|test|n\/?a|none|nil|company|my company|company name|some company|client|a client|private|unknown|confidential)( (company|ltd|limited|inc|enterprises?))?\.?$/i

const thisMonth = () => new Date().toISOString().slice(0, 7)

export function wording(text: string): string[] {
  const out: string[] = []
  for (const [re, better] of BIG_WORDS) {
    const m = text.match(re)
    if (m)
      out.push(
        `“${m[0]}” can be hard to explain in an interview. Try: ${better}.`
      )
  }
  return out.slice(0, 2)
}

export function checkCv(cv: Cv): Note[] {
  const notes: Note[] = []
  const fix = (step: StepId, text: string, row?: string) =>
    notes.push({ level: 'fix', step, text, row })
  const tip = (step: StepId, text: string, row?: string) =>
    notes.push({ level: 'tip', step, text, row })
  const private_ = (step: StepId, text: string, row?: string) => {
    if (SENSITIVE.test(text) || LONG_NUMBER.test(text))
      fix(
        step,
        'Remove private numbers such as BVN, NIN or bank details. A CV never needs them.',
        row
      )
  }

  const badLink = (step: StepId, link: string, row: string) => {
    const text = linkProblem(link)
    if (text) notes.push({ level: 'fix', step, text, row, inline: true })
  }

  if (cv.name.trim().length < 2) fix('about', 'Add your full name.')
  else if (!/\s/.test(cv.name.trim()))
    tip('about', 'Add your surname too, so employers know what to call you.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cv.email.trim()))
    fix('about', 'Add an email address that works.')
  if (cv.phone.replace(/\D/g, '').length < 7)
    fix('about', 'Add a phone number.')
  if (!cv.location.trim()) tip('about', 'Add your city and country.')
  private_('about', `${cv.name} ${cv.location}`)

  if (!guideFor(cv.track)) fix('skills', 'Choose your track.')
  if (guideFor(cv.track) && cv.level === 'none' && cv.jobs.every(isEmptyRow))
    tip(
      'skills',
      'You have not added any work yet. Choose Junior or Aspiring so your title does not claim too much.'
    )
  if (cv.skills.length === 0) fix('skills', 'Add at least one skill.')
  else if (cv.skills.length < 4)
    tip('skills', 'Try to list 4 to 8 skills that you can really use.')
  else if (cv.skills.length > 10)
    tip(
      'skills',
      'That is a lot of skills. Keep the ones you can talk about in an interview.'
    )
  private_('skills', cv.skills.join(' '))

  const projects = cv.projects.filter((p) => !isEmptyRow(p))
  const jobs = cv.jobs.filter((j) => !isEmptyRow(j))
  if (projects.length + jobs.length === 0)
    fix('projects', 'Add at least one project. Practice projects count.')
  for (const p of projects) {
    if (!p.title.trim()) fix('projects', 'Give this project a name.', p.id)
    if (!p.made.trim()) fix('projects', 'Say what you made.', p.id)
    else if (p.made.trim().length < 30)
      tip(
        'projects',
        'Say a little more. What does it do, and what part did you do?',
        p.id
      )
    if (/\b(responsible for|my duties|in charge of)\b/i.test(p.made))
      tip(
        'projects',
        'This reads like a duty. Say what you made instead.',
        p.id
      )
    badLink('projects', p.link, p.id)
    if (!p.link.trim())
      tip(
        'projects',
        'No link yet. Employers trust a project more when they can open it.',
        p.id
      )
    if (!p.audience.trim())
      tip(
        'projects',
        'Say who it was for. Practice work is fine, just say so.',
        p.id
      )
    if (CLAIMS.test(p.made))
      tip(
        'projects',
        'You used a big number. Keep it only if you can show where it came from.',
        p.id
      )
    wording(p.made).forEach((t) => tip('projects', t, p.id))
    private_('projects', `${p.title} ${p.made} ${p.audience} ${p.tools}`, p.id)
  }

  for (const j of jobs) {
    if (!j.role.trim()) fix('experience', 'Add your role.', j.id)
    if (!j.company.trim())
      fix('experience', 'Add the company or client name.', j.id)
    else if (FAKE_PLACE.test(j.company.trim()))
      tip(
        'experience',
        'This name may look made up. Use the real name, or move this work to Projects.',
        j.id
      )
    if (!j.start)
      tip(
        'experience',
        'Add when you started. Missing dates make employers doubt it.',
        j.id
      )
    else if (j.start > thisMonth())
      fix('experience', 'The start date is in the future.', j.id)
    if (j.start && !j.current && !j.end)
      tip('experience', 'Add when it ended, or tick “I still work here”.', j.id)
    if (j.end && !j.current) {
      if (j.start && j.end < j.start)
        fix('experience', 'It ends before it starts. Check the dates.', j.id)
      else if (j.end > thisMonth())
        fix('experience', 'The end date is in the future.', j.id)
    }
    if (j.did.trim().length < 20)
      tip(
        'experience',
        'Say what you did. One or two real tasks are enough.',
        j.id
      )
    if (/\b(senior|head|director|chief|ceo|cto|lead|principal)\b/i.test(j.role))
      tip(
        'experience',
        'This is a big title. Employers may ask for proof, so use the title you really had.',
        j.id
      )
    if (CLAIMS.test(j.did))
      tip(
        'experience',
        'This number may sound made up. Keep it only if you can prove it in an interview.',
        j.id
      )
    wording(j.did).forEach((t) => tip('experience', t, j.id))
    private_('experience', `${j.role} ${j.company} ${j.did}`, j.id)
  }
  if (jobs.filter((j) => j.current).length > 2)
    tip(
      'experience',
      'You have three or more jobs you still do. Employers may ask how, so keep only the real ones.'
    )

  const schools = cv.education.filter((e) => !isEmptyRow(e))
  if (schools.length === 0)
    tip(
      'education',
      'No education added. Secondary school or a course is fine.'
    )
  for (const e of schools) {
    if (!e.school.trim()) fix('education', 'Add the school name.', e.id)
    private_('education', `${e.school} ${e.course}`, e.id)
  }
  for (const c of cv.certs.filter((x) => !isEmptyRow(x))) {
    if (!c.name.trim()) fix('education', 'Add the certificate name.', c.id)
    private_('education', `${c.name} ${c.issuer}`, c.id)
  }

  const links = cv.links.filter((l) => l.url.trim())
  for (const l of links) badLink('links', l.url, l.id)
  if (links.length === 0 && !projects.some((p) => webLink(p.link)))
    tip('links', 'No proof link yet. One link to your work helps a lot.')

  const s = cv.summary.trim()
  if (!s) tip('summary', 'No summary yet. Two simple lines are enough.')
  else {
    if (s.length > 300 || s.split(/\s+/).length > 50)
      tip(
        'summary',
        'Too long. Cut it to 2 or 3 short lines, about 300 letters.'
      )
    if (CLAIMS.test(s) || /\b\d+\+?\s*years?\b/i.test(s))
      tip('summary', 'You used a number. Keep it only if you can prove it.')
    const role = guideFor(cv.track)?.role ?? ''
    const title = titleFor(cv)
    if (
      role &&
      title !== role &&
      s.toLowerCase().includes(role.toLowerCase())
    ) {
      const before = s.slice(0, s.toLowerCase().indexOf(role.toLowerCase()))
      if (!/\b(junior|aspiring)\s*$/i.test(before))
        tip(
          'summary',
          `Your title is ${title}, but your summary says ${role}. Make them match.`
        )
    }
    wording(s).forEach((t) => tip('summary', t))
    private_('summary', s)
  }
  return notes
}
