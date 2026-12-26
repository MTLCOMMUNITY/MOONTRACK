import { CLAIMS, LONG_NUMBER, SENSITIVE, wording } from '@/lib/cv/checks'
import { linkProblem } from '@/lib/cv/text'
import { guideFor } from '@/lib/cv/tracks'
import { isEmptyRow } from '@/lib/cv/types'
import { type Pf, showsLinkedIn, socialProblem, waNumber } from './types'

export type PfStep =
  | 'you'
  | 'skills'
  | 'about'
  | 'projects'
  | 'proof'
  | 'contact'
/** `fix` stops publishing. `tip` is advice they can ignore. */
export type PfNote = {
  level: 'fix' | 'tip'
  step: PfStep
  row?: string
  inline?: boolean
  text: string
}

const PHONE = /(?:\+?234|\b0)[\s-]?[789][01]\d(?:[\s-]?\d){7}\b/
const VAGUE =
  /\b(hard ?-?working|creative|motivated|passionate|team player|dedicated|fast learner)\b/i
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i

export function checkPf(pf: Pf): PfNote[] {
  const notes: PfNote[] = []
  const fix = (step: PfStep, text: string, row?: string) =>
    notes.push({ level: 'fix', step, text, row })
  const tip = (step: PfStep, text: string, row?: string) =>
    notes.push({ level: 'tip', step, text, row })
  /** Anyone can open this page, so nothing private may slip into the ordinary text. */
  const open = (step: PfStep, text: string, row?: string) => {
    if (/\bexample\s*:/i.test(text))
      fix(
        step,
        'This still has our example in it. Take it out and write your own words.',
        row
      )
    if (SENSITIVE.test(text) || LONG_NUMBER.test(text) || PHONE.test(text))
      fix(
        step,
        'Remove private numbers such as BVN, NIN, bank details or a phone number. Everyone with the link can read this.',
        row
      )
    else if (EMAIL.test(text) && !pf.showEmail)
      tip(
        step,
        'You typed an email here. Everyone with the link will see it. Use the Contact step instead, where you choose what shows.',
        row
      )
  }
  const link = (step: PfStep, url: string, row: string) => {
    const text = linkProblem(url)
    if (text) notes.push({ level: 'fix', step, text, row, inline: true })
  }

  if (pf.name.trim().length < 2) fix('you', 'Add your name.')
  if (!guideFor(pf.track)) fix('skills', 'Choose your track.')
  if (!pf.location.trim()) tip('you', 'Add your city and country.')
  if (!pf.headline.trim())
    fix('about', 'Add your main line: what you do and who it helps.')
  if (
    pf.level === 'none' &&
    guideFor(pf.track) &&
    pf.proof.every((p) => isEmptyRow(p))
  )
    tip(
      'skills',
      'You have not added any work yet. Choose Junior or Aspiring so your title does not claim too much.'
    )
  open('you', `${pf.name} ${pf.location}`)

  const about = pf.about.trim()
  if (!about)
    tip(
      'about',
      'Add two or three short lines about how you work, with one real example.'
    )
  else {
    if (about.length > 300 || about.split(/\s+/).length > 50)
      tip('about', 'Too long. Cut it to 2 or 3 short lines, about 300 letters.')
    if (CLAIMS.test(about) || /\b\d+\+?\s*years?\b/i.test(about))
      tip('about', 'You used a number. Keep it only if you can prove it.')
    wording(about).forEach((t) => tip('about', t))
    open('about', about)
  }
  const line = pf.headline.trim()
  if (line) {
    if (line.length < 20 || VAGUE.test(line))
      tip(
        'about',
        'Your main line could be about anyone. Say what you make and who it helps.'
      )
    if (CLAIMS.test(line) || /\b\d+\+?\s*years?\b/i.test(line))
      tip('about', 'You used a number. Keep it only if you can prove it.')
    wording(line).forEach((t) => tip('about', t))
    open('about', line)
  }
  if (pf.skills.length === 0) tip('skills', 'Add a few skills you can explain.')
  open('skills', pf.skills.join(' '))

  const projects = pf.projects.filter((p) => !isEmptyRow(p))
  if (projects.length === 0)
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
    if (!p.audience.trim())
      tip(
        'projects',
        'Say who it was for. Practice work is fine, just say so.',
        p.id
      )
    link('projects', p.link, p.id)
    if (!p.image)
      tip(
        'projects',
        'No picture yet. A screenshot makes people stop and look.',
        p.id
      )
    if (CLAIMS.test(`${p.made} ${p.changed}`))
      tip(
        'projects',
        'This number may sound made up. Keep it only if you can prove it in an interview.',
        p.id
      )
    wording(`${p.made} ${p.changed}`).forEach((t) => tip('projects', t, p.id))
    open(
      'projects',
      [p.title, p.made, p.audience, p.changed, p.tools].join(' '),
      p.id
    )
  }

  for (const p of pf.proof.filter((x) => !isEmptyRow(x))) {
    if (!p.what.trim()) fix('proof', 'Say what it was.', p.id)
    link('proof', p.link, p.id)
    if (CLAIMS.test(p.did))
      tip(
        'proof',
        'This number may sound made up. Keep it only if you can prove it in an interview.',
        p.id
      )
    if (/\b(senior|head|director|chief|ceo|cto|lead|principal)\b/i.test(p.what))
      tip('proof', 'This is a big title. Use the title you really had.', p.id)
    wording(p.did).forEach((t) => tip('proof', t, p.id))
    open('proof', [p.what, p.where, p.when, p.did].join(' '), p.id)
  }

  if (pf.showEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(pf.email.trim()))
    fix('contact', 'Add an email address that works, or switch it off.')
  if (pf.showWhatsapp && !waNumber(pf.whatsapp))
    fix(
      'contact',
      'This WhatsApp number does not look right. Try it with the country code, like +234 803 000 0000, or switch it off.'
    )
  // A link that is switched off cannot break the page, so it never stops publishing.
  const links = pf.links.filter((l) => l.show && l.url.trim())
  for (const l of links) {
    const text = socialProblem(l.kind, l.url)
    if (text)
      notes.push({
        level: 'fix',
        step: 'contact',
        text,
        row: l.id,
        inline: true,
      })
  }
  if (!pf.showEmail && !links.some((l) => l.kind === 'LinkedIn'))
    fix(
      'contact',
      'Add your LinkedIn or switch on your email, so employers can reach you.'
    )
  else if (!showsLinkedIn(pf))
    tip(
      'contact',
      'Your LinkedIn is not on your page. Most employers look for it first.'
    )
  // The same advice can come from several boxes. Say it once.
  return notes.filter(
    (n, i) =>
      notes.findIndex(
        (m) => m.step === n.step && m.text === n.text && m.row === n.row
      ) === i
  )
}
