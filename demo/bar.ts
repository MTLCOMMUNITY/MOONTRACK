import { SCENARIOS } from './seed'
import { addPaid, scenario } from './supabase'

if (!new URLSearchParams(location.search).has('nobar') && !sessionStorage.getItem('nobar')) {
  const bar = document.createElement('div')
  bar.style.cssText =
    'position:relative;z-index:60;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 16px;background:#111624;color:#fff;font:600 13px system-ui'
  const label = document.createElement('label')
  label.textContent = 'Test copy, made-up data. View as '
  const select = document.createElement('select')
  select.style.cssText = 'min-height:36px;margin-left:4px;padding:0 8px;border-radius:8px;background:#fff;color:#111624;font-size:16px;max-width:100%'
  for (const [id, name] of SCENARIOS) select.add(new Option(name, id, false, id === scenario))
  select.onchange = () => {
    sessionStorage.setItem('demo', select.value)
    location.href = select.value === 'admin' ? '/optcontrol/zero-to-hired' : select.value === 'none' ? '/dashboard' : '/zero-to-hired'
  }
  label.append(select)
  bar.append(label)
  if (scenario === 'locked') {
    const b = document.createElement('button')
    b.textContent = 'Add a paid person'
    b.style.cssText = 'min-height:36px;padding:0 12px;border-radius:8px;background:#f1d28a;color:#111624;font-weight:700'
    b.onclick = async () => {
      await addPaid()
      window.dispatchEvent(new Event('visibilitychange'))
    }
    bar.append(b)
  }
  document.body.prepend(bar)
}
