import { describe, expect, it } from 'vitest'
import { blankJob, blankProject, newId, readCv } from '@/lib/cv/types'
import { checkPf } from './checks'
import { headerLines, renderPortfolio } from './render.js'
import {
  type Pf,
  addFromCv,
  blankPfProject,
  hasCv,
  isLive,
  patchHeader,
  pfFromCv,
  readPf,
  slugFor,
  toPage,
  waNumber,
} from './types'

const cv = {
  ...readCv({ name: 'Ada Obi', email: 'ada@x.com', phone: '0803 000 0000' }),
  location: 'Lagos, Nigeria',
  track: 'product-design' as const,
  skills: ['Figma'],
  projects: [
    {
      ...blankProject(),
      title: 'Food app',
      made: 'Designed 8 screens for ordering food and paying.',
      audience: 'Practice project',
      tools: 'Figma',
      link: 'behance.net/ada/food',
    },
  ],
  jobs: [
    {
      ...blankJob(),
      role: 'Design intern',
      company: 'Bright Shop',
      start: '2026-01',
      current: true,
      did: 'Made posters.',
    },
  ],
  links: [{ id: 'a', kind: 'Behance', url: 'behance.net/ada' }],
  summary: 'Junior Product Designer in Lagos.',
}
const pf = (o: Partial<Pf> = {}): Pf => ({ ...pfFromCv(cv, {}), ...o })
const pic = `${'a'.repeat(8)}-aaaa-aaaa-aaaa-${'a'.repeat(12)}/abcdef123.jpg`
const html = (p: Pf, extra = {}) =>
  renderPortfolio(
    { ...toPage(p), ...extra },
    { url: 'https://m.com/p/ada', picture: (x) => `https://s.co/${x}` }
  )
const says = (p: Pf) =>
  checkPf(p)
    .map((n) => n.text)
    .join(' ')

describe('from the CV', () => {
  it('brings everything across, with contact hidden', () => {
    const p = pf()
    expect(p).toMatchObject({
      name: 'Ada Obi',
      headline: 'Junior Product Designer in Lagos',
      skills: ['Figma'],
      email: 'ada@x.com',
      whatsapp: '0803 000 0000',
      showEmail: false,
      showWhatsapp: false,
    })
    expect(p.projects[0]).toMatchObject({
      title: 'Food app',
      tools: 'Figma',
      link: 'behance.net/ada/food',
      changed: '',
      image: '',
    })
    expect(p.proof[0]).toMatchObject({
      what: 'Design intern',
      where: 'Bright Shop',
      when: 'Jan 2026 to now',
    })
    expect(p.links).toHaveLength(1)
    expect([hasCv(cv), hasCv(null), hasCv({ name: 'x' })]).toEqual([
      true,
      false,
      false,
    ])
  })
  it('adds only what is new later, and never changes what is there', () => {
    const mine = pf({
      about: 'My own words',
      projects: [
        { ...blankPfProject(), title: 'food APP', made: 'Mine', image: pic },
      ],
    })
    const same = addFromCv(mine, cv)
    expect(same.added).toBe(0)
    expect(same.pf.projects).toEqual(mine.projects)
    const more = addFromCv(mine, {
      ...cv,
      projects: [...cv.projects, { ...blankProject(), title: 'New one' }],
      skills: ['figma', 'Wireframes'],
    })
    expect(more.added).toBe(2)
    expect(more.pf.projects.map((p) => p.title)).toEqual([
      'food APP',
      'New one',
    ])
    expect(more.pf.about).toBe('My own words')
  })
  it('keeps the headline in step until they write their own', () => {
    expect(patchHeader(pf(), { level: 'aspiring' }).headline).toBe(
      'Aspiring Product Designer in Lagos'
    )
    expect(
      patchHeader(pf({ headline: 'I design apps' }), { level: 'aspiring' })
        .headline
    ).toBeUndefined()
  })
})

describe('the public page', () => {
  it('never contains a hidden email or number', () => {
    const h = html(pf())
    expect(h).not.toMatch(/ada@x\.com|803|wa\.me|mailto/)
    const on = html(pf({ showEmail: true, showWhatsapp: true }))
    expect(on).toContain('https://wa.me/2348030000000')
    expect(on).toContain('mailto:ada@x.com')
  })
  it('leaves out empty parts', () => {
    const h = html(
      pf({
        about: '',
        skills: [],
        proof: [],
        links: [],
        projects: [{ ...blankPfProject(), title: 'Only', made: 'One thing' }],
      })
    )
    for (const gone of [
      '>Skills<',
      'Experience and practice',
      'aria-label="About"',
      'aria-label="Links"',
      'View project',
      'What changed',
      'For:',
      'Tools:',
      'class="me"',
    ])
      expect(h).not.toContain(gone)
    expect(h).toContain('class="pic blank"')
  })
  it('cannot be used to run code or load outside pictures', () => {
    const bad = '"><script>alert(1)</script>'
    const h = html(pf({ name: bad, headline: bad, about: bad }), {
      projects: [
        {
          title: bad,
          made: bad,
          link: 'javascript:alert(1)',
          image: 'https://evil.com/x.jpg',
        },
      ],
      links: [{ kind: bad, url: 'https://a.com/"onload="x' }],
      photo: '../../x',
      email: 'a"onx@x.com',
      whatsapp: '1"2',
    })
    expect(h).not.toMatch(/<script|javascript:|evil\.com|\.\.\/|"onload|onx@/)
  })
  it('has no dashes, divider lines or scripts, and is small', () => {
    const h = html(pf({ about: 'I design – and test - apps' }))
    expect(h.replace(/<style>[\s\S]*<\/style>/, '')).not.toMatch(
      /[–—]|<hr|<script/
    )
    expect(h).toContain('I design, and test, apps')
    expect(h).not.toMatch(/border(-top|-bottom)?:\s*\d/)
    expect(h.length).toBeLessThan(12_000)
  })
  it('has what WhatsApp needs to show a picture', () => {
    const h = html(pf(), { share: pic })
    expect(h).toContain(
      `<meta property="og:image" content="https://s.co/${pic}">`
    )
    expect(h).toContain(
      '<meta property="og:title" content="Ada Obi, Junior Product Designer in Lagos">'
    )
  })
  it('does not repeat the title or place', () => {
    expect(headerLines(toPage(pf()))).toEqual({
      head: 'Junior Product Designer in Lagos',
      title: '',
      place: '',
    })
    expect(headerLines(toPage(pf({ headline: 'I make simple apps' })))).toEqual(
      {
        head: 'I make simple apps',
        title: 'Junior Product Designer',
        place: 'Lagos, Nigeria',
      }
    )
  })
  it('knows when the page online is out of date', () => {
    const p = pf()
    const stored = JSON.parse(
      JSON.stringify(
        Object.fromEntries(
          Object.entries({ ...toPage(p), share: pic }).reverse()
        )
      )
    )
    expect(isLive(p, stored)).toBe(true)
    expect(isLive({ ...p, about: 'New' }, stored)).toBe(false)
    expect(isLive(p, null)).toBe(false)
  })
})

describe('checks', () => {
  it('lets an honest page through', () => {
    expect(checkPf(pf()).filter((n) => n.level === 'fix')).toEqual([])
  })
  it('stops private numbers and wrong contact details, and warns about claims', () => {
    for (const about of [
      'My BVN is 22123456789',
      'Call me on 0803 123 4567',
      '+234 803-123-4567',
    ])
      expect(checkPf(pf({ about })).some((n) => n.level === 'fix')).toBe(true)
    expect(says(pf({ showWhatsapp: true, whatsapp: '12345' }))).toMatch(
      /does not look right/
    )
    expect(says(pf({ showEmail: true, email: 'ada' }))).toMatch(
      /email address that works/
    )
    expect(
      says(
        pf({
          projects: [
            {
              ...blankPfProject(),
              title: 'x',
              made: 'y',
              changed: 'Sales grew 300%',
            },
          ],
        })
      )
    ).toMatch(/made up/)
    expect(
      says(pf({ projects: [{ ...blankPfProject(), title: 'x', made: 'y' }] }))
    ).toMatch(/No link yet/)
    expect(says(pf({ about: 'word '.repeat(70) }))).toMatch(/Too long/)
  })
  it('reads WhatsApp numbers the way people type them', () => {
    for (const n of [
      '08030000000',
      '+234 803 000 0000',
      '234 0803 000 0000',
      '8030000000',
      '00234 803 000 0000',
    ])
      expect(waNumber(n)).toBe('2348030000000')
    expect(waNumber('+44 7700 900123')).toBe('447700900123')
    for (const n of ['', '12345', 'abc', '0803']) expect(waNumber(n)).toBeNull()
  })
  it('makes clean links and opens broken drafts', () => {
    expect(slugFor('Olùwaṣẹ́gun  Ade-Bello')).toBe('oluwasegunadebello')
    const r = readPf({
      showEmail: 'yes',
      projects: [null, { title: 5 }],
      track: 'x',
      skills: [1],
    })
    expect(r).toMatchObject({ showEmail: false, track: '', skills: [] })
    expect(r.projects).toHaveLength(2)
    expect(newId()).toBeTruthy()
  })
})
