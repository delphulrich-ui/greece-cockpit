import { useEffect, useState } from 'react'

// Open-Meteo : service gratuit sans clé. Prévisions disponibles environ 16 jours à l'avance.
const CODES = [
  [[0], 'Ciel dégagé', '☀️'], [[1, 2], 'Peu nuageux', '🌤️'], [[3], 'Couvert', '☁️'], [[45, 48], 'Brouillard', '🌫️'],
  [[51, 53, 55, 56, 57], 'Bruine', '🌦️'], [[61, 63, 65, 66, 67, 80, 81, 82], 'Pluie', '🌧️'],
  [[71, 73, 75, 77, 85, 86], 'Neige', '❄️'], [[95, 96, 99], 'Orage', '⛈️'],
]
export const describeCode = (c) => { const f = CODES.find(([l]) => l.includes(c)); return f ? { label: f[1], icon: f[2] } : { label: 'Variable', icon: '⛅' } }

const hhmm = (s) => (s ? s.slice(11, 16).replace(':', ' h ') : '')

async function load(lat, lon, date) {
  const key = `wx:${lat.toFixed(2)},${lon.toFixed(2)},${date}`
  let cached = null
  try { cached = JSON.parse(localStorage.getItem(key) || 'null') } catch { /* cache illisible */ }
  if (cached && Date.now() - cached.at < 3 * 3600e3) return { data: cached.d, stale: false }
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset&timezone=Europe%2FAthens&start_date=${date}&end_date=${date}`
    const r = await fetch(url)
    if (!r.ok) throw new Error(String(r.status))
    const j = await r.json()
    const d = j.daily
    const data = { code: d.weather_code[0], tmax: Math.round(d.temperature_2m_max[0]), tmin: Math.round(d.temperature_2m_min[0]), rain: d.precipitation_probability_max[0], wind: Math.round(d.wind_speed_10m_max[0]), sunrise: hhmm(d.sunrise[0]), sunset: hhmm(d.sunset[0]) }
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), d: data })) } catch { /* stockage plein */ }
    return { data, stale: false }
  } catch {
    return cached ? { data: cached.d, stale: true } : { data: null, stale: false }
  }
}

// date : objet Date du jour concerné. Renvoie { status: 'off'|'far'|'loading'|'ok'|'none', data, stale }.
export function useWeather(lat, lon, date) {
  const iso = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` : null
  const [res, setRes] = useState({ status: 'off' })
  useEffect(() => {
    if (!iso) { setRes({ status: 'off' }); return }
    const ahead = (new Date(iso + 'T12:00:00') - new Date()) / 864e5
    if (ahead > 15) { setRes({ status: 'far', ahead: Math.ceil(ahead - 15) }); return }
    let live = true
    setRes({ status: 'loading' })
    load(lat, lon, iso).then(({ data, stale }) => { if (live) setRes(data ? { status: 'ok', data, stale } : { status: 'none' }) })
    return () => { live = false }
  }, [lat, lon, iso])
  return res
}
