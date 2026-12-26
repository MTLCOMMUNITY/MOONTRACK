import { describe, expect, it } from 'vitest'
import { addFromPortfolio } from './from-portfolio'
import { LIMITS, readCv } from './types'

const page = 'https://m.com/p/ada'
const cv = (o = {}) => readCv({ name: 'Ada', track: 'product-design', ...o })
const project = (title: string, o = {}) => ({
  id: title,
  title,
  made: `Made ${title}`,
  ...o,
})
const pf = (o = {}) => ({
  projects: [
    project('Food app', { changed: 'Orders are faster' }),
    project('Logo'),
  ],
  links: [
    {
      id: 'a',
      kind: 'Instagram',
      url: 'https://instagram.com/ada',
      show: true,
    },
    { id: 'b', kind: 'LinkedIn', url: 'linkedin.com/in/ada', show: true },
  ],
  ...o,
})

describe('CV from portfolio', () => {
  it('brings every project, LinkedIn and the page link', () => {
    const r = addFromPortfolio(cv(), pf(), page)
    expect(r.cv.projects.map((p) => p.title)).toEqual(['Food app', 'Logo'])
    expect(r.cv.projects[0]?.made).toBe('Made Food app. Orders are faster.')
    expect(r.cv.links.map((l) => l.kind)).toEqual(['LinkedIn', 'Portfolio'])
    expect(r.cv.links[1]?.url).toBe(page)
    expect([r.projects, r.links, r.left]).toEqual([
      2,
      ['LinkedIn', 'Portfolio'],
      0,
    ])
    // The second time there is nothing left to add.
    const again = addFromPortfolio(r.cv, pf(), page)
    expect([again.projects, again.links]).toEqual([0, []])
    expect(again.cv).toBe(r.cv)
  })
  it('never changes what they wrote', () => {
    const mine = cv({
      projects: [project('food APP', { made: 'My own words' })],
      links: [
        { id: 'x', kind: 'LinkedIn', url: 'https://www.linkedin.com/in/other' },
      ],
    })
    const r = addFromPortfolio(mine, pf(), '')
    expect(r.cv.projects.map((p) => p.made)).toEqual([
      'My own words',
      'Made Logo',
    ])
    expect(r.cv.links).toEqual(mine.links)
  })
  it('swaps an old page link after the page is renamed, not somebody else’s site', () => {
    const links = [
      { id: 'x', kind: 'Portfolio', url: 'https://m.com/p/old' },
      { id: 'y', kind: 'Portfolio', url: 'https://ada.framer.website' },
    ]
    const r = addFromPortfolio(cv({ links }), {}, page)
    expect(r.cv.links.map((l) => l.url)).toEqual([
      page,
      'https://ada.framer.website',
    ])
  })
  it('says how many do not fit, and is safe with nothing', () => {
    const many = Array.from({ length: 8 }, (_, i) => project(`P${i}`))
    const r = addFromPortfolio(
      cv({ projects: [project('Mine')] }),
      pf({ projects: many }),
      ''
    )
    expect(r.cv.projects).toHaveLength(LIMITS.projects)
    expect(r.left).toBe(1)
    const empty = cv()
    expect(addFromPortfolio(empty, null, '').cv).toBe(empty)
  })
})
