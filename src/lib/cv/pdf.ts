import type { jsPDF } from 'jspdf'
import { type Measure, type Op, type Weight, layoutCv } from './layout'
import { fileName } from './text'
import { type Cv } from './types'

const WEIGHTS: Weight[] = ['regular', 'semibold', 'bold']

async function base64(url: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Could not load the CV font')
  const bytes = new Uint8Array(await res.arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(s)
}

let fonts: Promise<[Weight, string][]> | null = null
const loadFonts = () =>
  (fonts ??= Promise.all(
    WEIGHTS.map(async (w): Promise<[Weight, string]> => {
      // The preview on screen uses the very same files.
      const face = new FontFace(`CV ${w}`, `url(/fonts/cv-${w}.ttf)`)
      const [data] = await Promise.all([
        base64(`/fonts/cv-${w}.ttf`),
        face.load(),
      ])
      document.fonts.add(face)
      return [w, data]
    })
  ).catch((e) => {
    fonts = null
    throw e
  }))

async function blank(): Promise<jsPDF> {
  const [{ jsPDF: Pdf }, files] = await Promise.all([
    import('jspdf'),
    loadFonts(),
  ])
  const doc = new Pdf({ unit: 'pt', format: 'a4', compress: true })
  for (const [w, data] of files) {
    doc.addFileToVFS(`cv-${w}.ttf`, data)
    doc.addFont(`cv-${w}.ttf`, `cv-${w}`, 'normal')
  }
  return doc
}

const measureWith =
  (doc: jsPDF): Measure =>
  (s, w, size) => {
    doc.setFont(`cv-${w}`, 'normal')
    doc.setFontSize(size)
    return doc.getTextWidth(s)
  }

let ruler: Promise<Measure> | null = null
const getRuler = () => (ruler ??= blank().then(measureWith))

/** Loads the fonts early. If it fails, opening the preview simply tries again. */
export const warmUpPreview = () => {
  getRuler().catch(() => {
    ruler = null
  })
}

export async function previewCv(cv: Cv): Promise<Op[][]> {
  try {
    return layoutCv(cv, await getRuler())
  } catch (e) {
    ruler = null
    throw e
  }
}

export async function makePdf(cv: Cv): Promise<{ blob: Blob; name: string }> {
  const doc = await blank()
  const pages = layoutCv(cv, measureWith(doc))
  const name = fileName(cv.name)
  doc.setProperties({
    title: name.replace(/\.pdf$/, ''),
    author: cv.name.trim(),
  })
  doc.setLanguage('en-GB')
  pages.forEach((ops, i) => {
    if (i) doc.addPage()
    for (const o of ops) {
      if (o.t === 'rect') {
        doc.setFillColor(o.color)
        doc.rect(o.x, o.y, o.width, o.height, 'F')
        continue
      }
      doc.setFont(`cv-${o.w}`, 'normal')
      doc.setFontSize(o.size)
      doc.setTextColor(o.color)
      doc.text(o.s, o.x, o.y)
      if (o.link)
        doc.link(o.x, o.y - o.size, o.width, o.size * 1.3, { url: o.link })
    }
  })
  return { blob: doc.output('blob'), name }
}
