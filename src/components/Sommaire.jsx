import { useMemo, useRef, useState } from 'react'
import days from '../data/days'
import places from '../data/places.json'
import { val } from '../lib/store'
import { LAND, X, Y, pointsOf, fitBox } from '../lib/geo'
import { dayDate, fmtDate, fmtMin, todayIndex } from '../lib/util'
import Weather from './Weather'
import { weatherPoint } from '../lib/geo'
import { WazeButton } from './Steps'

const COLORS = { air: 'var(--air)', base: 'var(--base)', poi: 'var(--poi)' }
const LABEL = { r: [1, 5, 'start'], l: [-1, 5, 'end'], t: [0, -1, 'middle'], b: [0, 1, 'middle'] }

// "2 h 45" -> 165, "40 min" -> 40, "4 à pied" -> 0
function driveMinutes(s) {
  if (/pied/.test(s)) return 0
  const h = /(\d+)\s*h/.exec(s)
  const m = /(\d+)\s*min/.exec(s) || /h\s*(\d+)/.exec(s)
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0)
}

function PanZoomMap({ onPick, selected, doneIds }) {
  const full = useMemo(() => {
    const coords = [...days.flatMap((d) => d.path), ...Object.values(places).map((p) => [p.lon, p.lat])]
    return fitBox(coords, 12)
  }, [])
  const [box, setBox] = useState(full)
  const svgRef = useRef(null)
  const ptrs = useRef(new Map())
  const last = useRef(null)

  const clamp = (b) => {
    const w = Math.min(Math.max(b.w, full.w / 12), full.w * 1.4)
    const h = w * (full.h / full.w)
    return { x: Math.min(Math.max(b.x, full.x - full.w * 0.3), full.x + full.w * 1.3 - w), y: Math.min(Math.max(b.y, full.y - full.h * 0.3), full.y + full.h * 1.3 - h), w, h }
  }
  const zoomAt = (b, f, cx, cy) => {
    const w = b.w / f, h = b.h / f
    return clamp({ x: cx - (cx - b.x) * (w / b.w), y: cy - (cy - b.y) * (h / b.h), w, h })
  }
  const toSvg = (clientX, clientY, b) => {
    const r = svgRef.current.getBoundingClientRect()
    return [b.x + ((clientX - r.left) / r.width) * b.w, b.y + ((clientY - r.top) / r.height) * b.h]
  }

  const onDown = (e) => {
    svgRef.current.setPointerCapture(e.pointerId)
    ptrs.current.set(e.pointerId, [e.clientX, e.clientY])
    last.current = null
  }
  const onMove = (e) => {
    if (!ptrs.current.has(e.pointerId)) return
    const prev = ptrs.current.get(e.pointerId)
    ptrs.current.set(e.pointerId, [e.clientX, e.clientY])
    const pts = [...ptrs.current.values()]
    const r = svgRef.current.getBoundingClientRect()
    if (pts.length === 1) {
      setBox((b) => clamp({ ...b, x: b.x - ((e.clientX - prev[0]) / r.width) * b.w, y: b.y - ((e.clientY - prev[1]) / r.height) * b.h }))
    } else if (pts.length === 2) {
      const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1])
      if (last.current) {
        const f = d / last.current
        const mx = (pts[0][0] + pts[1][0]) / 2, my = (pts[0][1] + pts[1][1]) / 2
        setBox((b) => { const [cx, cy] = toSvg(mx, my, b); return zoomAt(b, f, cx, cy) })
      }
      last.current = d
    }
  }
  const onUp = (e) => { ptrs.current.delete(e.pointerId); last.current = null }
  const onWheel = (e) => {
    const f = e.deltaY < 0 ? 1.2 : 1 / 1.2
    setBox((b) => { const [cx, cy] = toSvg(e.clientX, e.clientY, b); return zoomAt(b, f, cx, cy) })
  }
  const btnZoom = (f) => setBox((b) => zoomAt(b, f, b.x + b.w / 2, b.y + b.h / 2))

  const k = box.w / 800
  const zoomed = box.w < full.w * 0.55
  const ids = Object.keys(places)

  return (
    <div className="mapwrap ovmap">
      <svg ref={svgRef} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} role="img" aria-label="Carte complète du voyage, déplaçable et zoomable"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel}>
        {LAND.map((d, i) => (
          <path key={i} d={d} fill="var(--land)" stroke="var(--land-edge)" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        ))}
        {days.map((d) => (
          <g key={d.id}>
            <polyline points={pointsOf(d.path)} fill="none" stroke="var(--panel)" strokeWidth="6" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
            <polyline points={pointsOf(d.path)} fill="none" stroke="var(--route)" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" opacity=".85" />
          </g>
        ))}
        {ids.map((id) => {
          const p = places[id]
          const s = p.type === 'base' ? 10 : 7
          const [lx, ly, anchor] = LABEL[p.label]
          const dx = lx * (s + 7)
          const dy = ly === 5 ? 5 : ly === -1 ? -s - 9 : s + 19
          const showLabel = p.type !== 'poi' || zoomed || id === selected
          return (
            <g key={id} transform={`translate(${X(p.lon)},${Y(p.lat)}) scale(${k})`} opacity={doneIds.has(id) ? 0.6 : 1}
              onClick={(e) => { e.stopPropagation(); onPick(id) }} style={{ cursor: 'pointer' }}>
              <circle r={s + 10} fill="transparent" />
              {id === selected && <circle r={s + 7} fill="none" stroke="var(--route)" strokeWidth="3" />}
              {p.type === 'base'
                ? <rect x={-s} y={-s} width={2 * s} height={2 * s} rx="3" fill={COLORS.base} stroke="#fff" strokeWidth="2.5" />
                : <circle r={s} fill={COLORS[p.type]} stroke="#fff" strokeWidth="2.5" />}
              {showLabel && <text x={dx} y={dy} textAnchor={anchor} fontSize="15" fontWeight="700" fill="var(--ink)" stroke="var(--land)" strokeWidth="4" paintOrder="stroke" strokeLinejoin="round">{p.name}</text>}
            </g>
          )
        })}
      </svg>
      <div className="zoomctl">
        <button type="button" aria-label="Zoomer" onClick={() => btnZoom(1.6)}>+</button>
        <button type="button" aria-label="Dézoomer" onClick={() => btnZoom(1 / 1.6)}>−</button>
        <button type="button" aria-label="Recentrer la carte" onClick={() => setBox(full)}>⌂</button>
      </div>
      <div className="legend">
        <span><i style={{ background: 'var(--air)' }} />Aéroport</span>
        <span><i style={{ background: 'var(--base)' }} />Lieu de nuit</span>
        <span><i style={{ background: 'var(--poi)' }} />Étape</span>
        <span><i style={{ background: 'var(--route)' }} />Trajets</span>
      </div>
    </div>
  )
}

export default function Sommaire({ state, onGoDay }) {
  const [sel, setSel] = useState(null)
  const start = val(state, 'start', '')

  const stats = useMemo(() => {
    const km = days.reduce((a, d) => a + (Number(d.km) || 0), 0)
    const drive = days.reduce((a, d) => a + driveMinutes(d.drive), 0)
    const sites = Object.values(places).filter((p) => p.type === 'poi').length
    const steps = days.reduce((a, d) => a + d.steps.length, 0)
    return { km, drive, sites, steps }
  }, [])
  const doneSteps = days.reduce((a, d) => a + d.steps.filter((_, i) => val(state, `done:${d.id}:${i}`, false)).length, 0)
  const doneIds = useMemo(() => {
    const set = new Set()
    for (const d of days) for (const id of new Set(d.steps.map((s) => s.place).filter(Boolean))) {
      if (d.steps.every((s, i) => s.place !== id || val(state, `done:${d.id}:${i}`, false))) set.add(id)
    }
    return set
  }, [state])

  const dStart = dayDate(start, 0), dEnd = dayDate(start, days.length - 1)
  const bases = [['athenes', 'Athènes'], ['nauplie', 'Nauplie'], ['delphes', 'Delphes']].map(([id, name]) => {
    const list = days.map((d, i) => [d, i]).filter(([d]) => d.night === name)
    return { id, name, first: list[0]?.[1], last: list[list.length - 1]?.[1], nights: list.length }
  })
  const p = sel ? places[sel] : null
  const inDays = sel ? days.map((d, i) => [d, i]).filter(([d]) => d.steps.some((s) => s.place === sel)) : []

  const t = todayIndex(start)
  const todayDay = t >= 0 && t < days.length ? days[t] : null
  const todayNext = todayDay ? todayDay.steps.findIndex((s, i) => !val(state, `done:${todayDay.id}:${i}`, false)) : -1
  const wp = todayDay ? weatherPoint(todayDay) : null

  return (
    <>
      <div className="card today">
        <span className="lbl">Aujourd'hui</span>
        {!start && <><h3>Date de départ non renseignée</h3><p className="note">Indiquez le premier jour dans Réglages : l'application affichera ici la journée en cours, la prochaine étape et la météo.</p></>}
        {start && t < 0 && <><h3>J-{-t} avant le départ</h3><p className="note">Jour 1 : {fmtDate(dayDate(start, 0))}</p></>}
        {start && t >= days.length && <><h3>Voyage terminé</h3><p className="note">Bon retour ! Les notes, dépenses et documents restent dans le Carnet.</p></>}
        {todayDay && (
          <>
            <h3>{todayDay.tab} · {todayDay.title}</h3>
            <p className="note">{fmtDate(dayDate(start, t))} · {todayDay.km} km · nuit : {todayDay.night}</p>
            {todayNext >= 0
              ? <p><b>Prochaine étape :</b> {todayDay.steps[todayNext].time} · {todayDay.steps[todayNext].title}</p>
              : <p><b>Toutes les étapes du jour sont faites.</b></p>}
            <button type="button" className="btn pri" onClick={() => onGoDay(t)}>Ouvrir la journée</button>
          </>
        )}
      </div>
      {todayDay && <Weather lat={wp.lat} lon={wp.lon} date={dayDate(start, t)} where={wp.name} />}

      <div className="card dayhead">
        <h2>Sommaire du voyage</h2>
        <p>{dStart ? `${fmtDate(dStart)} → ${fmtDate(dEnd)}` : 'Grèce continentale · fin avril'}</p>
        <div className="kpis k3">
          <div className="kpi"><b>{days.length}</b><span>jours</span></div>
          <div className="kpi"><b>{days.length - 1}</b><span>nuits</span></div>
          <div className="kpi"><b>{bases.length}</b><span>bases</span></div>
          <div className="kpi"><b>{stats.km} km</b><span>en voiture</span></div>
          <div className="kpi"><b>{fmtMin(stats.drive)}</b><span>de route</span></div>
          <div className="kpi"><b>{stats.sites}</b><span>sites visités</span></div>
        </div>
        <div className="prog" role="progressbar" aria-valuemin={0} aria-valuemax={stats.steps} aria-valuenow={doneSteps} aria-label="Étapes faites">
          <i style={{ width: `${(doneSteps / stats.steps) * 100}%` }} />
        </div>
        <p className="note">{doneSteps} / {stats.steps} étapes faites</p>
      </div>

      <PanZoomMap onPick={setSel} selected={sel} doneIds={doneIds} />
      <p className="note maphint">Glissez pour déplacer, pincez ou utilisez + / − pour zoomer. Touchez un lieu pour le détail.</p>

      {p && (
        <div className="card sec">
          <h3>{p.name}</h3>
          <p className="note">{inDays.map(([d]) => d.tab).join(', ')}{p.minutes ? ' · visite ' + fmtMin(p.minutes) : ''}</p>
          <p>{p.description}</p>
          <WazeButton placeId={sel} lodging={val(state, `lodging:${sel}`, '')} />
          <div className="btns">
            {inDays.map(([d, i]) => <button key={d.id} type="button" className="btn" onClick={() => onGoDay(i)}>Ouvrir {d.tab}</button>)}
            <button type="button" className="btn" onClick={() => setSel(null)}>Fermer</button>
          </div>
        </div>
      )}

      <div className="card sec">
        <h3>Bases</h3>
        {bases.map((b) => (
          <button key={b.id} type="button" className="rowbtn" onClick={() => onGoDay(b.first)}>
            <b>{b.name}</b><span>Jour {b.first + 1}{b.last !== b.first ? ` à ${b.last + 1}` : ''} · {b.nights} nuit{b.nights > 1 ? 's' : ''}</span>
          </button>
        ))}
      </div>

      <div className="card sec">
        <h3>Jour par jour</h3>
        {days.map((d, i) => {
          const dt = dayDate(start, i)
          return (
            <button key={d.id} type="button" className="rowbtn" onClick={() => onGoDay(i)}>
              <b>{d.tab} · {d.title}</b>
              <span>{dt ? fmtDate(dt) + ' · ' : ''}{d.km} km · {d.drive} · nuit : {d.night}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}
