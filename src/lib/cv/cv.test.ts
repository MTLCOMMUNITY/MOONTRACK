import { describe, expect, it } from 'vitest'
import { checkCv } from './checks'
import { type Op, layoutCv, monthsWorked } from './layout'
import { clean, fileName, lines, printable, webLink } from './text'
import { GUIDES, summaryIdeas } from './tracks'
import { type Cv, blankJob, blankProject, readCv } from './types'

const measure = (s: string, _w: unknown, size: number) => s.length * size * 0.52
const cv = (o: Partial<Cv> = {}): Cv => ({
  ...readCv({ name: 'Ada Obi', email: 'ada@test.com', phone: '0803 000 0000' }),
  location: 'Lagos, Nigeria',
  track: 'product-design',
  skills: ['Figma', 'Wireframes', 'Prototypes', 'User flows'],
  projects: [
    {
      ...blankProject(),
      title: 'Food app',
      made: 'Designed 8 phone screens for ordering food and paying.',
      audience: 'Practice project',
      tools: 'Figma',
      link: 'behance.net/ada/food',
    },
  ],
  summary: 'Product Designer in Lagos. Designs simple screens.',
  ...o,
})
const text = (p: Op[][]) =>
  p
    .flat()
    .map((o) => (o.t === 'text' ? o.s : ''))
    .join('\n')
const says = (c: Cv, step?: string) =>
  checkCv(c)
    .filter((n) => !step || n.step === step)
    .map((n) => n.text)
    .join(' ')

describe('CV text', () => {
  it('removes dashes but keeps hyphens inside names and phone numbers', () => {
    expect(clean('Built a site – fast — clean - simple')).toBe(
      'Built a site, fast, clean, simple'
    )
    expect(clean('2023-2025')).toBe('2023 to 2025')
    expect(clean('2023 – now')).toBe('2023 to now')
    expect(clean('Ade-Bello')).toBe('Ade-Bello')
    expect(printable('0803-123-4567')).toBe('0803-123-4567')
    expect(lines('- one\n\n• two\n* three')).toEqual(['one', 'two', 'three'])
  })
  it('keeps Nigerian letters and drops emoji', () => {
    expect(clean('Olùwaṣẹ́gun Ọládípọ̀ ₦5,000 🎉')).toBe(
      'Olùwaṣẹ́gun Ọládípọ̀ ₦5,000'
    )
    expect(clean('s\u0329e\u0329')).toBe('ṣẹ')
  })
  it('names the file and checks links', () => {
    expect(fileName(' Ada  Obi ')).toBe('Ada Obi CV.pdf')
    expect(fileName('A/B: C')).toBe('AB C CV.pdf')
    expect(webLink('behance.net/ada')).toBe('https://behance.net/ada')
    for (const bad of [
      'javascript:alert(1)',
      'hello',
      'my link here',
      'mailto:a@b.com',
    ])
      expect(webLink(bad)).toBeUndefined()
  })
})

describe('CV checks', () => {
  it('lets a simple honest CV through', () => {
    expect(checkCv(cv()).filter((n) => n.level === 'fix')).toEqual([])
  })
  it('warns about a missing link, a long summary and big words', () => {
    const p = {
      ...cv().projects[0],
      link: '',
      made: 'Leveraged Figma to make screens for ordering food.',
    }
    expect(says(cv({ projects: [p] }))).toMatch(/No link yet/)
    expect(says(cv({ projects: [p] }))).toMatch(/“Leveraged”.*used/)
    expect(says(cv({ summary: 'word '.repeat(60) }), 'summary')).toMatch(
      /Too long/
    )
  })
  it('questions experience that sounds made up', () => {
    const j = {
      ...blankJob(),
      role: 'Senior Designer',
      company: 'ABC Company',
      start: '2024-05',
      end: '2023-01',
      did: 'Increased sales by 300% for the team.',
    }
    const s = says(cv({ jobs: [j] }), 'experience')
    expect(s).toMatch(/look made up/)
    expect(s).toMatch(/ends before it starts/)
    expect(s).toMatch(/sound made up/)
    expect(s).toMatch(/big title/)
  })
  it('stops private numbers', () => {
    for (const bad of ['My BVN is ready', 'Call 22123456789 now please'])
      expect(checkCv(cv({ summary: bad })).some((n) => n.level === 'fix')).toBe(
        true
      )
  })
})

describe('Summary ideas', () => {
  it('uses only what they typed, in every track, with no dashes', () => {
    for (const track of Object.keys(GUIDES) as Cv['track'][]) {
      const ideas = summaryIdeas(cv({ track }))
      expect(ideas).toHaveLength(2)
      for (const i of ideas) {
        expect(i).not.toMatch(/undefined|[–—]|\s{2}/)
        expect(
          checkCv(cv({ track, summary: i })).filter((n) => n.step === 'summary')
        ).toEqual([])
      }
    }
    expect(
      summaryIdeas(cv({ projects: [], skills: [], location: '' }))
    ).toEqual([
      'Product Designer. Designs app and website screens that are easy to use.',
    ])
  })
  it('gives examples that pass our own checks', () => {
    for (const [track, g] of Object.entries(GUIDES)) {
      const c = cv({
        track: track as Cv['track'],
        projects: [
          {
            ...blankProject(),
            ...g.project,
            audience: 'Practice project',
            link: 'a.com/x',
          },
        ],
        jobs: [
          {
            ...blankJob(),
            role: 'Intern',
            company: 'Bright Shop',
            start: '2026-01',
            current: true,
            did: g.did,
          },
        ],
      })
      expect(checkCv(c).filter((n) => n.step !== 'education')).toEqual([])
      expect([g.does, g.did, ...g.skills, g.project.made].join()).not.toMatch(
        /[–—]| - /
      )
    }
  })
})

describe('CV pages', () => {
  it('fits an entry level CV on one page, with real links', () => {
    const pages = layoutCv(cv(), measure)
    expect(pages).toHaveLength(1)
    expect(
      pages
        .flat()
        .some(
          (o) => o.t === 'text' && o.link === 'https://behance.net/ada/food'
        )
    ).toBe(true)
  })
  it('puts projects first until there is a year of work', () => {
    const job = {
      ...blankJob(),
      role: 'Assistant',
      company: 'Shop',
      start: '2024-01',
      end: '2024-03',
      did: 'x',
    }
    expect(monthsWorked(cv({ jobs: [job] }))).toBe(3)
    const at = (c: Cv) => {
      const t = text(layoutCv(c, measure))
      return t.indexOf('Projects') < t.indexOf('Experience')
    }
    expect(at(cv({ jobs: [job] }))).toBe(true)
    expect(at(cv({ jobs: [{ ...job, end: '2025-06' }] }))).toBe(false)
  })
  it('shows the newest job first', () => {
    const job = (company: string, o: object) => ({
      ...blankJob(),
      role: 'Helper',
      company,
      did: 'x',
      ...o,
    })
    const jobs = [
      job('Old', { start: '2020-01', end: '2020-05' }),
      job('Now', { start: '2025-01', current: true }),
      job('Mid', { start: '2023-01', end: '2023-05' }),
    ]
    const t = text(layoutCv(cv({ jobs }), measure))
    expect(t.indexOf('Now')).toBeLessThan(t.indexOf('Mid'))
    expect(t.indexOf('Mid')).toBeLessThan(t.indexOf('Old'))
  })
  it('never cuts text off the page', () => {
    const long = 'Made a long page with many words that keep going. '.repeat(7)
    const many = cv({
      projects: Array.from({ length: 5 }, () => ({
        ...blankProject(),
        title: 'T'.repeat(200),
        made: long,
        link: 'a.com/' + 'x'.repeat(300),
      })),
    })
    for (const o of layoutCv(many, measure).flat())
      if (o.t === 'text') {
        expect(o.x + o.width).toBeLessThanOrEqual(546)
        expect(o.y).toBeLessThan(800)
      }
  })
  it('opens an old or broken draft safely', () => {
    const c = readCv({
      name: 5,
      projects: [null, { title: 'x', extra: 1 }],
      skills: 'no',
      jobs: [{ current: 'yes' }],
    })
    expect([
      c.name,
      c.projects[1].title,
      c.projects[1].made,
      c.skills.length,
      c.jobs[0].current,
    ]).toEqual(['', 'x', '', 0, false])
    expect(c.projects[0].id).toBeTruthy()
  })
})
