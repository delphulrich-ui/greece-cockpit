import greece from '../data/greece.json'
import { places, hasCoords } from './plan'

// Projection simple : 100 unités par degré de latitude, longitude corrigée à ~38° N.
export const X = (lon) => (lon - 19) * 79
export const Y = (lat) => (42 - lat) * 100

export const LAND = greece.map(
  (ring) => 'M' + ring.map((c) => X(c[0]).toFixed(1) + ',' + Y(c[1]).toFixed(1)).join('L') + 'Z'
)

export const pointsOf = (path) => path.map((c) => X(c[0]).toFixed(1) + ',' + Y(c[1]).toFixed(1)).join(' ')

// Cadre 4/3 qui contient les lieux et le tracé, avec une marge minimale propre à chaque jour.
export function fitBox(coords, minPad = 8) {
  const xs = coords.map((c) => X(c[0]))
  const ys = coords.map((c) => Y(c[1]))
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const pad = Math.max(Math.max(x1 - x0, ((y1 - y0) * 4) / 3) * 0.28, minPad)
  x0 -= pad; x1 += pad; y0 -= pad * 0.75; y1 += pad * 0.75
  let w = x1 - x0, h = y1 - y0
  if (w / h > 4 / 3) { const nh = (w * 3) / 4; y0 -= (nh - h) / 2; h = nh }
  else { const nw = (h * 4) / 3; x0 -= (nw - w) / 2; w = nw }
  return { x: x0, y: y0, w, h }
}

export const wazeUrl = (query) =>
  'https://waze.com/ul?q=' + encodeURIComponent(query) + '&navigate=yes'

// Point de référence de la météo d'une journée : premier site visité, sinon premier lieu de l'étape.
export function weatherPoint(day) {
  const ps = day.steps.map((s) => s.place && places[s.place]).filter(hasCoords)
  const p = ps.find((x) => x.type === 'poi') || ps[0]
  return p ? { lat: p.lat, lon: p.lon, name: p.name } : { lat: day.path[0][1], lon: day.path[0][0], name: day.night || day.title }
}
