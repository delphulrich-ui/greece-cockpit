export const fmtMin = (m) => (m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''))
export const dots = (n) => '●'.repeat(n) + '○'.repeat(5 - n)
export const fmtDate = (d) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })

// Jour n du voyage à partir de la date du jour 1 (format AAAA-MM-JJ).
export function dayDate(start, i) {
  if (!start) return null
  const d = new Date(start + 'T12:00:00')
  d.setDate(d.getDate() + i)
  return d
}
export function todayIndex(start) {
  if (!start) return -1
  const now = new Date(new Date().toDateString())
  return Math.round((now - new Date(start + 'T00:00:00')) / 864e5)
}
