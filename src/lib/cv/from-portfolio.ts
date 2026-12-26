import { tidyLink, webLink } from '@/lib/cv/text'
import {
  type Cv,
  LIMITS,
  type Project,
  blankLink,
  blankProject,
  isEmptyRow,
} from '@/lib/cv/types'
import { readPf } from '@/lib/portfolio/types'

const same = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase()
const address = (s: string) =>
  (webLink(s) ?? s).toLowerCase().replace(/^https?:\/\/(www\.)?|\/+$/g, '')

/**
 * What the portfolio has that the CV does not: every project, the LinkedIn link and the portfolio's own link.
 * It only adds. Nothing they wrote in the CV is changed, except a portfolio link they have since renamed.
 */
export function addFromPortfolio(
  cv: Cv,
  saved: unknown,
  /** The live page, or empty when it is not published. */
  page: string
): { cv: Cv; projects: number; links: string[]; left: number } {
  const pf = readPf(saved)
  const mine = cv.projects.filter((p) => !isEmptyRow(p))
  const fresh: Project[] = pf.projects
    .filter((p) => p.title.trim() && !mine.some((m) => same(m.title, p.title)))
    .map((p) => {
      const both = [p.made, p.changed].map((s) => s.trim()).filter(Boolean)
      const all = both.map((s) => (/[.!?]$/.test(s) ? s : `${s}.`)).join(' ')
      return {
        ...blankProject(),
        title: p.title,
        made: both.length > 1 && all.length <= 500 ? all : p.made,
        audience: p.audience,
        tools: p.tools,
        link: p.link,
      }
    })
  const room = Math.max(0, LIMITS.projects - mine.length)
  const projects = fresh.slice(0, room)

  let links = cv.links.filter((l) => !isEmptyRow(l))
  const added: string[] = []
  const put = (kind: string, url: string, old?: (u: string) => boolean) => {
    if (!url || links.some((l) => address(l.url) === address(url))) return
    const at = links.findIndex((l) => l.kind === kind && !!old?.(l.url))
    if (at >= 0) links = links.map((l, i) => (i === at ? { ...l, url } : l))
    else if (kind === 'LinkedIn' && links.some((l) => l.kind === kind)) return
    else if (links.length < LIMITS.links)
      links = [...links, { ...blankLink(kind), url }]
    else return
    added.push(kind)
  }
  const linkedIn = pf.links.find(
    (l) => l.kind === 'LinkedIn' && !!webLink(l.url)
  )
  put('LinkedIn', linkedIn ? tidyLink(linkedIn.url) : '')
  // Their page has a new name, so the old link on the CV is swapped.
  const root = page.slice(0, page.lastIndexOf('/') + 1)
  put(
    'Portfolio',
    page,
    (u) => !!root && address(u).startsWith(address(root) + '/')
  )

  return {
    cv:
      projects.length || added.length
        ? {
            ...cv,
            projects: projects.length ? [...mine, ...projects] : cv.projects,
            links: added.length ? links : cv.links,
          }
        : cv,
    projects: projects.length,
    links: added,
    left: fresh.length - projects.length,
  }
}
