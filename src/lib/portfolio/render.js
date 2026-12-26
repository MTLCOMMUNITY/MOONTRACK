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
body{font:400 16px/1.6 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1c1f26;background:#f7f7f5;overflow-wrap:anywhere}
main{max-width:1040px;margin:0 auto;padding:40px 20px 64px;display:grid;gap:44px}
main>*{min-width:0}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:3px solid #9b7641;outline-offset:3px}
header{display:grid;gap:20px}
.who{display:flex;align-items:center;gap:18px}
.who>div{min-width:0}
.me{width:72px;height:72px;border-radius:50%;object-fit:cover;flex:none;background:#eceae4}
h1{font-size:clamp(32px,8.5vw,52px);line-height:1.08;letter-spacing:-.025em;font-weight:700}
.role{text-wrap:balance;font-size:clamp(17px,4.6vw,21px);font-weight:700;color:#4a4f59;margin-top:8px;line-height:1.35}
.place{color:#5a606c;margin-top:2px}
.row{display:flex;flex-wrap:wrap;gap:10px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:16px;font-weight:700;font-size:15px;background:#f1d28a;color:#111624}
.btn.soft{background:#fff}
.btn:hover{filter:brightness(.97)}
.proof a{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:#ecebe7;font-size:14px;font-weight:700}
.about{max-width:640px;margin-top:-14px;font-size:18px;line-height:1.6}
h2{font-size:22px;line-height:1.3;letter-spacing:-.01em;margin-bottom:18px}
.skills{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.skills li{background:#fff;border-radius:999px;padding:7px 14px;font-size:14px}
.cards{display:grid;gap:22px;grid-template-columns:minmax(0,1fr)}
.card{background:#fff;border-radius:24px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 1px 2px rgba(17,22,36,.04),0 8px 24px rgba(17,22,36,.05)}
.pic{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;background:#fbf1d8}
.blank{position:relative;overflow:hidden}
.blank:before,.blank:after{content:"";position:absolute;background:#f1d28a}
.blank:before{left:12%;bottom:-18%;width:46%;height:78%;border-radius:22px;opacity:.55}
.blank:after{right:14%;top:20%;width:26%;aspect-ratio:1;border-radius:50%;opacity:.4}
.in{padding:22px;display:flex;flex-direction:column;gap:12px;flex:1}
h3{font-size:19px;line-height:1.3;font-weight:700}
.meta{font-size:14px;color:#5a606c}
.meta b{color:#1c1f26}
.in .btn{margin-top:auto;align-self:flex-start}
.gap{height:4px}
.jobs{display:grid;gap:14px}
.job{background:#fff;border-radius:20px;padding:20px 22px;display:grid;gap:6px}
@media(min-width:760px){main{padding:72px 32px 96px;gap:60px}.cards.two{grid-template-columns:repeat(2,minmax(0,1fr))}.me{width:88px;height:88px}}
`

const paras = (s) =>
  str(s, 900)
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => `<p>${esc(x)}</p>`)
    .join('')

const LABELS = ['Portfolio', 'LinkedIn', 'GitHub', 'Behance', 'YouTube']
function linkLabel(l) {
  if (LABELS.includes(l.kind)) return l.kind
  return new URL(web(l.url)).hostname.replace(/^www\./, '')
}

/** The words under the name, without saying the title or place twice. */
export function headerLines(doc) {
  const title = str(doc.title, 80)
  const place = str(doc.location, 80)
  const head = str(doc.headline, 120) || title
  const has = (x) => x && head.toLowerCase().includes(x.toLowerCase())
  const city = place.split(',')[0]
  return {
    head,
    title: title && !has(title) ? title : '',
    place: place && !has(place) && !has(city) ? place : '',
  }
}

/**
 * @param {any} doc What they published.
 * @param {{ url: string, picture: (path: string) => string }} o
 */
export function renderPortfolio(doc, o) {
  const name = str(doc.name, 120)
  const { head, title, place } = headerLines(doc)
  const about = str(doc.about, 700)
  const email = mail(doc.email)
  const wa = phone(doc.whatsapp)
  const links = arr(doc.links, 6).filter((l) => web(l.url))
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
  const share =
    img(doc.share) || projects.map((p) => img(p.image)).find(Boolean) || ''
  const first = name.split(' ')[0]
  const desc =
    about.replace(/\s+/g, ' ').slice(0, 180) || `See projects by ${name}.`
  const open = 'target="_blank" rel="noopener noreferrer nofollow"'
  const pageTitle = head ? `${name}, ${head}` : name

  const card = (p, i) => {
    const pic = img(p.image)
    const link = web(p.link)
    const line = (label, v) =>
      str(v) ? `<p class="meta"><b>${label}</b> ${esc(str(v, 300))}</p>` : ''
    return `<article class="card">${
      pic
        ? `<img class="pic" src="${pic}" alt="Picture of ${esc(str(p.title, 90))}" width="960" height="600"${i > 1 ? ' loading="lazy"' : ''} decoding="async">`
        : `<div class="pic blank" aria-hidden="true"></div>`
    }<div class="in"><h3>${esc(str(p.title, 90))}</h3>${paras(p.made)}${line('For:', p.audience)}${line('What changed:', p.changed)}${line('Tools:', p.tools)}${
      link
        ? `<div class="gap"></div><a class="btn" href="${esc(link)}" ${open} aria-label="View project: ${esc(str(p.title, 90))}">View project</a>`
        : ''
    }</div></article>`
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#f7f7f5">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(o.url)}">${
    share
      ? `
<meta property="og:image" content="${share}">
<meta property="og:image:type" content="image/jpeg">
<meta name="twitter:card" content="summary_large_image">`
      : ''
  }
<link rel="icon" href="data:,">
<link rel="preload" href="/fonts/page-bold.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
</head>
<body>
<main>
<header>
<div class="who">${me ? `<img class="me" src="${me}" alt="Photo of ${esc(first)}" width="88" height="88">` : ''}<div><h1>${esc(name)}</h1>${head ? `<p class="role">${esc(head)}</p>` : ''}${title ? `<p class="place">${esc(title)}</p>` : ''}${place ? `<p class="place">${esc(place)}</p>` : ''}</div></div>
${
  wa || email
    ? `<div class="row">${wa ? `<a class="btn" href="https://wa.me/${wa}" ${open}>Message on WhatsApp</a>` : ''}${email ? `<a class="btn${wa ? ' soft' : ''}" href="mailto:${esc(email)}">Send an email</a>` : ''}</div>`
    : ''
}${
    links.length
      ? `<nav class="row proof" aria-label="Links">${links.map((l) => `<a href="${esc(web(l.url))}" ${open}>${esc(linkLabel(l))}</a>`).join('')}</nav>`
      : ''
  }
</header>
${about ? `<section class="about" aria-label="About">${paras(about)}</section>` : ''}
${projects.length ? `<section><h2>Projects</h2><div class="cards${projects.length > 1 ? ' two' : ''}">${projects.map(card).join('')}</div></section>` : ''}
${skills.length ? `<section><h2>Skills</h2><ul class="skills">${skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>` : ''}
${
  proof.length
    ? `<section><h2>Experience and practice</h2><div class="jobs">${proof
        .map((p) => {
          const link = web(p.link)
          const sub = [str(p.where, 90), str(p.when, 40)].filter(Boolean)
          return `<div class="job"><h3>${esc(str(p.what, 90))}</h3>${sub.length ? `<p class="meta">${esc(sub.join(', '))}</p>` : ''}${paras(p.did)}${link ? `<p><a class="proof" href="${esc(link)}" ${open}><b><u>See proof</u></b></a></p>` : ''}</div>`
        })
        .join('')}</div></section>`
    : ''
}
</main>
</body>
</html>`
}

/** A short, friendly page for a wrong link, a page taken offline, or a moment of trouble. */
export function renderMessage(title, text) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="icon" href="data:,"><style>${CSS}</style></head><body><main><header><h1>${esc(title)}</h1><p class="about">${esc(text)}</p></header></main></body></html>`
}
