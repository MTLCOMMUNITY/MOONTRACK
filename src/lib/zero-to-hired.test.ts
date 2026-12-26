import { describe, expect, it } from 'vitest'
import {
  TRACKS,
  type Entry,
  type TrackerItem,
  addDays,
  filterEntries,
  groupEntries,
  isDue,
  safeUrl,
  today,
} from './zero-to-hired'
import { parseCsv, parseImport } from './zth-import'

const entry = (o: Partial<Entry>) =>
  ({
    id: '1',
    kind: 'place',
    level: 'beginner',
    tracks: ['product-design'],
    ...o,
  }) as Entry

describe('Zero to Hired list', () => {
  const all = [
    entry({ id: 'a' }),
    entry({ id: 'b', kind: 'job', level: 'experienced' }),
    entry({ id: 'c', tracks: TRACKS.map((t) => t.id) }),
  ]
  const ids = (e: Entry[]) => e.map((x) => x.id).join('')

  it('combines the filters', () => {
    const f = { track: 'all', beginner: false, kind: 'all' as const }
    expect(ids(filterEntries(all, f))).toBe('abc')
    expect(ids(filterEntries(all, { ...f, beginner: true }))).toBe('ac')
    expect(ids(filterEntries(all, { ...f, kind: 'job' }))).toBe('b')
    expect(ids(filterEntries(all, { ...f, track: 'cybersecurity' }))).toBe('c')
  })

  it('lists an every-track entry once', () => {
    expect(groupEntries(all, 'all').map((g) => g.id + ids(g.entries))).toEqual([
      'everyc',
      'product-designab',
    ])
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
        'yes,Open now,Studio,Product Design; Web Development,Beginner friendly,https://a.com,no\n' +
        ',place,Other,all,experienced only,https://b.com,yes'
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
