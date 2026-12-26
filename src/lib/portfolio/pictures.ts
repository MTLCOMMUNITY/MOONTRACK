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
const PAPER = '#f8efd9'

/** Phone screenshots are kept whole. Their file name starts with "t", so the page knows. */
export const isTall = (path: string) => path.split('/').pop()?.startsWith('t')

/** The whole phone screen on a soft background. Only a very long page is cut, from the bottom. */
async function wholeScreen(i: HTMLImageElement) {
  const { c, x } = board(900, 1000)
  x.fillStyle = PAPER
  x.fillRect(0, 0, 900, 1000)
  const ratio = Math.min(2.3, i.naturalHeight / i.naturalWidth)
  const h = Math.min(920, 800 * ratio)
  const w = h / ratio
  const box: [number, number, number, number] = [
    (900 - w) / 2,
    (1000 - h) / 2,
    w,
    h,
  ]
  x.save()
  x.shadowColor = 'rgba(60,45,10,.22)'
  x.shadowBlur = 36
  x.shadowOffsetY = 12
  x.fillStyle = '#ffffff'
  x.beginPath()
  x.roundRect(...box, 34)
  x.fill()
  x.restore()
  x.save()
  x.beginPath()
  x.roundRect(...box, 34)
  x.clip()
  cover(x, i, box, true)
  x.restore()
  return c
}

export async function shrink(file: File, use: 'project' | 'photo') {
  if (file.size > 25_000_000)
    throw new Error('This picture is too big. Try one under 25 MB.')
  const url = URL.createObjectURL(file)
  try {
    const i = await load(url)
    const [w, h] = use === 'photo' ? [264, 264] : [1120, 700]
    const tall = use === 'project' && i.naturalHeight > i.naturalWidth * 1.15
    let c: HTMLCanvasElement
    if (tall) c = await wholeScreen(i)
    else {
      const b = board(w, h)
      cover(b.x, i, [0, 0, w, h])
      c = b.c
    }
    let blob = await toJpeg(c, 0.8)
    if (blob.size > 260_000) blob = await toJpeg(c, 0.6)
    return { blob, tall }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function upload(
  folder: string,
  blob: Blob,
  tall = false
): Promise<string> {
  const path = `${folder}/${tall ? 't' : ''}${crypto.randomUUID().replace(/-/g, '')}.jpg`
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

/** The picture WhatsApp shows with the link: their photo, name, title, short line and first project picture. */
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
  x.fillStyle = '#fdf8ec'
  x.fillRect(0, 0, 1200, 630)
  const path = doc.projects.find((p) => p.image)?.image
  const get = (p?: string) =>
    p ? load(pictureUrl(p)).catch(() => null) : Promise.resolve(null)
  const [pic, me] = await Promise.all([get(path), get(doc.photo)])
  if (pic) {
    x.save()
    x.beginPath()
    x.roundRect(680, 75, 620, 480, 36)
    x.clip()
    if (path && isTall(path)) {
      x.fillStyle = PAPER
      x.fillRect(680, 75, 620, 480)
      x.drawImage(pic, 724, 75, 432, 480)
    } else cover(x, pic, [680, 75, 620, 480])
    x.restore()
  }
  const width = pic ? 550 : 1040
  x.fillStyle = '#1c1f26'
  x.textBaseline = 'alphabetic'
  let size = pic ? 80 : 108
  let name: string[]
  do {
    size -= 4
    x.font = `700 ${size}px Share`
    name = wrap(x, doc.name, width, 3)
  } while (
    size > 44 &&
    (name.length > 2 || name.some((l) => x.measureText(l).width > width))
  )
  const { title, line } = headerLines(doc)
  x.font = '700 38px Share'
  const role = title ? wrap(x, title, width, 2) : []
  x.font = '400 34px Share'
  const short = line ? wrap(x, line, width, 3) : []
  const lead = size * 1.06
  const photo = me ? 140 : 0
  const total =
    photo +
    name.length * lead +
    role.length * 48 +
    (short.length ? 16 + short.length * 44 : 0)
  let y = (630 - total) / 2
  if (me) {
    x.save()
    x.beginPath()
    x.arc(136, y + 56, 56, 0, Math.PI * 2)
    x.clip()
    cover(x, me, [80, y, 112, 112])
    x.restore()
    y += photo
  }
  const write = (list: string[], font: string, step: number, up: number) => {
    x.font = font
    for (const l of list) {
      x.fillText(l, 80, y + up)
      y += step
    }
  }
  write(name, `700 ${size}px Share`, lead, size * 0.86)
  write(role, '700 38px Share', 48, 38)
  y += 16
  x.fillStyle = '#5d594e'
  write(short, '400 34px Share', 44, 34)
  return toJpeg(c, 0.86)
}
