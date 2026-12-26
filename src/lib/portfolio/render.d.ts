export type PageProject = {
  title: string
  made: string
  audience?: string
  changed?: string
  tools?: string
  link?: string
  image?: string
}
export type PageProof = {
  what: string
  where?: string
  when?: string
  did?: string
  link?: string
}
/** What the public can see. Nothing outside this list is ever published. */
export type PageDoc = {
  name: string
  title: string
  headline: string
  location: string
  about: string
  does?: string
  helps?: string
  shows?: string
  skills: string[]
  projects: PageProject[]
  proof: PageProof[]
  links: { kind: string; url: string }[]
  email?: string
  whatsapp?: string
  photo?: string
  share?: string
}
export function headerLines(doc: PageDoc): {
  title: string
  place: string
  line: string
}
export function shareWords(doc: PageDoc): { title: string; text: string }
export function sharePicture(doc: PageDoc): string
export function renderPortfolio(
  doc: PageDoc,
  o: { url: string; picture: (path: string) => string }
): string
export function renderMessage(title: string, text: string): string
