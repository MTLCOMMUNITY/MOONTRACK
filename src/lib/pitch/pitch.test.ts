import { describe, expect, it } from 'vitest'
import { readCv } from '@/lib/cv/types'
import { checkPitch, checkText, copiesJob, wordCount } from './checks'
import { NEEDS, yearsAsked } from './needs'
import {
  type Me,
  type Pitch,
  KINDS,
  NO_PROOF,
  TONES,
  blankPitch,
  meFrom,
  readPitch,
} from './types'
import {
  bestProject,
  iSay,
  isProven,
  matchNeeds,
  needsIn,
  suggestNeed,
  suggestNotice,
  tidyNeed,
  writePitch,
  writeThanks,
} from './write'

const cv = {
  ...readCv({ name: 'Ada Obi', location: 'Lagos, Nigeria' }),
  track: 'product-design',
  skills: ['Figma', 'Wireframes', 'Prototypes'],
  projects: [
    {
      id: 'a',
      title: 'Church flyer set',
      made: 'Made 4 flyers for a youth event.',
      audience: 'A friend or family business',
      tools: 'Canva',
      link: '',
    },
    {
      id: 'b',
      title: 'Food delivery app screens',
      made: 'Designed 8 phone screens for ordering food, from choosing a meal to paying. Tested them with 3 friends and made the pay button easier to find.',
      audience: 'Practice project',
      tools: 'Figma, FigJam',
      link: 'behance.net/ada',
    },
  ],
}
const me: Me = meFrom(
  {
    name: null,
    email: null,
    cv,
    portfolio: null,
    slug: 'adaobi',
    cv_link: null,
    pitch: null,
  },
  'https://m.com'
)
const asks = `We are hiring a Junior Product Designer.
- 3+ years experience
- Strong knowledge of Figma and mobile app design
- Conduct usability testing with users
- Knowledge of design systems and SEO`
const pitch = (o: Partial<Pitch> = {}): Pitch => {
  const p = {
    ...blankPitch(me),
    role: 'Junior Product Designer',
    company: 'Paystack',
    asks,
    ...o,
  }
  p.proof = o.proof ?? bestProject(p.asks, me) ?? NO_PROOF
  return { ...p, need: o.need ?? suggestNeed(p, me) }
}
const says = (p: Pitch) =>
  checkPitch(p, me)
    .map((n) => n.text)
    .join(' ')

describe('reading the job', () => {
  it('finds what they ask for, and says it in words that match again', () => {
    const m = matchNeeds(pitch(), me)
    expect(m.shown.map((x) => x.id)).toEqual([
      'mobile',
      'usability',
      'figma',
      'uiux',
    ])
    expect(m.missing.map((x) => x.id)).toEqual(['system', 'seo'])
    for (const x of NEEDS) {
      expect(needsIn(x.can)).toContain(x)
      expect(x.can).not.toMatch(/[-–—]/)
    }
    expect(yearsAsked(asks)).toBe(3)
    expect(yearsAsked('1-2 years')).toBe(1)
    expect(yearsAsked('no years')).toBe(0)
  })
  it('picks the project that fits, and leads with what it proves', () => {
    expect(pitch().proof.title).toBe('Food delivery app screens')
    expect(pitch().need).toBe(
      'design clear phone screens and test screens with real people'
    )
    expect(isProven(pitch())).toBe(true)
    expect(isProven(pitch({ need: 'run paid ads' }))).toBe(false)
    // Naming a website once does not mean they ran its pages.
    expect(
      matchNeeds(
        pitch({
          asks: 'manage our social media pages',
          proof: { ...NO_PROOF, title: 'x', made: 'Edited a video for TikTok' },
        }),
        me
      ).shown
    ).toEqual([])
  })
  it('tidies what they type', () => {
    expect(tidyNeed('I need someone to make my reels shorter.')).toBe(
      'make my reels shorter'
    )
    expect(tidyNeed('They need someone who can Edit videos')).toBe(
      'edit videos'
    )
    expect(iSay('Successfully designed 8 screens')).toBe(
      'I designed 8 screens.'
    )
    expect(iSay('I built it.')).toBe('I built it.')
    expect(iSay('It has a login')).toBeNull()
  })
})

describe('the pitches', () => {
  it('follow notice, proof, link, small ask in every tone', () => {
    for (const { id: tone } of TONES)
      for (const kind of ['application', 'dm', 'email'] as const) {
        const t = writePitch(pitch({ tone }), me)
        const order = [
          'Paystack',
          'phone screens for ordering food',
          'https://m.com/p/adaobi',
          'short call',
        ].map((x) => t[kind].indexOf(x))
        expect(order.every((x) => x >= 0)).toBe(true)
        expect([...order].sort((a, b) => a - b)).toEqual(order)
        expect(checkText(kind, t, pitch({ tone }), me)).toEqual([])
      }
  })
  it('are short, with no dashes, and never repeat the job post', () => {
    for (const { id: tone } of TONES)
      for (const from of ['job', 'client'] as const) {
        const p = pitch({ tone, for: from, cvLink: 'drive.google.com/cv' })
        const t = writePitch(p, me)
        for (const k of KINDS) {
          expect(checkText(k, t, p, me)).toEqual([])
          expect(t[k]).not.toMatch(/undefined|null| {2}|\.\.|,,/)
          expect(copiesJob(t[k], asks)).toBe(false)
        }
        expect(t.dm.split('\n').length).toBeLessThanOrEqual(4)
        expect(wordCount(t.dm)).toBeLessThanOrEqual(65)
        expect(t.email).toContain('https://drive.google.com/cv')
      }
  })
  it('open with what they noticed, prove it with a result, and say practice once', () => {
    const asks = 'Their menu prices are hard to read on a phone.'
    const p = pitch({
      for: 'client',
      company: 'Test Bakery',
      found: 'dm',
      asks,
      notice: suggestNotice(asks),
      need: 'make menu screens that are easy to read on a phone',
      proof: {
        ...NO_PROOF,
        title: 'Bakery menu screens',
        made: 'Designed simple phone screens for a bakery menu.',
        changed: 'Prices are now easy to read.',
        audience: 'Practice project',
      },
    })
    const t = writePitch(p, me)
    for (const m of [t.dm, t.email, t.application]) {
      expect(m).toContain(
        'noticed your menu prices are hard to read on a phone'
      )
      expect(m).not.toContain('someone who can')
      expect(m).toContain('Prices are now easy to read.')
      expect(m.match(/practice/gi)).toHaveLength(1)
      expect(m).toMatch(
        /In a practice project.*I designed simple phone screens/
      )
    }
    expect(t.dm.split('\n')).toHaveLength(4)
    expect(t.followup).toContain('because I noticed your menu prices')
    for (const k of KINDS) expect(checkText(k, t, p, me)).toEqual([])
  })
  it('turn what they typed into words for that person, and never use a need as a notice', () => {
    expect(suggestNotice('She posts long videos and misses comments')).toBe(
      'you post long videos and miss comments'
    )
    expect(suggestNotice('People call him to book')).toBe(
      'people call you to book'
    )
    expect(suggestNotice('Instagram page has no price list')).toBe(
      'Instagram page has no price list'
    )
    expect(
      suggestNotice('customers get confused, she needs simple screens')
    ).toBe('customers get confused')
    expect(suggestNotice('She needs a website')).toBe('')
  })
  it('sound different in each tone', () => {
    for (const kind of ['application', 'dm', 'email'] as const)
      expect(
        new Set(TONES.map((t) => writePitch(pitch({ tone: t.id }), me)[kind]))
          .size
      ).toBe(3)
  })
  it('say practice when it was practice, and never claim what is not proven', () => {
    expect(writePitch(pitch(), me).application).toContain('practice project')
    expect(writePitch(pitch(), me).dm).toContain(
      'In a practice project, I designed'
    )
    const t = writePitch(pitch({ need: 'run paid ads', tone: 'confident' }), me)
    expect(t.application).toContain('I designed 8 phone screens')
    for (const m of [t.application, t.email, t.dm])
      expect(m).not.toMatch(/I have (done|made)|I can help|and I can/)
    expect(t.intro).toContain('want to do more of')
  })
  it('ask to send the portfolio when there is no link, and speak to a client directly', () => {
    const p = pitch({
      for: 'client',
      company: 'Lilian Hair',
      role: 'Video editor',
      need: 'make her reels shorter',
      portfolioLink: '',
      proof: { ...NO_PROOF, title: 'x', made: 'Edited 3 videos' },
    })
    const t = writePitch(p, me)
    expect(t.dm).toContain('Can I send my portfolio?')
    expect(t.dm).toContain('make your reels shorter')
    expect(t.dm).toMatch(/^Hello Lilian Hair,/)
    expect(t.subject).toBe('Video editor for Lilian Hair')
  })
})

describe('warnings', () => {
  it('stops an empty or private pitch', () => {
    const fix = (o: Partial<Pitch>) =>
      checkPitch(pitch(o), me).filter((n) => n.level === 'fix').length
    expect(fix({})).toBe(0)
    expect(fix({ role: '' })).toBe(1)
    expect(fix({ company: ' ' })).toBe(1)
    expect(fix({ need: '' })).toBe(1)
    expect(fix({ did: 'My BVN is 22123456789' })).toBe(1)
    expect(fix({ cvLink: 'my cv' })).toBe(1)
  })
  it('warns about gaps, missing proof, years and results they cannot prove', () => {
    expect(says(pitch())).toMatch(/Design systems, SEO.*Not in your CV/)
    expect(says(pitch())).toMatch(/about 3 years/)
    expect(says(pitch({ proof: NO_PROOF }))).toMatch(/No proof project/)
    expect(says(pitch({ need: 'run paid ads and edit videos' }))).toMatch(
      /does not show/
    )
    expect(says(pitch({ did: 'Got 500 people to order' }))).toMatch(
      /number 500 is not in your CV/
    )
    expect(says(pitch({ did: 'Tested it with 3 friends' }))).not.toMatch(
      /number/
    )
    expect(says(pitch({ did: 'I guarantee more sales' }))).toMatch(
      /promise results/
    )
  })
  it('checks the words they change', () => {
    const p = pitch()
    const t = writePitch(p, me)
    const edit = (dm: string) => checkText('dm', { ...t, dm }, p, me).join(' ')
    expect(edit('a\nb\nc\nd\ne')).toMatch(/under five lines/)
    expect(edit('word '.repeat(80))).toMatch(/Too long/)
    expect(edit('Please please give me a chance sir')).toMatch(/begging/)
    expect(edit('I guarantee sales')).toMatch(/cannot prove/)
    expect(edit('I design apps - for you')).toMatch(/dash/)
    expect(edit('I hope this email finds you well')).toMatch(/copied/)
    expect(edit('I grew it by 400 people')).toMatch(/number 400/)
    expect(
      edit(`Strong knowledge of Figma and mobile app design is mine`)
    ).toMatch(/copies their job post/)
  })
  it('opens broken saves', () => {
    expect(readPitch(null)).toMatchObject({ for: 'job', texts: null })
    expect(readPitch({ tone: 5, texts: {}, proof: 'x' }).texts?.dm).toBe('')
  })
  it('writes a thank you message for the same day', () => {
    const t = writeThanks(pitch(), me, ' your design files. ')
    expect(t).toContain('Thank you for speaking with me today about the ')
    expect(t).toContain('I enjoyed talking about your design files.')
    expect(t).not.toMatch(/days ago|\s[-–—]\s|undefined/)
    expect(writeThanks(pitch({ for: 'client' }), me, '')).not.toMatch(/enjoyed/)
  })
})
