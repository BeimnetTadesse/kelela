// DOM rendering with textContent only (never innerHTML), so data can never inject markup.
import { copyText } from './clipboard'
import { el as make } from './dom'
import { type Features, enFeatures } from './features'
import { type EmergencyNumber, type Facility, telHref } from './logic'
import { type EmergencyUi, enUi } from './ui'

const el = make

function fictionalBadge(ui: EmergencyUi): HTMLElement {
  return el('p', 'k-pill k-pill-warn mt-2 !whitespace-normal', ui.fictional)
}

function verifiedLine(ui: EmergencyUi, feat: Features, e: { synthetic: boolean; verifier: string | null; verified_at: string | null; expires_at: string | null; source: string }): HTMLElement {
  if (e.synthetic) return fictionalBadge(ui)
  if (e.source.startsWith('Public listing')) return el('p', 'mt-2 text-sm text-slate-700', feat.listedNumber)
  return el('p', 'mt-2 text-sm text-slate-700', ui.checked(String(e.verifier), String(e.verified_at), String(e.expires_at)))
}

export function renderNumbers(list: HTMLElement, items: EmergencyNumber[], today: string, ui: EmergencyUi = enUi, feat: Features = enFeatures): void {
  list.replaceChildren()
  for (const n of items) {
    const li = el('li', 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm')
    li.append(el('p', 'text-lg font-semibold', n.label))
    const href = telHref(n, today)
    if (href) {
      // One tap: a real, verified, unexpired number only. The copy button helps when this device cannot call.
      const row = el('div', 'mt-2 flex flex-wrap gap-2')
      const a = el('a', 'inline-flex min-h-14 flex-1 items-center justify-center rounded-xl bg-red-700 px-5 text-xl font-semibold text-white shadow-[0_6px_16px_rgba(200,16,22,.3)] hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700', ui.call(n.number))
      a.href = href
      const status = el('p', 'w-full text-sm font-semibold text-teal-900')
      status.setAttribute('role', 'status')
      const c = el('button', 'k-btn k-btn-secondary !min-h-14', feat.copyNumber)
      c.type = 'button'
      c.addEventListener('click', async () => {
        status.textContent = (await copyText(n.number)) ? feat.copied : feat.copyFailed
      })
      row.append(a, c, status)
      li.append(row)
    } else if (n.synthetic) {
      // Demo: shows how the one-tap button works without dialling anything. There is no number to dial.
      const status = el('p', 'mt-2 hidden rounded-lg bg-amber-100 p-2 text-sm', ui.demoNote)
      status.setAttribute('role', 'status')
      const b = el('button', 'mt-2 inline-flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-dashed border-red-700 px-4 text-xl font-semibold text-red-800', ui.demoCall)
      b.type = 'button'
      b.addEventListener('click', () => status.classList.remove('hidden'))
      li.append(b, status)
    } else {
      li.append(el('p', 'mt-1 text-lg font-mono', n.number))
    }
    if (n.who_answers) li.append(el('p', 'mt-2 text-sm', ui.whoAnswers(n.who_answers)))
    if (n.hours) li.append(el('p', 'text-sm', ui.hours(n.hours)))
    li.append(verifiedLine(ui, feat, n))
    list.append(li)
  }
}

/** One big call button per kind of help, at the top, so nobody has to scroll to call. Same rules as the cards:
 *  only a real, verified, unexpired number is ever callable. */
export function renderQuickCalls(mount: HTMLElement, groups: EmergencyNumber[][], today: string, ui: EmergencyUi = enUi): void {
  mount.replaceChildren()
  for (const group of groups) {
    const n = group.find((x) => telHref(x, today))
    if (!n) continue
    const a = el('a', 'flex min-h-16 flex-col items-center justify-center rounded-xl bg-red-700 px-2 py-1 text-center text-white shadow-md hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700')
    a.href = telHref(n, today)!
    a.setAttribute('aria-label', `${n.label}: ${ui.call(n.number)}`)
    a.append(el('span', `${n.number.length > 8 ? 'text-sm' : 'text-2xl'} font-bold leading-tight`, n.number), el('span', 'text-xs font-semibold leading-tight', n.label))
    mount.append(a)
  }
}

export function renderFacilities(list: HTMLElement, items: Facility[], ui: EmergencyUi = enUi, feat: Features = enFeatures): void {
  list.replaceChildren()
  for (const f of items) {
    const li = el('li', 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm')
    li.append(el('p', 'font-semibold', f.name))
    li.append(el('p', 'text-sm text-slate-700', ui.kind[f.kind]))
    if (f.details) li.append(el('p', 'text-sm', f.details))
    li.append(verifiedLine(ui, feat, f))
    list.append(li)
  }
}
