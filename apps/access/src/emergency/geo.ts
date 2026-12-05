// Pure geometry for the nearby map. No DOM, no network. Positions live in memory only.
import { type Facility, hasPosition } from './logic'

export type Point = { lat: number; lon: number }
export type Placed = Facility & { lat: number; lon: number }

const R = 6371 // km

/** Great-circle distance in kilometres. */
export function haversineKm(a: Point, b: Point): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function placed(list: Facility[]): Placed[] {
  return list.filter(hasPosition) as Placed[]
}

/** Nearest first. */
export function byDistance<T extends Point>(list: T[], from: Point): (T & { km: number })[] {
  return list.map((f) => ({ ...f, km: haversineKm(from, f) })).sort((a, b) => a.km - b.km)
}

/** Centre of the box around the points, so a region without a known user position still frames its places. */
export function centreOf(points: Point[]): Point | null {
  if (!points.length) return null
  const lats = points.map((p) => p.lat)
  const lons = points.map((p) => p.lon)
  return { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lon: (Math.min(...lons) + Math.max(...lons)) / 2 }
}

export function formatKm(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}

/** Directions use a real map position, so they are never offered for a fictional (sample) entry. */
export function canDirect(f: Facility): f is Placed {
  return !f.synthetic && hasPosition(f)
}
const pos = (f: Placed) => `${f.lat.toFixed(5)},${f.lon.toFixed(5)}`
/** The user's own position is NOT put in the link; the map app asks the device itself. */
export function directionsUrl(f: Placed): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${pos(f)}&travelmode=driving`
}
export function osmUrl(f: Placed): string {
  return `https://www.openstreetmap.org/?mlat=${f.lat.toFixed(5)}&mlon=${f.lon.toFixed(5)}#map=17/${f.lat.toFixed(5)}/${f.lon.toFixed(5)}`
}

// ---- Web Mercator tile maths (the "slippy map" used by OpenStreetMap) ----
export const TILE = 256
export const MIN_ZOOM = 9
export const MAX_ZOOM = 18
export const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z)))

/** World pixel position of a point at a zoom level. */
export function toPx(p: Point, z: number): { x: number; y: number } {
  const n = TILE * 2 ** z
  const lat = Math.max(-85.0511, Math.min(85.0511, p.lat))
  const rad = (lat * Math.PI) / 180
  return { x: ((p.lon + 180) / 360) * n, y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n }
}
export function fromPx(x: number, y: number, z: number): Point {
  const n = TILE * 2 ** z
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI
  return { lat, lon: (x / n) * 360 - 180 }
}
/** Largest zoom at which every point fits inside a width x height view (with a margin). */
export function fitZoom(points: Point[], width: number, height: number, max = 16): number {
  if (points.length < 2) return clampZoom(max)
  for (let z = clampZoom(max); z >= MIN_ZOOM; z--) {
    const px = points.map((p) => toPx(p, z))
    const w = Math.max(...px.map((q) => q.x)) - Math.min(...px.map((q) => q.x))
    const h = Math.max(...px.map((q) => q.y)) - Math.min(...px.map((q) => q.y))
    if (w <= width * 0.8 && h <= height * 0.8) return z
  }
  return MIN_ZOOM
}
