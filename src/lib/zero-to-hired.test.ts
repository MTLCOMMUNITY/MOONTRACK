import { describe, expect, it } from 'vitest'
import {
  TRACKS,
  type Entry,
  type TrackerItem,
  addDays,
  filterEntries,
  isDue,
  safeUrl,
  splitName,
  today,
} from './zero-to-hired'
import { parseCsv, parseImport } from './zth-import'

const entry = (o: Partial<Entry>) =>
  ({
    id: '1',
    kind: 'place',
    level: 'beginner',
    region: 'nigeria',
    tracks: ['product-design'],
    ...o,
  }) as Entry

describe('Zero to Hired list', () => {
  const all = [
    entry({ id: 'a' }),
    entry({
      id: 'b',
      kind: 'job',
      level: 'experienced',
      region: 'international',
    }),
    entry({ id: 'c', tracks: TRACKS.map((t) => t.id) }),
  ]
  const ids = (e: Entry[]) => e.map((x) => x.id).join('')

  it('combines the filters, entry level first', () => {
    const f = {
      track: 'all',
      level: 'all' as const,
      region: 'all' as const,
      work: 'all' as const,
      pay: 'all' as const,
    }
    expect(ids(filterEntries(all, f))).toBe('acb')
    expect(ids(filterEntries(all, { ...f, level: 'beginner' }))).toBe('ac')
    expect(ids(filterEntries(all, { ...f, level: 'experienced' }))).toBe('b')
    expect(ids(filterEntries(all, { ...f, track: 'cybersecurity' }))).toBe('c')
    expect(ids(filterEntries(all, { ...f, region: 'nigeria' }))).toBe('ac')
    expect(ids(filterEntries(all, { ...f, region: 'international' }))).toBe('b')
    // Platforms stay whatever the workplace is. A job must say it.
    expect(ids(filterEntries(all, { ...f, work: 'remote' }))).toBe('ac')
    const remote = [entry({ id: 'd', kind: 'job', work_type: 'remote' })]
    expect(ids(filterEntries(remote, { ...f, work: 'remote' }))).toBe('d')
    expect(ids(filterEntries(remote, { ...f, work: 'office' }))).toBe('')
    // Only a real amount counts as showing the pay.
    const paid = (pay: string | null) =>
      filterEntries([entry({ kind: 'job', pay })], { ...f, pay: 'shown' })
        .length
    expect(
      ['₦150,000 a month', '$1,300 to $2,100 a month', '₦5,000 per video'].map(
        paid
      )
    ).toEqual([1, 1, 1])
    expect(
      [null, '', 'Rate not published. Paid weekly, 10 hours a week'].map(paid)
    ).toEqual([0, 0, 0])
  })

  it('splits the company from a job title, and leaves platforms alone', () => {
    expect(splitName({ kind: 'job', name: 'Editor, Reels, Acme' })).toEqual({
      title: 'Editor, Reels',
      company: 'Acme',
    })
    expect(splitName({ kind: 'place', name: 'A, B' }).company).toBeNull()
  })
})

describe('tracker dates', () => {
  it('uses the date in Nigeria', () => {
    expect(today(new Date('2026-12-26T23:30:00Z'))).toBe('2026-12-27')
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04')
  })
  it('is due on or after the follow-up date until there is a reply', () => {
    const t = { status: 'applied', follow_up_on: '2026-12-26' } as TrackerItem
    expect(isDue(t, '2026-12-25')).toBe(false)
    expect(isDue(t, '2026-12-26')).toBe(true)
    expect(isDue({ ...t, status: 'replied' }, '2026-12-27')).toBe(false)
  })
  it('never opens a script link', () => {
    expect(safeUrl('javascript:alert(1)')).toBeUndefined()
  })
})

describe('import', () => {
  it('reads quoted cells', () => {
    expect(parseCsv('a,b\r\n"x, ""y""\nz",2\n\n')).toEqual([
      ['a', 'b'],
      ['x, "y"\nz', '2'],
    ])
  })
  it('turns plain words into the values the database expects', () => {
    const [row, second] = parseImport(
      'approved,kind,name,tracks,level,apply_url,payout_confirmed\n' +
        'yes,Open now,Studio,Product Design; Web Development,Entry level,https://a.com,no\n' +
        ',place,Other,all,mid level,https://b.com,yes'
    )
    expect(row).toMatchObject({
      approved: true,
      kind: 'job',
      tracks: ['product-design', 'web-development'],
      level: 'beginner',
      payout_confirmed: false,
      closes_on: null,
    })
    expect(second.approved).toBe(false)
    expect(second.tracks).toHaveLength(7)
  })
  it('says which column is missing', () => {
    expect(() => parseImport('name,kind\nA,place')).toThrow('approved')
  })
})
