import { describe, expect, it } from 'vitest'
import { type Track } from '@/lib/cv/types'
import { type Me, meFrom } from '@/lib/pitch/types'
import {
  type Start,
  blanks,
  checkAnswer,
  newPrep,
  readPrep,
  trackNames,
} from './prep'
import { BEFORE, DAY, TRACK_ASKS, forWho } from './questions'

const me: Me = meFrom(
  {
    name: null,
    email: null,
    cv: {
      name: 'Ada Obi',
      location: 'Lagos',
      track: 'product-design',
      level: 'junior',
      skills: ['Figma', 'Wireframes'],
      projects: [
        {
          title: 'Food app',
          made: 'Designed 8 phone screens. Tested them with 3 friends.',
          audience: 'Practice project',
          tools: 'Figma, FigJam',
          link: '',
        },
      ],
    },
    portfolio: null,
    slug: null,
    cv_link: null,
    pitch: null,
  },
  'https://m.com'
)
const start = (o: Partial<Start> = {}): Start => ({
  for: 'job',
  role: 'Junior Product Designer',
  company: 'Kuda',
  track: 'product-design',
  project: {
    ...(me.projects[0] as Start['project'] & object),
    changed: 'The pay button is easy to find.',
  },
  did: '',
  need: 'design screens that are easy to use',
  notice: '',
  pay: '',
  abroad: false,
  ...o,
})
const answer = (id: string, o: Partial<Start> = {}) => {
  const a = newPrep(start(o), me).answers.find((x) => x.id === id)
  if (!a) throw new Error(id)
  return a
}

describe('interview prep', () => {
  it('has 5 common questions and 3 for every track', () => {
    for (const t of trackNames) {
      const p = newPrep(start({ track: t.id }), me)
      expect(p.answers).toHaveLength(8)
      expect(new Set(p.answers.map((a) => a.id)).size).toBe(8)
      expect(p.answers.slice(0, 5).map((a) => a.id)).toEqual([
        'intro',
        'why',
        'story',
        'hard',
        'money',
      ])
    }
    expect(Object.keys(TRACK_ASKS)).toHaveLength(7)
  })
  it('tells the project story as problem, what I did, tools, result', () => {
    const lines = answer('story').text.split('\n')
    expect(lines.map((l) => l.split(':')[0])).toEqual([
      'Project',
      'Problem',
      'What I did',
      'Tools',
      'Result',
    ])
    expect(lines[2]).toBe(
      'What I did: designed 8 phone screens. Then tested them with 3 friends'
    )
    expect(lines[4]).toBe('Result: the pay button is easy to find')
    expect(lines[1]).toMatch(/\[/) // We do not know the problem, so we never guess it.
  })
  it('asks for a salary or a price, and never makes one up', () => {
    expect(answer('money').q).toMatch(/salary/)
    expect(answer('money', { for: 'client' }).q).toMatch(/cost/)
    expect(answer('money').text).not.toMatch(/\d/)
    expect(answer('money', { pay: '₦150,000 a month' }).text).toContain(
      'Their post says: ₦150,000 a month'
    )
    // No pay in the post: ask for their range first.
    expect(answer('money').text).toMatch(/does not show the pay, I ask first/)
    expect(answer('money', { pay: '₦150,000 a month' }).text).not.toMatch(
      /ask first/
    )
    expect(answer('money').text).not.toContain('Nigeria')
    expect(answer('money', { abroad: true }).text).toContain(
      'pay people in Nigeria'
    )
  })
  it('gives points, not a script, with no dashes', () => {
    for (const w of ['job', 'client'] as const)
      for (const t of trackNames)
        for (const a of newPrep(start({ for: w, track: t.id }), me).answers) {
          expect(a.text.split('\n').length).toBeGreaterThanOrEqual(3)
          expect(a.text + a.q + a.want).not.toMatch(/\s[-–—]\s|undefined|\{/)
          expect(checkAnswer(a, me).join()).not.toMatch(/long|number \d/)
        }
  })
  it('works with an empty CV', () => {
    const nobody: Me = {
      ...me,
      name: '',
      title: '',
      city: '',
      skills: [],
      projects: [],
    }
    const p = newPrep(start({ project: null, need: '', company: '' }), nobody)
    expect(p.answers[2]?.text).toContain('[your best project]')
    expect(p.answers.every((a) => blanks(a.text) > 0)).toBe(true)
  })
  it('gives short advice', () => {
    const says = (id: string, text: string) =>
      checkAnswer({ id, q: '', want: '', text }, me).join(' ')
    expect(says('why', '')).toMatch(/at least one point/)
    expect(says('why', 'a: [x]\nb: [y]')).toMatch(/2 parts left/)
    expect(says('why', 'word '.repeat(40))).toMatch(/read out/)
    expect(says('why', 'I got 500 people')).toMatch(/number 500/)
    expect(says('why', 'Tested with 3 friends')).toBe('')
    expect(says('money', 'My range is good')).toMatch(/real number/)
    expect(says('money', '₦150,000 to ₦200,000 a month')).toBe('')
    expect(says('money', 'Any amount, 5000')).toMatch(/take anything/)
    expect(says('why', 'My BVN is 22123456789')).toMatch(/Never share/)
  })
  it('has a list for the day before and one for the day', () => {
    expect(forWho(BEFORE, 'job').length).toBeGreaterThan(5)
    expect(forWho(BEFORE, 'client').some((s) => /job post/.test(s.text))).toBe(
      false
    )
    const ids = [...BEFORE, ...DAY].map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('opens broken saves', () => {
    expect(readPrep(null)).toMatchObject({ for: 'job', answers: [], done: [] })
    const p = newPrep(start(), me)
    expect(readPrep(JSON.parse(JSON.stringify(p)))).toEqual(p)
    expect(
      readPrep({ track: 'x' as Track, answers: [null] }).answers
    ).toHaveLength(1)
  })
})
