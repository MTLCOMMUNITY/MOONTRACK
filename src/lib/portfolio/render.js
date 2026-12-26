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
body{font:400 16px/1.6 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1c1f26;background:#f5f5f3;overflow-wrap:anywhere}
main{max-width:1080px;margin:0 auto;padding:16px 16px 56px;display:grid;gap:44px}
main>*{min-width:0}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:3px solid #6b4e1f;outline-offset:3px}
header{background:#f8dfa0;border-radius:28px;padding:28px 22px 22px;display:grid;gap:26px}
header>*{min-width:0}
.who{display:grid;gap:18px}
.me{width:84px;height:84px;border-radius:26px;object-fit:cover;background:#fff}
h1{font-size:clamp(38px,11vw,68px);line-height:1.02;letter-spacing:-.035em;font-weight:700;text-wrap:balance}
.role{font-size:clamp(18px,5vw,22px);font-weight:700;line-height:1.3;margin-top:12px}
.place{display:flex;align-items:center;gap:6px;color:#4d4630;margin-top:4px}
.place svg{flex:none}
.line{font-size:clamp(17px,4.6vw,20px);line-height:1.5;max-width:34em}
.row{display:flex;flex-wrap:wrap;gap:10px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 22px;border-radius:16px;font-weight:700;font-size:15px;background:#1c1f26;color:#fff}
.btn.soft{background:#fff;color:#1c1f26}
.btn.gold{background:#f3d07d;color:#1c1f26}
.btn:hover{filter:brightness(.96)}
.side{background:#fffaf0;border-radius:22px;padding:20px;display:grid;gap:20px;align-content:start}
.side h2{font-size:14px;margin-bottom:10px;letter-spacing:0}
.chips{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:7px}
.chips li{background:#f7e6bb;border-radius:10px;padding:6px 11px;font-size:14px;line-height:1.4}
.links{display:flex;flex-wrap:wrap;gap:2px 18px}
.links a{display:inline-flex;align-items:center;min-height:44px;font-size:15px;font-weight:700;text-decoration:underline;text-decoration-color:#d9a93f;text-decoration-thickness:2px;text-underline-offset:5px}
h2{font-size:24px;line-height:1.25;letter-spacing:-.02em;margin-bottom:18px}
.lead{font-size:clamp(18px,4.8vw,22px);line-height:1.5;max-width:36em}
.facts{display:grid;gap:12px;margin-top:22px}
.fact{background:#fff;border-radius:20px;padding:18px 20px}
.fact h3{font-size:15px;margin-bottom:4px}
.fact p{color:#3f444e}
.cards{align-items:start;display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
.card{background:#fff;border-radius:24px;overflow:hidden;display:flex;flex-direction:column}
.pic{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;background:#fbf1d8}
.blank{height:64px;aspect-ratio:auto;position:relative;overflow:hidden;background:#fbeec9}
.blank:before,.blank:after{content:"";position:absolute;background:#f3d07d}
.blank:before{left:22px;bottom:-22px;width:120px;height:60px;border-radius:16px}
.blank:after{left:158px;bottom:-30px;width:60px;height:60px;border-radius:50%;opacity:.55}
.in{padding:22px;display:flex;flex-direction:column;gap:12px;flex:1}
h3{font-size:20px;line-height:1.3;font-weight:700;letter-spacing:-.01em}
.meta{font-size:15px;color:#4d535f}
.meta b{color:#1c1f26}
.in .chips li,.more li{background:#efeeea;font-size:13px}
.in .btn{margin-top:auto;align-self:flex-start}
.gap{height:2px}
.jobs{display:grid;gap:12px}
.job{background:#fff;border-radius:20px;padding:20px 22px;display:grid;gap:6px}
.end{background:#fff;border-radius:28px;padding:26px 22px}
.end .btn.soft{background:#efeeea}
@media(min-width:760px){
main{padding:32px 32px 88px;gap:64px}
header{padding:44px;border-radius:36px;gap:40px}
header.split{grid-template-columns:minmax(0,1fr) 300px}
.who{gap:22px;align-content:center}
.me{width:104px;height:104px;border-radius:32px}
.facts.n2{grid-template-columns:repeat(2,minmax(0,1fr))}
.facts.n3{grid-template-columns:repeat(3,minmax(0,1fr))}
.cards.two{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}
.cards.one .card.has{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}
.cards.one .card.has{align-items:stretch}
.cards.one .card.has .pic{height:100%;min-height:340px;aspect-ratio:auto}
.cards.one .in{padding:32px}
.end{padding:36px 40px}
}
`

const PIN =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="3"/><path d="M12 21c-4-4-7-7.5-7-11a7 7 0 0 1 14 0c0 3.5-3 7-7 11z"/></svg>'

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
  const line = str(doc.headline, 120)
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

/**
 * @param {any} doc What they published.
 * @param {{ url: string, picture: (path: string) => string }} o
 */
export function renderPortfolio(doc, o) {
  const name = str(doc.name, 120)
  const { title, place, line } = headerLines(doc)
  const about = str(doc.about, 700)
  const facts = [
    ['What I do', str(doc.does, 300)],
    ['Who I help', str(doc.helps, 300)],
    ['Proof', str(doc.shows, 300)],
  ].filter(([, v]) => v)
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
  const chips = (list, cls = '') =>
    `<ul class="chips${cls}">${list.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`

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
  const side = [
    skills.length
      ? `<div><h2>Skills</h2>${chips(skills.slice(0, 6))}</div>`
      : '',
    small
      ? `<nav aria-label="Links"><h2>Find me on</h2><div class="links">${small}</div></nav>`
      : '',
  ].join('')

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
    return `<article class="card${pic ? ' has' : ''}">${
      pic
        ? `<img class="pic" src="${pic}" alt="Picture of ${named}" width="960" height="600"${i > 1 ? ' loading="lazy"' : ''} decoding="async">`
        : `<div class="pic blank" aria-hidden="true"></div>`
    }<div class="in"><h3>${named}</h3>${paras(p.made)}${row('Made for:', p.audience)}${row('What changed:', p.changed)}${tools.length ? chips(tools) : ''}${
      link
        ? `<div class="gap"></div><a class="btn gold" href="${esc(link)}" ${open} aria-label="View project: ${named}">View project</a>`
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
<meta name="theme-color" content="#f5f5f3">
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
<header${side ? ' class="split"' : ''}>
<div class="who">${me ? `<img class="me" src="${me}" alt="Photo of ${esc(first)}" width="104" height="104">` : ''}<div><h1>${esc(name)}</h1>${title ? `<p class="role">${esc(title)}</p>` : ''}${place ? `<p class="place">${PIN}${esc(place)}</p>` : ''}</div>${line ? `<p class="line">${esc(line)}</p>` : ''}${contact ? `<div class="row">${contact}</div>` : ''}</div>
${side ? `<div class="side">${side}</div>` : ''}
</header>
${
  about || facts.length
    ? `<section aria-label="About"><h2>About me</h2>${about ? `<div class="lead">${paras(about)}</div>` : ''}${facts.length ? `<div class="facts n${facts.length}">${facts.map(([h, v]) => `<div class="fact"><h3>${h}</h3>${paras(v)}</div>`).join('')}</div>` : ''}</section>`
    : ''
}
${projects.length ? `<section><h2>Projects</h2><div class="cards ${projects.length > 1 ? 'two' : 'one'}">${projects.map(project).join('')}</div></section>` : ''}
${
  proof.length
    ? `<section><h2>Experience and practice</h2><div class="jobs">${proof
        .map((p) => {
          const link = web(p.link)
          const sub = [str(p.where, 90), str(p.when, 40)].filter(Boolean)
          return `<div class="job"><h3>${esc(str(p.what, 90))}</h3>${sub.length ? `<p class="meta">${esc(sub.join(', '))}</p>` : ''}${paras(p.did)}${link ? `<p class="links"><a href="${esc(link)}" ${open}>See proof</a></p>` : ''}</div>`
        })
        .join('')}</div></section>`
    : ''
}
${skills.length > 6 ? `<section><h2>More skills</h2>${chips(skills.slice(6), ' more')}</section>` : ''}
${contact ? `<section class="end" aria-label="Contact"><h2>Contact ${esc(first)}</h2><div class="row">${contact}</div></section>` : ''}
</main>
</body>
</html>`
}

/** A short, friendly page for a wrong link, a page taken offline, or a moment of trouble. */
export function renderMessage(title, text) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="icon" href="data:,"><style>${CSS}</style></head><body><main><header><h1>${esc(title)}</h1><p class="line">${esc(text)}</p></header></main></body></html>`
}
