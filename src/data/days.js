import raw from './days.json'
import routes from './routes.json'

// Décodage d'une polyligne (précision 5) en [lon, lat].
export function decodePolyline(s) {
  const out = []
  let i = 0, lat = 0, lon = 0
  while (i < s.length) {
    for (let k = 0; k < 2; k++) {
      let shift = 0, res = 0, b
      do { b = s.charCodeAt(i++) - 63; res |= (b & 31) << shift; shift += 5 } while (b >= 32)
      const d = res & 1 ? ~(res >> 1) : res >> 1
      if (k === 0) lat += d; else lon += d
    }
    out.push([lon / 1e5, lat / 1e5])
  }
  return out
}

// Tracés routiers calculés à l'avance (OSRM / OpenStreetMap) : aucun réseau nécessaire pendant le voyage.
// Jour 2 (à pied) et jours sans tracé : tracé simplifié d'origine.
const days = raw.map((d) => (routes[d.id] ? { ...d, path: decodePolyline(routes[d.id].g) } : d))
export default days
