// A real map: OpenStreetMap picture tiles with our own markers on top. Drag to move, +/- or the keyboard
// to zoom. If the pictures cannot load (offline, blocked) the markers still show on a plain background.
// KELELA sends nothing: only the browser asks the tile server for the pictures (stated in the page).
import { el } from './dom'
import type { Features } from './features'
import { type Placed, type Point, MAX_ZOOM, MIN_ZOOM, TILE, clampZoom, fromPx, toPx } from './geo'

export type MapMarker = Placed & { medical: boolean }
export type TileMapOptions = {
  center: Point
  zoom: number
  markers: MapMarker[]
  selectedId: string | null
  user: Point | null
  feat: Features
  kindLabel: (m: MapMarker) => string
  onSelect: (id: string) => void
  onView: (center: Point, zoom: number) => void
  /** Size classes; the default is the small inline map. */
  sizing?: string
}
export const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`

export function createTileMap(o: TileMapOptions) {
  let center = o.center
  let zoom = clampZoom(o.zoom)
  const root = el('div', `relative ${o.sizing ?? 'h-[22rem]'} w-full touch-none select-none overflow-hidden rounded-xl bg-[#EEF4F9] outline-offset-2`)
  root.tabIndex = 0
  root.setAttribute('role', 'group')
  root.setAttribute('aria-label', o.feat.mapLabel)
  root.dataset.map = 'true'
  const layer = el('div', 'absolute inset-0')
  const controls = el('div', 'absolute left-2 top-2 z-20 flex flex-col gap-1')
  const attribution = el('a', 'absolute bottom-0 right-0 z-20 bg-white/85 px-1.5 py-0.5 text-[11px] text-slate-700 underline', '© OpenStreetMap contributors')
  attribution.href = 'https://www.openstreetmap.org/copyright'
  attribution.target = '_blank'
  attribution.rel = 'noopener noreferrer'
  root.append(layer, controls, attribution)

  const size = () => ({ w: root.clientWidth || 360, h: root.clientHeight || 352 })

  function zoomBtn(label: string, text: string, delta: number, key: string) {
    const b = el('button', 'grid h-9 w-9 place-items-center rounded-lg bg-white text-lg font-bold text-teal-900 shadow ring-1 ring-slate-300 hover:bg-teal-100 disabled:opacity-40', text)
    b.type = 'button'
    b.dataset.key = key
    b.setAttribute('aria-label', label)
    b.addEventListener('pointerdown', (e) => e.stopPropagation())
    b.addEventListener('click', () => setZoom(zoom + delta))
    return b
  }
  const zin = zoomBtn(o.feat.zoomIn, '+', 1, 'zoom-in')
  const zout = zoomBtn(o.feat.zoomOut, '−', -1, 'zoom-out')
  controls.append(zin, zout)

  function setZoom(z: number) {
    zoom = clampZoom(z)
    o.onView(center, zoom)
    layout()
  }

  function marker(m: MapMarker, x: number, y: number) {
    const on = m.id === o.selectedId
    const colour = m.medical ? 'bg-teal-800' : 'bg-red-700'
    const b = el('button', `absolute z-10 grid ${on ? 'h-9 w-9 ring-4 ring-white' : 'h-7 w-7 ring-2 ring-white'} place-items-center ${m.medical ? 'rounded-full' : 'rounded-md'} ${colour} text-sm font-bold text-white shadow-lg`, m.medical ? '+' : '!')
    b.type = 'button'
    b.style.left = `${x}px`
    b.style.top = `${y}px`
    b.style.transform = 'translate(-50%, -50%)'
    if (on) b.style.zIndex = '15'
    b.dataset.marker = m.id
    b.dataset.key = `m-${m.id}`
    b.setAttribute('aria-label', `${m.name}, ${o.kindLabel(m)}`)
    b.setAttribute('aria-pressed', String(on))
    b.addEventListener('pointerdown', (e) => e.stopPropagation())
    b.addEventListener('click', () => o.onSelect(m.id))
    return b
  }

  function layout() {
    const { w, h } = size()
    const c = toPx(center, zoom)
    const left = c.x - w / 2
    const top = c.y - h / 2
    layer.replaceChildren()
    layer.style.transform = ''
    const n = 2 ** zoom
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + w) / TILE); tx++) {
      for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + h) / TILE); ty++) {
        if (ty < 0 || ty >= n) continue
        const img = el('img', 'pointer-events-none absolute max-w-none')
        img.alt = ''
        img.draggable = false
        img.width = TILE
        img.height = TILE
        // OpenStreetMap's tile servers block requests that identify no website at all (that is the "Access blocked"
        // picture). 'origin' sends only the site address, never the page path or anything typed.
        img.referrerPolicy = 'origin'
        img.style.left = `${tx * TILE - left}px`
        img.style.top = `${ty * TILE - top}px`
        img.dataset.tile = `${zoom}/${((tx % n) + n) % n}/${ty}`
        img.src = TILE_URL(zoom, ((tx % n) + n) % n, ty)
        img.addEventListener('error', () => img.remove())
        layer.append(img)
      }
    }
    for (const m of o.markers) {
      const p = toPx(m, zoom)
      const x = p.x - left
      const y = p.y - top
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue
      layer.append(marker(m, x, y))
    }
    if (o.user) {
      const p = toPx(o.user, zoom)
      const dot = el('div', 'absolute z-10 h-4 w-4 rounded-full bg-blue-600 ring-4 ring-white shadow')
      dot.dataset.you = 'true'
      dot.style.left = `${p.x - left}px`
      dot.style.top = `${p.y - top}px`
      dot.style.transform = 'translate(-50%, -50%)'
      const label = el('span', 'absolute z-10 rounded bg-white/90 px-1 text-xs font-bold text-teal-900')
      label.textContent = o.feat.you
      label.style.left = `${p.x - left}px`
      label.style.top = `${p.y - top + 12}px`
      label.style.transform = 'translateX(-50%)'
      layer.append(dot, label)
    }
    zin.disabled = zoom >= MAX_ZOOM
    zout.disabled = zoom <= MIN_ZOOM
  }

  // Drag to move: the layer follows the pointer, then the view is recomputed on release.
  let drag: { x: number; y: number; id: number } | null = null
  root.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
    root.setPointerCapture?.(e.pointerId)
  })
  root.addEventListener('pointermove', (e) => {
    if (!drag) return
    layer.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px)`
  })
  const end = (e: PointerEvent) => {
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    drag = null
    if (Math.abs(dx) + Math.abs(dy) < 3) return
    const c = toPx(center, zoom)
    center = fromPx(c.x - dx, c.y - dy, zoom)
    o.onView(center, zoom)
    layout()
  }
  root.addEventListener('pointerup', end)
  root.addEventListener('pointercancel', end)
  root.addEventListener('keydown', (e) => {
    if (e.target !== root) return
    const step = 80
    const c = toPx(center, zoom)
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const mv = moves[e.key]
    if (mv) {
      e.preventDefault()
      center = fromPx(c.x + mv[0], c.y + mv[1], zoom)
      o.onView(center, zoom)
      layout()
    } else if (e.key === '+' || e.key === '=') setZoom(zoom + 1)
    else if (e.key === '-') setZoom(zoom - 1)
  })
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => layout()).observe(root)
  else window.addEventListener('resize', layout)

  layout()
  return { el: root, layout, view: () => ({ center, zoom }) }
}
