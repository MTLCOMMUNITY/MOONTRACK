// Draws the public portfolio page. The live page and the preview both use this one file,
// so people see exactly what employers will see. No scripts, no app, so it opens fast.
// Everything in `doc` was typed by a person, so nothing goes in without esc() or a link check.

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]
  )
const str = (v, max = 700) =>
  typeof v === 'string' ? v.trim().slice(0, max) : ''
const arr = (v, max) =>
  (Array.isArray(v) ? v : []).slice(0, max).filter((x) => x !== null)

/** Only ordinary web links. Anything else is dropped. */
function web(v) {
  try {
    const u = new URL(str(v, 500))
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''
  } catch {
    return ''
  }
}
const mail = (v) =>
  /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(str(v, 160))
    ? str(v, 160)
    : ''
const phone = (v) => (/^\d{10,15}$/.test(str(v)) ? str(v) : '')
const picture = (v) =>
  /^[0-9a-f-]{36}\/[a-z0-9]{6,40}\.jpg$/.test(str(v)) ? str(v) : ''

const CSS = `
@font-face{font-family:Inter;font-weight:400;font-display:swap;src:url(/fonts/page-regular.woff2) format("woff2")}
@font-face{font-family:Inter;font-weight:700;font-display:swap;src:url(/fonts/page-bold.woff2) format("woff2")}
*{box-sizing:border-box;margin:0}
html{-webkit-text-size-adjust:100%}
body{font:400 16px/1.6 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#16181d;background:#fdf8ec;overflow-wrap:anywhere}
main{max-width:960px;margin:0 auto;padding:28px 22px 56px;display:grid;gap:48px}
header+section{margin-top:-14px}
main>*{min-width:0}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:3px solid #9b7641;outline-offset:3px}
.me{display:block;width:76px;height:76px;border-radius:50%;object-fit:cover;background:#f3ead6;margin-bottom:20px;box-shadow:4px 4px 0 -1px #fdf8ec,5px 5px 0 1px #eebc45}
h1{font-size:clamp(46px,14.5vw,104px);line-height:.98;letter-spacing:-.045em;font-weight:700;text-wrap:balance}
h1.long{font-size:clamp(38px,11.4vw,80px)}
h1:after{content:".";content:"." / "";color:#eebc45}
.role{font-size:clamp(19px,5.3vw,26px);font-weight:700;line-height:1.3;letter-spacing:-.015em;margin-top:14px}
.place{display:flex;align-items:center;gap:6px;font-size:15px;color:#6a6558;margin-top:4px}
.place svg{flex:none;color:#d99e1e}
.line{font-size:clamp(25px,7.2vw,42px);font-weight:700;line-height:1.2;letter-spacing:-.028em;max-width:17em;margin-top:24px;text-wrap:pretty}
.line span{white-space:nowrap;padding-bottom:.16em;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 12' preserveAspectRatio='none'%3E%3Cpath d='M2 9Q90 1 198 7' fill='none' stroke='%23eebc45' stroke-width='5' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat 0 100%/100% .2em}
.row{display:flex;flex-wrap:wrap;gap:10px}
.line+.row,.place+.row,.role+.row{margin-top:26px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:0 26px;border-radius:999px;font-weight:700;font-size:16px;background:#16181d;color:#fff}
.btn.soft{background:#fff;color:#16181d;box-shadow:inset 0 0 0 1.5px #16181d}
.btn.gold{background:#f3d07d;color:#16181d;min-height:48px;font-size:15px;padding:0 22px}
.btn:hover{filter:brightness(.96)}
.chips{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.chips li{background:#f5ecd6;color:#4c4738;border-radius:999px;padding:5px 12px;font-size:13px;line-height:1.45}
header .chips{margin-top:22px}
h2{font-size:22px;line-height:1.25;letter-spacing:-.02em;margin-bottom:14px}
.cards{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);align-items:start}
.card{background:#fff;border-radius:26px;padding:10px;box-shadow:0 1px 2px rgba(60,45,10,.04),0 10px 30px rgba(60,45,10,.06)}
.pic{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;border-radius:18px;background:#f8efd9}
/* A whole phone screen, on the same soft colour as its picture. */
.pic.tall{aspect-ratio:9/10;object-fit:contain}
.in{padding:18px 12px 14px;display:grid;gap:10px;justify-items:start}
h3{font-size:20px;line-height:1.25;font-weight:700;letter-spacing:-.015em}
.first h3{font-size:clamp(25px,6.8vw,34px);letter-spacing:-.03em}
.meta{font-size:15px;color:#5d594e}
.meta b{color:#16181d}
.in .btn{margin-top:8px}
.bare{display:grid;grid-template-columns:56px minmax(0,1fr);gap:4px;padding:16px 14px}
.bare .in{padding:2px 6px 4px 10px}
.mark{width:56px;height:56px;border-radius:16px;background:#f6dc9a;display:grid;place-items:center;font-size:24px;font-weight:700}
.about p{font-size:18px;line-height:1.6;max-width:36em}
.about .chips{margin-top:18px}
.jobs{display:grid;gap:10px}
.job{background:#fff;border-radius:20px;padding:18px 20px;display:grid;gap:4px;font-size:15px}
.job h3{font-size:17px}
.links{display:flex;flex-wrap:wrap;gap:0 20px;margin-top:14px}
.links a{display:inline-flex;align-items:center;min-height:44px;font-size:14px;color:#5d594e}
.links a:hover{text-decoration:underline;text-underline-offset:4px}
.job .links{margin-top:0}
@media(min-width:760px){
main{padding:48px 40px 88px;gap:76px}
header+section{margin-top:-26px}
.me{width:88px;height:88px;margin-bottom:20px}
.line{margin-top:30px}
.cards{gap:20px;grid-template-columns:repeat(2,minmax(0,1fr))}
.first{grid-column:1/-1;padding:14px}
.first .pic.tall{aspect-ratio:16/10}
.first .in{padding:26px 18px 18px}
.first .in p{max-width:40em}
.card:nth-child(even):last-child{grid-column:1/-1}
.first.bare{padding:20px}
.first.bare .in{padding:4px 6px 4px 12px}
h2{font-size:26px;margin-bottom:18px}
}
`

const PIN =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="3"/><path d="M12 21c-4-4-7-7.5-7-11a7 7 0 0 1 14 0c0 3.5-3 7-7 11z"/></svg>'

const paras = (s) =>
  str(s, 900)
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => `<p>${esc(x)}</p>`)
    .join('')

const LABELS = [
  'LinkedIn',
  'GitHub',
  'Behance',
  'Facebook',
  'Instagram',
  'X',
  'YouTube',
]
function linkLabel(l) {
  if (LABELS.includes(l.kind)) return l.kind
  return new URL(web(l.url)).hostname.replace(/^www\./, '')
}

/** The words under the name. Older pages kept "title in city" as a headline, so that is not said twice. */
export function headerLines(doc) {
  const title = str(doc.title, 80)
  const place = str(doc.location, 80)
  const line = str(doc.headline, 150)
  const auto = `${title} in ${place.split(',')[0].trim()}`
  return { title, place, line: line === title || line === auto ? '' : line }
}

/** What WhatsApp, LinkedIn and X show with the link: name, title and one short line. */
export function shareWords(doc) {
  const name = str(doc.name, 120)
  const { title, place, line } = headerLines(doc)
  const about = str(doc.about, 700).replace(/\s+/g, ' ')
  const first = about.length > 160 ? `${about.slice(0, 157).trim()}...` : about
  return {
    title: title ? `${name}, ${title}` : name,
    text:
      line || first || `See projects by ${name}${place ? ` in ${place}` : ''}.`,
  }
}

/** The stored picture to show with the link, or empty. */
export function sharePicture(doc) {
  return (
    picture(doc.share) ||
    arr(doc.projects, 8)
      .map((p) => picture(p.image))
      .find(Boolean) ||
    ''
  )
}

/** The hand drawn line goes under the last word or two of their value line. */
function underline(line) {
  const w = line.split(/\s+/)
  const two = w.slice(-2).join(' ')
  const n =
    w.length < 4
      ? 0
      : two.length <= 16
        ? 2
        : (w.at(-1) ?? '').length <= 16
          ? 1
          : 0
  return n
    ? `${esc(w.slice(0, -n).join(' '))} <span>${esc(w.slice(-n).join(' '))}</span>`
    : esc(line)
}

/**
 * @param {any} doc What they published.
 * @param {{ url: string, picture: (path: string) => string }} o
 */
export function renderPortfolio(doc, o) {
  const name = str(doc.name, 120)
  const { title, place, line } = headerLines(doc)
  const about = str(doc.about, 700).replace(/\s+/g, ' ')
  const email = mail(doc.email)
  const wa = phone(doc.whatsapp)
  const links = arr(doc.links, 10).filter((l) => web(l.url))
  const linkedin = links.find((l) => l.kind === 'LinkedIn')
  const others = links.filter((l) => l !== linkedin)
  const skills = arr(doc.skills, 15)
    .map((s) => str(s, 40))
    .filter(Boolean)
  const projects = arr(doc.projects, 8).filter((p) => str(p.title))
  const proof = arr(doc.proof, 6).filter((p) => str(p.what))
  const img = (v) => {
    const p = picture(v)
    return p ? esc(o.picture(p)) : ''
  }
  const me = img(doc.photo)
  const first = name.split(' ')[0]
  const words = shareWords(doc)
  const open = 'target="_blank" rel="noopener noreferrer nofollow"'
  // The end of the picture's name changes with every update, so apps fetch the new one.
  const card = `${o.url}/card.jpg?v=${sharePicture(doc).slice(-12, -4) || 'mtl'}`
  const chips = (list) =>
    `<ul class="chips">${list.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`

  const contact = [
    linkedin && [esc(web(linkedin.url)), 'LinkedIn', ` ${open}`],
    email && [`mailto:${esc(email)}`, 'Send an email', ''],
  ]
    .filter(Boolean)
    .map(
      ([href, label, more], i) =>
        `<a class="btn${i ? ' soft' : ''}" href="${href}"${more}>${label}</a>`
    )
    .join('')
  const small = [
    ...others.map((l) => [esc(web(l.url)), esc(linkLabel(l))]),
    ...(wa ? [[`https://wa.me/${wa}`, 'WhatsApp']] : []),
  ]
    .map(([href, label]) => `<a href="${href}" ${open}>${label}</a>`)
    .join('')
  // Pictures sell the work, so the first project that has one leads.
  const lead = Math.max(
    0,
    projects.findIndex((p) => picture(p.image))
  )
  const shown = projects
    .slice(lead, lead + 1)
    .concat(projects.filter((_, i) => i !== lead))

  const project = (p, i) => {
    const pic = img(p.image)
    const link = web(p.link)
    const named = esc(str(p.title, 90))
    const row = (label, v) =>
      str(v) ? `<p class="meta"><b>${label}</b> ${esc(str(v, 300))}</p>` : ''
    const tools = str(p.tools, 160)
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    return `<article class="card${i ? '' : ' first'}${pic ? '' : ' bare'}">${
      pic
        ? `<img class="pic${/\/t[a-z0-9]+\.jpg$/.test(str(p.image)) ? ' tall' : ''}" src="${pic}" alt="Picture of ${named}" width="1120" height="700"${i > 1 ? ' loading="lazy"' : ''} decoding="async">`
        : `<div class="mark" aria-hidden="true">${esc([...str(p.title, 90)][0].toUpperCase())}</div>`
    }<div class="in"><h3>${named}</h3>${paras(p.made)}${row('Made for:', p.audience)}${row('What changed:', p.changed)}${tools.length ? chips(tools) : ''}${
      link
        ? `<a class="btn gold" href="${esc(link)}" ${open} aria-label="View project: ${named}">View project</a>`
        : ''
    }</div></article>`
  }

  return `<!doctype html>
<html lang="en" prefix="og: https://ogp.me/ns#">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(words.title)}</title>
<meta name="description" content="${esc(words.text)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#fdf8ec">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Portfolio">
<meta property="og:title" content="${esc(words.title)}">
<meta property="og:description" content="${esc(words.text)}">
<meta property="og:url" content="${esc(o.url)}">
<meta property="og:image" content="${esc(card)}">
<meta property="og:image:secure_url" content="${esc(card)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(words.title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(words.title)}">
<meta name="twitter:description" content="${esc(words.text)}">
<meta name="twitter:image" content="${esc(card)}">
<link rel="icon" href="data:,">
<link rel="preload" href="/fonts/page-bold.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
</head>
<body>
<main>
<header>
${me ? `<img class="me" src="${me}" alt="Photo of ${esc(first)}" width="96" height="96">` : ''}<h1${name.length > 16 ? ' class="long"' : ''}>${esc(name)}</h1>${title ? `<p class="role">${esc(title)}</p>` : ''}${place ? `<p class="place">${PIN}${esc(place)}</p>` : ''}${line ? `<p class="line">${underline(line)}</p>` : ''}${contact ? `<div class="row">${contact}</div>` : ''}${skills.length ? chips(skills.slice(0, 5)) : ''}
</header>
${shown.length ? `<section><h2>Projects</h2><div class="cards">${shown.map(project).join('')}</div></section>` : ''}
${about || skills.length > 5 ? `<section class="about" aria-label="About"><h2>About me</h2>${about ? `<p>${esc(about)}</p>` : ''}${skills.length > 5 ? chips(skills.slice(5)) : ''}</section>` : ''}
${
  proof.length
    ? `<section><h2>Experience and practice</h2><div class="jobs">${proof
        .map((p) => {
          const link = web(p.link)
          const sub = [str(p.where, 90), str(p.when, 40)].filter(Boolean)
          return `<div class="job"><h3>${esc(str(p.what, 90))}</h3>${sub.length ? `<p class="meta">${esc(sub.join(', '))}</p>` : ''}${paras(p.did)}${link ? `<p class="links"><a href="${esc(link)}" ${open}><u>See proof</u></a></p>` : ''}</div>`
        })
        .join('')}</div></section>`
    : ''
}
${contact || small ? `<section aria-label="Contact"><h2>Contact ${esc(first)}</h2>${contact ? `<div class="row">${contact}</div>` : ''}${small ? `<nav class="links" aria-label="Links">${small}</nav>` : ''}</section>` : ''}
</main>
</body>
</html>`
}

/** A short, friendly page for a wrong link, a page taken offline, or a moment of trouble. */
export function renderMessage(title, text) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="icon" href="data:,"><style>${CSS}</style></head><body><main><header><h1>${esc(title)}</h1><p class="role">${esc(text)}</p></header></main></body></html>`
}
