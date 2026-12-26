import { supabase } from '@/lib/supabase'
import { type PageDoc, headerLines } from './render.js'

const bucket = () => supabase.storage.from('portfolio')

export const pictureUrl = (path: string) =>
  bucket().getPublicUrl(path).data.publicUrl

const toJpeg = (c: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((yes, no) =>
    c.toBlob(
      (b) => (b ? yes(b) : no(new Error('Could not prepare the picture'))),
      'image/jpeg',
      quality
    )
  )

function board(width: number, height: number) {
  const c = document.createElement('canvas')
  c.width = Math.round(width)
  c.height = Math.round(height)
  const x = c.getContext('2d')
  if (!x) throw new Error('Could not prepare the picture')
  x.fillStyle = '#ffffff'
  x.fillRect(0, 0, c.width, c.height)
  x.imageSmoothingQuality = 'high'
  return { c, x }
}

function load(src: string) {
  return new Promise<HTMLImageElement>((yes, no) => {
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.onload = () => yes(i)
    i.onerror = () =>
      no(new Error('This file is not a picture we can open. Try a JPG or PNG.'))
    i.src = src
  })
}

/** Fills the box without stretching, and cuts what sticks out. */
function cover(
  x: CanvasRenderingContext2D,
  i: HTMLImageElement,
  [left, top, w, h]: [number, number, number, number],
  fromTop = false
) {
  const k = Math.max(w / i.naturalWidth, h / i.naturalHeight)
  const sw = w / k
  const sh = h / k
  const sy = fromTop ? 0 : (i.naturalHeight - sh) / 2
  x.drawImage(i, (i.naturalWidth - sw) / 2, sy, sw, sh, left, top, w, h)
}

/**
 * Makes a phone photo small before it is sent: a sharp picture of about 100 KB.
 * Redrawing it also removes hidden details, such as where the photo was taken.
 */
export async function shrink(file: File, use: 'project' | 'photo') {
  if (file.size > 25_000_000)
    throw new Error('This picture is too big. Try one under 25 MB.')
  const url = URL.createObjectURL(file)
  try {
    const i = await load(url)
    const [w, h] = use === 'photo' ? [264, 264] : [1120, 700]
    const { c, x } = board(w, h)
    // Screenshots of long pages look best from the top.
    const tall = i.naturalHeight > i.naturalWidth
    cover(x, i, [0, 0, w, h], use === 'project' && tall)
    let blob = await toJpeg(c, 0.8)
    if (blob.size > 260_000) blob = await toJpeg(c, 0.6)
    return blob
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function upload(folder: string, blob: Blob): Promise<string> {
  const path = `${folder}/${crypto.randomUUID().replace(/-/g, '')}.jpg`
  const { error } = await bucket().upload(path, blob, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
  })
  if (error) throw new Error('The picture did not upload. Please try again.')
  return path
}

/** Deletes pictures that neither the draft nor the live page uses. Never gets in the way if it fails. */
export async function tidyPictures(folder: string, used: string[]) {
  const { data } = await bucket().list(folder, { limit: 100 })
  const old = (data ?? [])
    .map((f) => `${folder}/${f.name}`)
    .filter((p) => !used.includes(p))
  if (old.length) await bucket().remove(old)
}

function wrap(
  x: CanvasRenderingContext2D,
  s: string,
  width: number,
  max: number
) {
  const out: string[] = []
  let line = ''
  for (const w of s.split(' ')) {
    const next = line ? `${line} ${w}` : w
    if (line && x.measureText(next).width > width) {
      out.push(line)
      line = w
    } else line = next
  }
  out.push(line)
  return out.length > max
    ? [...out.slice(0, max - 1), `${out.slice(max - 1, max)[0]}…`]
    : out
}

/** The picture WhatsApp shows with the link: their name, their title and their first project picture. */
export async function shareCard(doc: PageDoc): Promise<Blob> {
  const fonts = [
    ['regular', '400'],
    ['bold', '700'],
  ].map(async ([file, weight]) => {
    const f = new FontFace('Share', `url(/fonts/page-${file}.woff2)`, {
      weight,
    })
    document.fonts.add(await f.load())
  })
  await Promise.all(fonts)
  const { c, x } = board(1200, 630)
  x.fillStyle = '#fbf1d8'
  x.fillRect(0, 0, 1200, 630)
  const path = doc.projects.find((p) => p.image)?.image
  const pic = path ? await load(pictureUrl(path)).catch(() => null) : null
  if (pic) {
    x.save()
    x.beginPath()
    x.roundRect(660, 95, 640, 440, 28)
    x.clip()
    cover(x, pic, [660, 95, 640, 440])
    x.restore()
  }
  const width = pic ? 540 : 1040
  x.fillStyle = '#111624'
  x.textBaseline = 'alphabetic'
  let size = 84
  let name: string[]
  do {
    size -= 4
    x.font = `700 ${size}px Share`
    name = wrap(x, doc.name, width, 3)
  } while (
    size > 44 &&
    (name.length > 2 || name.some((l) => x.measureText(l).width > width))
  )
  const { head, place } = headerLines(doc)
  const nameLead = size * 1.08
  x.font = '700 34px Share'
  const role = head ? wrap(x, head, width, 2) : []
  const total =
    name.length * nameLead + 44 + role.length * 44 + (place ? 44 : 0)
  let y = (630 - total) / 2 + size * 0.8
  x.font = `700 ${size}px Share`
  for (const l of name) {
    x.fillText(l, 80, y)
    y += nameLead
  }
  x.fillStyle = '#e2b655'
  x.beginPath()
  x.roundRect(80, y - size * 0.62, 88, 10, 5)
  x.fill()
  y += 24
  x.fillStyle = '#4a4f59'
  x.font = '700 34px Share'
  for (const l of role) {
    x.fillText(l, 80, y)
    y += 44
  }
  if (place) {
    x.font = '400 28px Share'
    x.fillText(place, 80, y)
  }
  return toJpeg(c, 0.86)
}
