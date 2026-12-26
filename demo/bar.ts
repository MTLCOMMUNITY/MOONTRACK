import { KEY, openList } from './list'
import { SCENARIOS } from './seed'
import { addPaid, scenario } from './supabase'

if (!new URLSearchParams(location.search).has('nobar') && !sessionStorage.getItem('nobar')) {
  const bar = document.createElement('div')
  bar.style.cssText =
    'position:relative;z-index:60;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 16px;background:#f3f4f6;color:#111624;border-bottom:1px solid #e2e4e9;font:600 13px system-ui'
  const label = document.createElement('label')
  label.textContent = 'Test copy, made-up people. View as '
  const select = document.createElement('select')
  select.style.cssText = 'min-height:36px;margin-left:4px;padding:0 8px;border-radius:8px;border:1px solid #d5d8de;background:#fff;color:#111624;font-size:16px;max-width:100%'
  for (const [id, name] of SCENARIOS) select.add(new Option(name, id, false, id === scenario))
  select.onchange = () => {
    sessionStorage.setItem('demo', select.value)
    location.href = select.value === 'admin' ? '/optcontrol/zero-to-hired' : select.value === 'none' ? '/dashboard' : '/zero-to-hired'
  }
  label.append(select)
  bar.append(label)
  if (['zero', 'locked', 'two'].includes(scenario)) {
    const b = document.createElement('button')
    b.textContent = 'Add a paid person'
    b.style.cssText = 'min-height:36px;padding:0 12px;border-radius:8px;background:#f1d28a;color:#111624;font-weight:700'
    b.onclick = async () => {
      await addPaid()
      window.dispatchEvent(new Event('visibilitychange'))
    }
    bar.append(b)
  }
  const note = document.createElement('span')
  bar.append(note)
  openList().then((real) => {
    if (real) return void (note.textContent = `Real list: ${real.length} entries`)
    const form = document.createElement('form')
    form.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap'
    const input = document.createElement('input')
    input.type = 'password'
    input.autocomplete = 'off'
    input.placeholder = 'List passcode'
    input.setAttribute('aria-label', 'List passcode')
    input.style.cssText = 'min-height:36px;width:150px;padding:0 10px;border-radius:8px;border:1px solid #d5d8de;background:#fff;color:#111624;font-size:16px'
    const go = document.createElement('button')
    go.textContent = 'Show the real list'
    go.style.cssText = 'min-height:36px;padding:0 12px;border-radius:8px;border:1px solid #d5d8de;background:#fff;color:#111624;font-weight:700'
    const msg = document.createElement('span')
    msg.setAttribute('role', 'status')
    form.append(input, go, msg)
    form.onsubmit = async (e) => {
      e.preventDefault()
      msg.textContent = 'Checking…'
      if (await openList(input.value.trim())) {
        sessionStorage.setItem(KEY, input.value.trim())
        location.reload()
      } else msg.textContent = 'That passcode is not right.'
    }
    note.replaceWith(form)
  })
  document.body.prepend(bar)
}
