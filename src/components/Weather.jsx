import { useWeather, describeCode } from '../lib/weather'

export default function Weather({ lat, lon, date, where }) {
  const w = useWeather(lat, lon, date)
  if (w.status === 'off') return null
  if (w.status === 'far') return <div className="card wx"><p className="note">Météo : les prévisions apparaissent environ 15 jours avant la date (dans {w.ahead} jour{w.ahead > 1 ? 's' : ''}).</p></div>
  if (w.status === 'loading') return <div className="card wx"><p className="note">Météo en cours de chargement…</p></div>
  if (w.status === 'none') return <div className="card wx"><p className="note">Météo indisponible (pas de réseau).</p></div>
  const d = w.data, c = describeCode(d.code)
  return (
    <div className="card wx">
      <div className="wxmain"><span className="wxi" aria-hidden="true">{c.icon}</span>
        <div><b>{c.label}</b><span>{d.tmin}° / {d.tmax}° · {where}</span></div></div>
      <div className="chips">
        <span className="chip">Pluie : <b>{d.rain ?? 0} %</b></span>
        <span className="chip">Vent : <b>{d.wind} km/h</b></span>
        <span className="chip">Lever : <b>{d.sunrise}</b></span>
        <span className="chip">Coucher : <b>{d.sunset}</b></span>
      </div>
      {w.stale && <p className="note">Dernière météo enregistrée : réseau indisponible.</p>}
    </div>
  )
}
