import baseDays from '../data/days'
import basePlaces from '../data/places.json'
import { getState } from './store'

// Itinéraire vivant : les jours et les lieux d'origine, modifiés par les données du carnet de voyage.
//   "plan:order"  liste des identifiants de jours, dans l'ordre (absent = ordre d'origine)
//   "day:<id>"    jour modifié ou ajouté ; { del: true } rétablit le jour d'origine
//   "place:<id>"  lieu modifié ou ajouté ; { del: true } supprime un lieu ajouté
// `days` et `places` sont des objets partagés, mis à jour sur place : les composants les lisent directement.
export const days = []
export const places = {}
let version = 0
let signature = null
export const planVersion = () => version

const rad = (x) => (x * Math.PI) / 180
function dist(a, b) {
  const R = 6371, dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
export const hasCoords = (p) => !!p && Number.isFinite(p.lon) && Number.isFinite(p.lat)

const fmtDrive = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ' ' + String(min % 60).padStart(2, '0') : ''}`)

function estimate(path) {
  let d = 0
  for (let i = 1; i < path.length; i++) d += dist(path[i - 1], path[i])
  const km = Math.round(d * 1.3)
  return { km, drive: km < 2 ? '—' : fmtDrive(Math.round((km / 65) * 60 / 5) * 5) }
}

export function normalizePlace(id, o) {
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : undefined }
  return {
    label: 'r', type: 'poi', minutes: 0, kids: 0, description: '', ...o, id,
    lon: num(o.lon), lat: num(o.lat),
    minutes: Math.max(0, Math.round(Number(o.minutes) || 0)), kids: Math.min(5, Math.max(0, Math.round(Number(o.kids) || 0))),
    query: o.query || (o.name ? o.name + ', Grèce' : ''),
  }
}

export function applyPlan(state) {
  const sig = Object.keys(state.items).filter((n) => n.startsWith('day:') || n.startsWith('place:') || n === 'plan:order').sort().map((n) => n + '@' + state.items[n].t).join('|')
  if (sig === signature) return
  signature = sig; version++

  for (const k of Object.keys(places)) delete places[k]
  for (const [id, p] of Object.entries(basePlaces)) places[id] = p
  for (const [n, it] of Object.entries(state.items)) {
    if (!n.startsWith('place:') || !it.v) continue
    const id = n.slice(6)
    if (it.v.del) { if (!basePlaces[id]) delete places[id]; continue }
    places[id] = normalizePlace(id, { ...(basePlaces[id] || {}), ...it.v })
  }

  const baseById = Object.fromEntries(baseDays.map((d) => [d.id, d]))
  const stored = state.items['plan:order']?.v
  const order = Array.isArray(stored) ? stored : baseDays.map((d) => d.id)
  const out = []
  for (const id of order) {
    const ov = state.items['day:' + id]?.v
    const src = ov && !ov.del ? ov : baseById[id]
    if (!src) continue
    const steps = (src.steps || []).map((s) => ({ time: s.time || '', title: s.title || '', text: s.text || '', place: s.place && places[s.place] ? s.place : null }))
    const base = baseById[id]
    const same = base && steps.map((s) => s.place).join() === base.steps.map((s) => s.place).join()
    let path = same ? base.path : steps.map((s) => places[s.place]).filter(hasCoords).map((p) => [p.lon, p.lat])
    // Jour modifié : le trajet part de la dernière position du jour précédent (la base de la nuit).
    if (!same && path.length && out.length) path = [out[out.length - 1].path.at(-1), ...path]
    if (!path.length) path = [[23.2, 38.2]]
    const est = estimate(path)
    const km = src.km !== '' && src.km != null && Number.isFinite(Number(src.km)) ? Number(src.km) : est.km
    out.push({ ...src, id, steps, path, km, drive: src.drive || est.drive, tab: '', short: src.short || src.title || '', title: src.title || '', subtitle: src.subtitle || '', night: src.night || '', minPad: src.minPad || (same ? base.minPad : 8) || 8, custom: !base, edited: !!(ov && !ov.del) })
  }
  out.forEach((d, i) => { d.tab = `Jour ${i + 1}` })
  days.length = 0
  days.push(...out)
}

// Bases de nuit, déduites des jours : une base par nom de nuit, dans l'ordre du voyage.
export function basesOf() {
  const map = new Map()
  days.forEach((d, i) => {
    if (!d.night) return
    const b = map.get(d.night) || { name: d.night, first: i, last: i, nights: 0 }
    b.last = i; b.nights++
    map.set(d.night, b)
  })
  return [...map.values()].map((b) => {
    const p = Object.values(places).find((x) => x.type === 'base' && x.name.toLowerCase().startsWith(b.name.toLowerCase()))
    return { ...b, id: p ? p.id : 'n-' + b.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-') }
  })
}

export const newId = (pre) => pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
export const baseDayIds = baseDays.map((d) => d.id)
export const baseDayById = (id) => baseDays.find((d) => d.id === id)
export const orderNow = () => days.map((d) => d.id)

applyPlan(getState())
