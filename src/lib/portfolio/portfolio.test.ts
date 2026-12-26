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
  pfFromCv,
  readPf,
  socialProblem,
  tidySocial,
  blankPfLink,
  buildLine,
  nameCase,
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
/** From the CV, with the two things publishing needs. */
const ready = (o: Partial<Pf> = {}): Pf =>
  pf({ headline: 'I design screens for shops.', showEmail: true, ...o })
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
      headline: '',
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
  it('drops the old automatic headline, and keeps one they wrote', () => {
    const old = { ...pf(), headline: 'Junior Product Designer in Lagos' }
    expect(readPf(old).headline).toBe('')
    expect(readPf({ ...old, headline: 'I design apps' }).headline).toBe(
      'I design apps'
    )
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
  it('puts LinkedIn first, then email, and WhatsApp last', () => {
    const link = (kind: string, url: string, show = true) => ({
      ...blankPfLink(kind),
      url,
      show,
    })
    const all = pf({
      showEmail: true,
      showWhatsapp: true,
      links: [
        link('X', 'x.com/ada'),
        link('Instagram', 'instagram.com/hidden', false),
        link('GitHub', 'github.com/ada'),
        link('LinkedIn', 'linkedin.com/in/ada'),
      ],
    })
    const h = html(all)
    const order = [
      'linkedin.com/in/ada',
      'mailto:ada@x.com',
      'github.com/ada',
      'x.com/ada',
      'wa.me/234',
    ].map((x) => h.indexOf(x))
    expect(order.every((x) => x > 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(h).not.toContain('instagram.com')
    expect(readPf(JSON.parse(JSON.stringify(all))).links[1]?.show).toBe(false)
    // Links saved before the switch existed were always shown.
    expect(
      readPf({ links: [{ kind: 'GitHub', url: 'github.com/a' }] }).links[0]
        ?.show
    ).toBe(true)
  })
  it('keeps the agreed order, and lets the first pictured project lead', () => {
    const h = html(
      pf({
        headline: 'I design screens that help shops sell online.',
        showEmail: true,
        projects: [
          { ...blankPfProject(), title: 'Plain one', made: 'x' },
          { ...blankPfProject(), title: 'Pictured', made: 'y', image: pic },
        ],
      })
    )
    const order = [
      '<h1',
      'class="role"',
      'class="place"',
      'class="line"',
      'Send an email',
      '<li>Figma',
      '>Projects<',
      'Picture of Pictured',
      'Plain one',
      '>About me<',
      '>Experience and practice<',
      '>Contact Ada<',
      'behance.net',
    ].map((x) => h.indexOf(x))
    expect(order.every((x) => x > 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(h).toContain('shops <span>sell online.</span>')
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
      'aria-label="Contact"',
      'View project',
      'What changed',
      'Made for:',
      'class="me"',
    ])
      expect(h).not.toContain(gone)
    expect(h).toContain('class="mark"')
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
  it('has what WhatsApp, LinkedIn and X need to show a picture', () => {
    const h = html(pf({ headline: 'I design apps for shops' }), { share: pic })
    const tag = (name: string) =>
      h.match(new RegExp(`(?:property|name)="${name}" content="([^"]*)"`))?.[1]
    expect(tag('og:title')).toBe('Ada Obi, Junior Product Designer')
    expect(tag('twitter:title')).toBe(tag('og:title'))
    expect(tag('og:description')).toBe('I design apps for shops')
    expect(tag('og:url')).toBe('https://m.com/p/ada')
    expect(tag('og:image')).toMatch(
      /^https:\/\/m\.com\/p\/ada\/card\.jpg\?v=\w+$/
    )
    expect(tag('twitter:image')).toBe(tag('og:image'))
    expect(tag('twitter:card')).toBe('summary_large_image')
  })
  it('never says the title and place twice, even on pages published before', () => {
    const doc = toPage(pf())
    const want = {
      title: 'Junior Product Designer',
      place: 'Lagos, Nigeria',
      line: '',
    }
    expect(headerLines(doc)).toEqual(want)
    expect(
      headerLines({ ...doc, headline: 'Junior Product Designer in Lagos' })
    ).toEqual(want)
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
    expect(checkPf(ready()).filter((n) => n.level === 'fix')).toEqual([])
  })
  it('needs a main line and a way to reach them, and questions a vague line', () => {
    const fixes = (p: Pf) =>
      checkPf(p)
        .filter((n) => n.level === 'fix')
        .map((n) => n.step)
    expect(fixes(ready({ headline: ' ' }))).toEqual(['about'])
    expect(fixes(ready({ showEmail: false, showWhatsapp: true }))).toEqual([
      'contact',
    ])
    const li = { ...blankPfLink('LinkedIn'), url: 'linkedin.com/in/ada' }
    expect(fixes(ready({ showEmail: false, links: [li] }))).toEqual([])
    expect(says(ready({ headline: 'I am hardworking and creative' }))).toMatch(
      /could be about anyone/
    )
  })
  it('stops our own example text, and mentions a missing LinkedIn', () => {
    const left = ready({
      proof: [
        {
          ...(ready().proof[0] ?? {
            id: 'x',
            where: '',
            when: '',
            link: '',
            what: 'Intern',
          }),
          did: 'Put each task on its own line. Example: Edited two videos',
        },
      ],
    })
    expect(
      checkPf(left).some((n) => n.level === 'fix' && n.step === 'proof')
    ).toBe(true)
    expect(says(ready())).toMatch(/LinkedIn is not on your page/)
    const li = { ...blankPfLink('LinkedIn'), url: 'linkedin.com/in/ada' }
    expect(says(ready({ links: [li] }))).not.toMatch(/LinkedIn/)
    expect(says(ready({ links: [{ ...li, show: false }] }))).toMatch(/LinkedIn/)
  })
  it('builds the main line, and fixes small letters in a name', () => {
    const want =
      'I design phone screens for small shops, so they can sell online.'
    expect(
      buildLine('design phone screens', 'small shops', 'sell online')
    ).toBe(want)
    expect(
      buildLine(
        'I Design phone screens.',
        'for small shops,',
        'so they can Sell online!'
      )
    ).toBe(want)
    expect(buildLine('design', '', 'sell')).toBe('')
    expect(nameCase('ada obi-ọlá')).toBe('Ada Obi-Ọlá')
    expect(nameCase('Ada de Souza')).toBe('Ada de Souza')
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
    // A project without a link is complete, so nobody is told off for it.
    expect(
      says(pf({ projects: [{ ...blankPfProject(), title: 'x', made: 'y' }] }))
    ).not.toMatch(/link yet|View project/)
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
  it('turns a user name into a link, and catches the wrong site', () => {
    expect(tidySocial('Instagram', '@ada.obi')).toBe(
      'https://www.instagram.com/ada.obi'
    )
    expect(tidySocial('LinkedIn', 'ada-obi')).toBe(
      'https://www.linkedin.com/in/ada-obi'
    )
    expect(tidySocial('X', 'x.com/ada')).toBe('https://x.com/ada')
    expect(tidySocial('Other', 'ada.com')).toBe('https://ada.com')
    expect(socialProblem('LinkedIn', 'facebook.com/ada')).toMatch(
      /not a LinkedIn link/
    )
    expect(socialProblem('LinkedIn', 'linkedin.com')).toMatch(/your own page/)
    expect(socialProblem('LinkedIn', 'ng.linkedin.com/in/ada')).toBeNull()
    const bad = { ...blankPfLink('LinkedIn'), url: 'facebook.com/ada' }
    expect(checkPf(pf({ links: [bad] })).some((n) => n.level === 'fix')).toBe(
      true
    )
    expect(
      checkPf(ready({ links: [{ ...bad, show: false }] })).some(
        (n) => n.level === 'fix'
      )
    ).toBe(false)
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
