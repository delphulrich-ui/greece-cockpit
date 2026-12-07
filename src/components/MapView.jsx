import { useEffect, useMemo, useRef, useState } from 'react'
import { days, places, hasCoords } from '../lib/plan'
import { LAND, X, Y, pointsOf, fitBox } from '../lib/geo'

const COLORS = { air: 'var(--air)', base: 'var(--base)', poi: 'var(--poi)' }
const LABEL = { r: [1, 5, 'start'], l: [-1, 5, 'end'], t: [0, -1, 'middle'], b: [0, 1, 'middle'] }

function useTweenBox(target) {
  const [box, setBox] = useState(target)
  const ref = useRef(target)
  useEffect(() => {
    const from = { ...ref.current }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const D = reduce ? 0 : 600
    const t0 = performance.now()
    let raf
    const step = (now) => {
      const u = D ? Math.min(1, (now - t0) / D) : 1
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2
      const b = {}
      for (const k of ['x', 'y', 'w', 'h']) b[k] = from[k] + (target[k] - from[k]) * e
      ref.current = b; setBox(b)
      if (u < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target.x, target.y, target.w, target.h]) // eslint-disable-line react-hooks/exhaustive-deps
  return box
}

export default function MapView({ day, dayIndex, nextPlace, donePlaces, onPick }) {
  const target = useMemo(() => {
    const coords = [...day.path, ...day.steps.filter((s) => hasCoords(places[s.place])).map((s) => [places[s.place].lon, places[s.place].lat])]
    return fitBox(coords, day.minPad || 8)
  }, [day])
  const box = useTweenBox(target)
  const k = box.w / 800
  const shown = [...new Set(day.steps.map((s) => s.place).filter((id) => hasCoords(places[id])))]

  return (
    <div className="mapwrap">
      <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} role="img" aria-label="Carte de l'itinéraire du jour">
        {LAND.map((d, i) => (
          <path key={i} d={d} fill="var(--land)" stroke="var(--land-edge)" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        ))}
        {days.map((d, j) => j !== dayIndex && (
          <polyline key={d.id} points={pointsOf(d.path)} fill="none" stroke="var(--ghost)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" opacity=".45" />
        ))}
        <polyline points={pointsOf(day.path)} fill="none" stroke="var(--panel)" strokeWidth="8" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
        <polyline className="route" points={pointsOf(day.path)} fill="none" stroke="var(--route)" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 9" />
        {shown.map((id) => {
          const p = places[id]
          const s = p.type === 'base' ? 10 : 8
          const [lx, ly, anchor] = LABEL[p.label]
          const dx = lx * (s + 7)
          const dy = ly === 5 ? 5 : ly === -1 ? -s - 9 : s + 19
          return (
            <g key={id} transform={`translate(${X(p.lon)},${Y(p.lat)}) scale(${k})`} opacity={donePlaces.has(id) ? 0.55 : 1} onClick={() => onPick(id)} style={{ cursor: 'pointer' }}>
              {id === nextPlace && <circle r={s + 7} fill="none" stroke="var(--route)" strokeWidth="3" />}
              {p.type === 'base'
                ? <rect x={-s} y={-s} width={2 * s} height={2 * s} rx="3" fill={COLORS.base} stroke="#fff" strokeWidth="2.5" />
                : <circle r={s} fill={COLORS[p.type]} stroke="#fff" strokeWidth="2.5" />}
              <text x={dx} y={dy} textAnchor={anchor} fontSize="15" fontWeight="700" fill="var(--ink)" stroke="var(--land)" strokeWidth="4" paintOrder="stroke" strokeLinejoin="round">{p.name}</text>
            </g>
          )
        })}
      </svg>
      <div className="legend">
        <span><i style={{ background: 'var(--air)' }} />Aéroport</span>
        <span><i style={{ background: 'var(--base)' }} />Lieu de nuit</span>
        <span><i style={{ background: 'var(--poi)' }} />Étape</span>
        <span><i style={{ background: 'var(--route)' }} />Trajet du jour</span>
      </div>
    </div>
  )
}
