import { describe, expect, it } from 'vitest'
import { csvCell } from './csv'
import { safePath } from './safe-path'
import { isAuthKey, sessionOwner, signInUrl } from './session'

describe('where people go after signing in', () => {
  it('keeps pages inside MoonTrack', () => {
    for (const p of ['/zero-to-hired', '/zero-to-hired/cv?step=2#top'])
      expect(safePath(p)).toBe(p)
  })
  it('never leaves MoonTrack', () => {
    for (const p of [
      'https://bad.example',
      '//bad.example',
      '/\\bad.example',
      '/\t/bad.example',
      '\\\\bad.example',
      'javascript:alert(1)',
      ' https://bad.example',
      '/.//bad.example',
      '',
      undefined,
    ])
      expect(safePath(p)).toBe('/dashboard')
  })
})

describe('spreadsheet files', () => {
  it('turns formulas into plain words and keeps numbers', () => {
    expect(csvCell('=HYPERLINK("https://bad.example")')).toBe(
      `"'=HYPERLINK(""https://bad.example"")"`
    )
    expect(csvCell('+234')).toBe(`"'+234"`)
    expect(csvCell('-2625')).toBe('"-2625"')
    expect(csvCell('Ada "A" Obi')).toBe('"Ada ""A"" Obi"')
  })
})

describe('the way back after signing in', () => {
  it('remembers the page, and only a page', () => {
    expect(signInUrl('/zero-to-hired/pitch?id=1')).toBe(
      '/sign-in?redirect=%2Fzero-to-hired%2Fpitch%3Fid%3D1'
    )
    expect(signInUrl('/dashboard')).toBe('/sign-in')
    expect(signInUrl('https://bad.example')).toBe('/sign-in')
  })
  it('knows its own stored session, and who it belongs to', () => {
    expect(isAuthKey('sb-abc-auth-token')).toBe(true)
    expect(isAuthKey('sb-abc-auth-token-code-verifier')).toBe(false)
    expect(sessionOwner('{"user":{"id":"u1"}}')).toBe('u1')
    expect(sessionOwner('broken')).toBe(null)
  })
})
