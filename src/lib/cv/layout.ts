import { clean, lines, monthName, printable, shortLink, webLink } from './text'
import { guideFor } from './tracks'
import { type Cv, type Job, isEmptyRow } from './types'

/** The preview and the PDF both draw this same list, so what they see is what they download. */
export type Weight = 'regular' | 'semibold' | 'bold'
export type Op =
  | {
      t: 'text'
      x: number
      y: number
      s: string
      size: number
      w: Weight
      color: string
      link?: string
      width: number
    }
  | {
      t: 'rect'
      x: number
      y: number
      width: number
      height: number
      color: string
    }
export type Measure = (s: string, w: Weight, size: number) => number

export const PAGE = { width: 595.28, height: 841.89 }
const M = { x: 50, top: 48, bottom: 46 }
const INK = '#1c1f26'
const GREY = '#555b66'
const YELLOW = '#e9bf5f'

type Block = { height: number; ops: Op[]; heading?: boolean }

function wrap(
  s: string,
  w: Weight,
  size: number,
  max: number,
  measure: Measure
) {
  const out: string[] = []
  let line = ''
  for (let word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (measure(next, w, size) <= max) {
      line = next
      continue
    }
    if (line) out.push(line)
    // A very long word or link is split so it never runs off the page.
    while (measure(word, w, size) > max) {
      let n = word.length - 1
      while (n > 1 && measure(word.slice(0, n), w, size) > max) n--
      out.push(word.slice(0, n))
      word = word.slice(n)
    }
    line = word
  }
  if (line) out.push(line)
  return out
}

function blocksFor(cv: Cv, k: number, measure: Measure): Block[] {
  const width = PAGE.width - M.x * 2
  const size = 10.5 * k
  const blocks: Block[] = []

  /** Collects lines from the top of a block downwards. */
  const draw = () => {
    const ops: Op[] = []
    let y = 0
    return {
      ops,
      gap: (n: number) => (y += n * k),
      text(
        s: string,
        o: {
          w?: Weight
          size?: number
          color?: string
          link?: string
          indent?: number
          lead?: number
        } = {}
      ) {
        const w = o.w ?? 'regular'
        const z = o.size ?? size
        const h = o.lead ?? z * 1.42
        for (const l of wrap(s, w, z, width - (o.indent ?? 0), measure)) {
          ops.push({
            t: 'text',
            x: M.x + (o.indent ?? 0),
            y: y + z * 1.05,
            s: l,
            size: z,
            w,
            color: o.color ?? INK,
            link: o.link,
            width: measure(l, w, z),
          })
          y += h
        }
      },
      /** A title on the left and a date on the right. The date drops below if they would touch. */
      pair(left: string, right: string) {
        const rw = right ? measure(right, 'regular', size * 0.95) : 0
        const fits = measure(left, 'semibold', size) + rw + 14 <= width
        if (right && fits)
          ops.push({
            t: 'text',
            x: M.x + width - rw,
            y: y + size * 1.05,
            s: right,
            size: size * 0.95,
            w: 'regular',
            color: GREY,
            width: rw,
          })
        this.text(left, { w: 'semibold' })
        if (right && !fits) this.text(right, { color: GREY, size: size * 0.95 })
      },
      points(s: string) {
        const ls = lines(s)
        for (const l of ls) {
          if (ls.length > 1)
            ops.push({
              t: 'rect',
              x: M.x + 1,
              y: y + size * 0.62,
              width: 2.6 * k,
              height: 2.6 * k,
              color: GREY,
            })
          this.text(l, { indent: ls.length > 1 ? 12 : 0 })
        }
      },
      rect: (x: number, dy: number, w: number, h: number, color: string) =>
        ops.push({ t: 'rect', x, y: y + dy, width: w, height: h, color }),
      done: (heading = false) => blocks.push({ height: y, ops, heading }),
    }
  }

  const heading = (s: string) => {
    const d = draw()
    d.gap(13)
    d.text(s, { w: 'bold', size: 11.5 * k, lead: 16 * k })
    d.rect(M.x, 0, width, 0.7, '#dcdfe4')
    d.rect(M.x, -0.6, 34 * k, 1.9, YELLOW)
    d.gap(6)
    d.done(true)
  }

  const top = draw()
  top.text(clean(cv.name) || 'Your name', {
    w: 'bold',
    size: 23 * k,
    lead: 29 * k,
  })
  const role = guideFor(cv.track)?.role
  top.gap(2)
  if (role)
    top.text(role, { size: 12 * k, color: GREY, w: 'semibold', lead: 18 * k })
  top.gap(3)
  top.rect(M.x, 0, 44 * k, 3 * k, YELLOW)
  top.gap(10)
  const contact = [
    printable(cv.phone),
    printable(cv.email),
    clean(cv.location),
  ].filter(Boolean)
  if (contact.length)
    top.text(contact.join('   |   '), { color: GREY, size: size * 0.96 })
  for (const l of cv.links) {
    const url = webLink(l.url)
    if (url) {
      const label = l.kind === 'Other' ? '' : `${l.kind}: `
      top.text(label + printable(shortLink(url)), {
        color: GREY,
        size: size * 0.96,
        link: url,
      })
    }
  }
  top.done()

  const summary = lines(cv.summary).join(' ')
  if (summary) {
    heading('Summary')
    const d = draw()
    d.text(summary)
    d.done()
  }
  if (cv.skills.length) {
    heading('Skills')
    const d = draw()
    d.text(cv.skills.map(clean).filter(Boolean).join(', '))
    d.done()
  }

  const projects = () => {
    const rows = cv.projects.filter((p) => !isEmptyRow(p))
    if (!rows.length) return
    heading('Projects')
    rows.forEach((p, i) => {
      const d = draw()
      if (i) d.gap(7)
      d.text(clean(p.title) || 'Project', { w: 'semibold' })
      d.points(p.made)
      const facts = [
        p.audience && `For: ${clean(p.audience)}`,
        p.tools && `Tools: ${clean(p.tools)}`,
      ].filter(Boolean)
      if (facts.length)
        d.text(facts.join('   |   '), { color: GREY, size: size * 0.95 })
      const url = webLink(p.link)
      if (url)
        d.text(printable(shortLink(url)), {
          color: GREY,
          size: size * 0.95,
          link: url,
        })
      d.done()
    })
  }
  const experience = () => {
    // Newest first, whatever order they were typed in.
    const when = (j: Job) =>
      `${j.current ? '9999' : j.end || j.start} ${j.start}`
    const rows = cv.jobs
      .filter((j) => !isEmptyRow(j))
      .sort((a, b) => (when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0))
    if (!rows.length) return
    heading('Experience')
    rows.forEach((j, i) => {
      const d = draw()
      if (i) d.gap(7)
      const to = j.current ? 'now' : monthName(j.end)
      const dates = [monthName(j.start), to].filter(Boolean).join(' to ')
      d.pair(
        [clean(j.role), clean(j.company)].filter(Boolean).join(', '),
        dates
      )
      d.points(j.did)
      d.done()
    })
  }
  // Someone with a year of real work leads with it. Everyone else leads with projects.
  if (monthsWorked(cv) >= 12) {
    experience()
    projects()
  } else {
    projects()
    experience()
  }

  const schools = cv.education.filter((e) => !isEmptyRow(e))
  if (schools.length) {
    heading('Education')
    schools.forEach((e, i) => {
      const d = draw()
      if (i) d.gap(4)
      d.pair(clean(e.course) || clean(e.school), clean(e.year))
      if (e.course.trim() && e.school.trim())
        d.text(clean(e.school), { color: GREY })
      d.done()
    })
  }
  const certs = cv.certs.filter((c) => !isEmptyRow(c))
  if (certs.length) {
    heading('Certifications')
    for (const c of certs) {
      const d = draw()
      d.pair(
        [clean(c.name), clean(c.issuer)].filter(Boolean).join(', '),
        clean(c.year)
      )
      d.done()
    }
  }
  return blocks
}

export function monthsWorked(cv: Cv) {
  const now = new Date().toISOString().slice(0, 7)
  const n = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5))
  return cv.jobs.reduce((sum, j) => {
    const end = j.current ? now : j.end
    return j.start && end && end >= j.start
      ? sum + n(end) - n(j.start) + 1
      : sum
  }, 0)
}

function paginate(blocks: Block[]): Op[][] {
  const room = PAGE.height - M.top - M.bottom
  const pages: Op[][] = [[]]
  let y = 0
  blocks.forEach((b, i) => {
    // A heading never sits alone at the bottom of a page.
    const next = b.heading ? (blocks.slice(i + 1, i + 2)[0]?.height ?? 0) : 0
    if (y > 0 && y + b.height + next > room) {
      pages.push([])
      y = 0
    }
    const at = M.top + y
    pages[pages.length - 1]?.push(...b.ops.map((o) => ({ ...o, y: o.y + at })))
    y += b.height
  })
  return pages
}

/** One page when it can fit with slightly smaller text, still easy to read. Otherwise as few as possible. */
export function layoutCv(cv: Cv, measure: Measure): Op[][] {
  const tries = [1, 0.96, 0.92].map((k) => paginate(blocksFor(cv, k, measure)))
  return (
    tries.find((p) => p.length === 1) ??
    tries.find((p) => p.length === 2) ??
    tries[tries.length - 1]
  )
}
