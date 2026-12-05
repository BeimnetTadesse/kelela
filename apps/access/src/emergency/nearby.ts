// "Find help near you": optional location (only after a tap) or a region choice, a filtered list of places, and a
// map that stays beside the list. The map has no pins until she chooses: one pin for the place she asked to see, and
// her own position only after she shares it. The map pictures load from OpenStreetMap when the page opens (the page says so).
// The visitor's position lives in this closure only: never stored, never sent, gone when the page closes.
import { copyText } from './clipboard'
import { BTN, BTN_PRIMARY, button, el } from './dom'
import type { Features } from './features'
import { type Point, byDistance, canDirect, centreOf, directionsUrl, fitZoom, formatKm, haversineKm, osmUrl, placed } from './geo'
import { type EmergencyData, type Facility, facilitiesFor, hasPosition, isDisplayable } from './logic'
import { createTileMap } from './tilemap'
import type { EmergencyUi } from './ui'

type Filter = 'all' | 'medical' | 'police' | 'counselling' | 'legal_aid' | 'shelter'
const EXTRA: Filter[] = ['counselling', 'legal_aid', 'shelter']
type LocStatus = 'idle' | 'locating' | 'on' | 'denied' | 'unavailable' | 'timeout' | 'none'
const isMedical = (f: Facility) => f.kind === 'osc' || f.kind === 'health_facility'
const inFilter = (f: Facility, k: Filter) => k === 'all' || (k === 'medical' ? isMedical(f) : k === 'police' ? f.kind === 'police_unit' : f.kind === k)
const NEAREST = 8
// Only used to frame an empty map before anything is chosen. It is not a guess about where the visitor is.
const ADDIS: Point = { lat: 9.01, lon: 38.76 }

export type NearbyOptions = {
  mount: HTMLElement
  mapMount: HTMLElement
  select: HTMLSelectElement
  data: EmergencyData
  today: string
  ui: EmergencyUi
  feat: Features
  onSelect?: (f: Facility | null) => void
}

export function initNearby(o: NearbyOptions) {
  const { mount, mapMount, select, data, today, ui, feat } = o
  let user: Point | null = null
  let status: LocStatus = 'idle'
  let filter: Filter = 'all'
  let selectedId: string | null = null
  let copyNote = ''
  let view: { key: string; center: Point; zoom: number } | null = null // keeps her zoom while the same places are shown

  // When only one region has any listed place, show it straight away.
  const withPlaces = [...new Set(data.facilities.filter((f) => isDisplayable(f, today)).map((f) => f.region))]
  if (!select.value && withPlaces.length === 1) select.value = withPlaces[0]!

  // Everything we could list before the kind filter: nearest first with a location, else the chosen region.
  function pool(): Facility[] {
    if (user) return byDistance(placed(data.facilities.filter((f) => isDisplayable(f, today))), user).slice(0, 80)
    return facilitiesFor(data, select.value, today)
  }
  function candidates(): (Facility & { km?: number })[] {
    const list = pool().filter((f) => inFilter(f, filter))
    return user ? list.slice(0, NEAREST) : list
  }

  function reset() {
    copyNote = ''
  }

  const chosen = () => data.facilities.find((f) => f.id === selectedId && isDisplayable(f, today)) ?? null

  function setSelected(id: string | null) {
    selectedId = id
    copyNote = ''
    o.onSelect?.(chosen())
  }

  function showOnMap(id: string) {
    setSelected(id)
    view = null // centre on this place even if it was already selected and she moved the map
    render()
    // On a narrow screen the map is below the list.
    const r = mapMount.getBoundingClientRect()
    if (r.top > window.innerHeight || r.bottom < 0) mapMount.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }

  function locate() {
    if (!('geolocation' in navigator) || !navigator.geolocation) {
      status = 'none'
      return render()
    }
    status = 'locating'
    render()
    // Only ever called from this button's click. No watching, no stored result.
    navigator.geolocation.getCurrentPosition(
      (p) => {
        user = { lat: p.coords.latitude, lon: p.coords.longitude }
        status = 'on'
        reset()
        view = null
        render()
      },
      (e) => {
        user = null
        status = e.code === 1 ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable'
        render()
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 },
    )
  }

  function stop() {
    user = null
    status = 'idle'
    reset()
    view = null
    render()
  }

  const statusText: Record<LocStatus, string> = {
    idle: '',
    locating: feat.locating,
    on: feat.locOn,
    denied: feat.locDenied,
    unavailable: feat.locUnavailable,
    timeout: feat.locTimeout,
    none: feat.locNone,
  }

  function render() {
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.key
    const list = candidates()
    mount.replaceChildren()

    // 1. location
    const row = el('div', 'flex flex-wrap items-center gap-2')
    if (user) row.append(button(BTN, feat.stopLocation, stop, 'stop-location'))
    else {
      const b = button(BTN_PRIMARY, feat.useLocation, locate, 'locate')
      b.id = 'locate'
      b.disabled = status === 'locating'
      row.append(b)
    }
    mount.append(row)
    const st = el('p', 'mt-2 text-sm text-slate-700', statusText[status])
    st.id = 'loc-status'
    st.setAttribute('role', 'status')
    if (!statusText[status]) st.classList.add('hidden')
    mount.append(st)

    if (!user && !select.value) {
      mount.append(el('p', 'mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700', feat.mapChoose))
      renderMap()
      return restore(focusKey)
    }

    // 2. filters
    const chips = el('div', 'mt-4 flex flex-wrap gap-2')
    chips.setAttribute('role', 'group')
    const all = pool()
    const shown: [Filter, string][] = [['all', feat.all]]
    if (all.some(isMedical)) shown.push(['medical', feat.medical])
    if (all.some((f) => f.kind === 'police_unit')) shown.push(['police', feat.police])
    for (const k of EXTRA) if (all.some((f) => f.kind === k)) shown.push([k, ui.kind[k as 'counselling' | 'legal_aid' | 'shelter']])
    for (const [id, label] of shown) {
      const c = button(`k-pill cursor-pointer !min-h-9 !px-3 !text-sm ${filter === id ? '!bg-teal-800 !text-white' : 'k-pill-mute'}`, label, () => {
        filter = id
        reset()
        render()
      }, `f-${id}`)
      c.setAttribute('aria-pressed', String(filter === id))
      chips.append(c)
    }
    mount.append(chips)

    // 4. list
    mount.append(el('h3', 'mt-5 font-semibold', user ? feat.listNear : feat.listRegion))
    if (list.length === 0) {
      mount.append(el('p', 'mt-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-700', feat.noPlaces))
    } else {
      const ul = el('ul', 'mt-2 grid gap-2 sm:grid-cols-2')
      for (const f of list) {
        const on = f.id === selectedId
        const li = el('li', `flex flex-col rounded-xl border p-3 transition ${on ? 'border-teal-800 bg-teal-100/60' : 'border-slate-200 bg-white'}`)
        const meta = [ui.kind[f.kind]]
        if (user && hasPosition(f)) meta.push(feat.away(formatKm(haversineKm(user, f))))
        // A place that can go on the map is chosen with its button. One that cannot is chosen by its name, for its details.
        const name = canDirect(f) ? el('div') : el('button', 'block w-full text-start')
        name.append(el('span', 'block font-semibold', f.name), el('span', 'block text-sm text-slate-700', meta.join(' · ')))
        if (f.synthetic) name.append(el('span', 'k-pill k-pill-warn mt-1', ui.fictional))
        li.append(name)
        if (canDirect(f)) {
          const show = button('k-btn k-btn-secondary mt-auto !min-h-10 self-start text-sm', feat.showOnMap, () => showOnMap(f.id), `s-${f.id}`)
          show.setAttribute('aria-label', `${feat.showOnMap}: ${f.name}`)
          show.setAttribute('aria-pressed', String(on))
          li.append(show)
        } else {
          const b = name as HTMLButtonElement
          b.type = 'button'
          b.dataset.key = `l-${f.id}`
          b.setAttribute('aria-pressed', String(on))
          b.addEventListener('click', () => {
            setSelected(f.id)
            render()
          })
          li.append(el('p', 'mt-2 text-xs text-slate-600', feat.noPosition))
        }
        ul.append(li)
      }
      mount.append(ul)
    }

    renderMap()
    restore(focusKey)
  }

  function renderMap() {
    // The chosen place stays even if a filter or location change takes it out of the list.
    const sel = chosen()
    // One pin at most. Sample entries never get one: they are not real places.
    const target = sel && canDirect(sel) ? sel : null
    const markers = target ? [{ ...target, medical: isMedical(target) }] : []
    const frame: Point[] = [...(user ? [user] : []), ...markers]
    const key = `${selectedId}|${user ? `${user.lat},${user.lon}` : ''}`
    if (view?.key !== key) {
      view = { key, center: centreOf(frame) ?? ADDIS, zoom: frame.length > 1 ? fitZoom(frame, 440, 380, 16) : target ? 16 : user ? 14 : 11 }
    }
    const map = createTileMap({
      center: view.center,
      zoom: view.zoom,
      markers,
      selectedId,
      user,
      feat,
      sizing: 'h-[20rem] lg:h-auto lg:min-h-[16rem] lg:flex-1',
      kindLabel: (m) => ui.kind[m.kind],
      onSelect: () => {},
      onView: (center, zoom) => {
        view = { key, center, zoom }
      },
    })
    map.el.id = 'place-map'
    const detail = el('div', 'rounded-xl border border-slate-200 bg-white p-4 lg:max-h-[42%] lg:shrink-0 lg:overflow-y-auto')
    detail.id = 'place-detail'
    detail.setAttribute('aria-live', 'polite')
    if (!sel) detail.append(el('p', 'text-sm text-slate-700', feat.pick))
    else detail.append(...placeDetail(sel))
    mapMount.replaceChildren(map.el, el('p', 'text-xs text-slate-600', `${feat.mapLoads} ${feat.mapNote}`), detail)
    map.layout()
  }

  function restore(key?: string) {
    if (!key) return
    const q = `[data-key="${CSS.escape(key)}"]`
    ;((mount.querySelector(q) ?? mapMount.querySelector(q)) as HTMLElement | null)?.focus({ preventScroll: true })
  }

  function placeDetail(f: Facility): HTMLElement[] {
    const out: HTMLElement[] = [el('h3', 'text-lg font-semibold', f.name), el('p', 'text-sm text-slate-700', ui.kind[f.kind])]
    if (user && hasPosition(f)) out.push(el('p', 'mt-1 text-sm font-semibold', feat.away(formatKm(haversineKm(user, f)))))
    out.push(el('p', 'mt-1 text-sm', feat.noAddress), el('p', 'text-sm', feat.noPhone))
    // The OpenStreetMap note in `details` repeats the line below, so it is shown once.
    if (f.details && !f.details.startsWith('Listed on OpenStreetMap')) out.push(el('p', 'mt-1 text-sm', f.details))
    if (f.synthetic) {
      out.push(el('p', 'k-pill k-pill-warn mt-2', ui.fictional))
    } else if (f.source.startsWith('OpenStreetMap')) {
      out.push(el('p', 'mt-2 text-sm text-slate-700', feat.listed))
    } else {
      out.push(el('p', 'mt-2 text-sm text-slate-700', ui.checked(String(f.verifier), String(f.verified_at), String(f.expires_at))))
    }
    const actions = el('div', 'mt-3 flex flex-wrap gap-2')
    if (canDirect(f)) {
      const g = el('a', BTN_PRIMARY, feat.openGoogle)
      g.href = directionsUrl(f)
      const m = el('a', BTN, feat.viewOnMap)
      m.href = osmUrl(f)
      for (const link of [g, m]) {
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        actions.append(link)
      }
    }
    actions.append(
      button(BTN, feat.copyName, async () => {
        copyNote = (await copyText(f.name)) ? feat.copied : feat.copyFailed
        const n = mapMount.querySelector('#copy-note')
        if (n) n.textContent = copyNote
      }, 'copy-name'),
    )
    out.push(actions)
    out.push(el('p', 'mt-2 text-xs text-slate-600', canDirect(f) ? feat.directionsNote : feat.noDirections))
    const cn = el('p', 'mt-1 text-sm font-semibold text-teal-900', copyNote)
    cn.id = 'copy-note'
    cn.setAttribute('role', 'status')
    out.push(cn)
    return out
  }

  select.addEventListener('change', () => {
    reset()
    selectedId = null
    view = null
    o.onSelect?.(null)
    render()
  })
  render()
  return { render, selected: chosen }
}
