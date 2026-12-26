/** Letters the CV font can print: Latin, including Yoruba, Igbo and Hausa letters, and ₦. */
const RANGES = [
  [0x20, 0x7e],
  [0xa0, 0x148],
  [0x14a, 0x18a],
  [0x18f, 0x18f],
  [0x198, 0x199],
  [0x1b3, 0x1b4],
  [0x1cd, 0x1dc],
  [0x253, 0x259],
  [0x300, 0x303],
  [0x30c, 0x30c],
  [0x323, 0x323],
  [0x1e00, 0x1e9b],
  [0x1e9e, 0x1eff],
  [0x2018, 0x2019],
  [0x201c, 0x201d],
  [0x2026, 0x2026],
  [0x20a6, 0x20a6],
  [0x20ac, 0x20ac],
]

/** Drops emoji and anything else the font cannot draw, so no empty boxes appear. */
export const printable = (s: string) =>
  [...s.normalize('NFC')]
    .filter((c) => {
      const n = c.codePointAt(0) ?? 0
      return RANGES.some(([from, to]) => n >= (from ?? 0) && n <= (to ?? 0))
    })
    .join('')
    .trim()

/**
 * Makes text ready to print. Long dashes become commas or "to", so none reach the CV.
 * A hyphen inside a word or a name, as in "Ade-Bello", is part of the word and stays.
 */
export function clean(s: string) {
  const tidy = s
    .replace(/\u0329/g, '\u0323') // The other way of typing the dot under ẹ, ọ and ṣ.
    .normalize('NFC')
    .replace(/(\p{Lu})[\u0300-\u0303\u030c]+/gu, '$1')
    .replace(/[\u2010\u2011]/g, '-')
    .replace(
      /\b((?:19|20)\d\d)\s*[-\u2012-\u2015]+\s*((?:19|20)\d\d|now|date|present|today)\b/gi,
      '$1 to $2'
    )
    .replace(/(\d)\s*[\u2012-\u2015]\s*(\d)/g, '$1 to $2')
    .replace(/^\s*[-\u2012-\u2015\u2022*]+\s*/gm, '')
    .replace(/\s*[\u2012-\u2015]+\s*|\s+-+\s+|-{2,}/g, ', ')
  return printable(tidy)
    .replace(/\s+/g, ' ')
    .replace(/ +([,.])/g, '$1')
    .trim()
}

/** Keeps the lines someone typed, without blank ones. */
export const lines = (s: string) => s.split(/\r?\n/).map(clean).filter(Boolean)

/** Adds https:// when it is missing. Undefined when it is not a normal web link. */
export function webLink(raw: string): string | undefined {
  const s = raw.trim()
  if (!s || /\s/.test(s)) return
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : `https://${s}`)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return
    if (!/\.[a-z]{2,}$/i.test(u.hostname) || u.username) return
    return u.href
  } catch {
    return
  }
}

/** True for our own example links. */
export const isExampleLink = (raw: string) =>
  /your-?_?(name|video|link|site|page)|^(https?:\/\/)?(www\.)?example\.(com|org)/i.test(
    raw.trim()
  )

/** What to tell someone about a link, or null when it is fine or still empty. */
export function linkProblem(raw: string): string | null {
  if (!raw.trim()) return null
  if (!webLink(raw))
    return 'This does not look like a web link. It should look like behance.net/ada or github.com/ada.'
  if (isExampleLink(raw))
    return 'This is our example link. Put your own link here.'
  return null
}

/** "behance.net/ada" becomes "https://behance.net/ada". Anything else is left as typed. */
export function tidyLink(raw: string) {
  const s = raw.trim()
  return webLink(s) && !/^https?:/i.test(s) ? `https://${s}` : s
}

export const shortLink = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]
export const monthName = (m: string) => {
  const [y, n] = m.split('-')
  return y && n ? `${MONTHS.slice(Number(n) - 1, Number(n)).join()} ${y}` : ''
}

export const fileName = (name: string) =>
  `${
    clean(name)
      .replace(/[\\/:*?"<>|.]/g, '')
      .trim() || 'My'
  } CV.pdf`
