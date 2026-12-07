import { useEffect, useRef, useState } from 'react'
import places from '../data/places.json'
import { setItem, val } from '../lib/store'
import { dots, fmtMin } from '../lib/util'
import { wazeUrl } from '../lib/geo'

const BASE = import.meta.env.BASE_URL

export function Photo({ place }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [place.id])
  if (failed) {
    return <figure className="ph empty"><span><b>{place.name}</b>Photo à venir</span></figure>
  }
  // Fichier attendu : public/photos/<id>.jpg (voir le README)
  return (
    <figure className="ph">
      <img src={`${BASE}photos/${place.id}.jpg`} alt={place.name} loading="lazy" onError={() => setFailed(true)} />
    </figure>
  )
}

export function WazeButton({ placeId, lodging }) {
  const p = places[placeId]
  const q = p.type === 'base' && lodging ? lodging : p.query
  return (
    <a className="go" href={wazeUrl(q)} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l7.5 19-7.5-4.3L4.5 21z" /></svg>
      Y aller avec Waze
    </a>
  )
}

// Champ de notes : saisie locale immédiate, enregistrement après une courte pause.
export function NoteField({ id, name, label, placeholder, value }) {
  const [text, setText] = useState(value)
  const timer = useRef(0)
  useEffect(() => setText(value), [value])
  const change = (e) => {
    const v = e.target.value
    setText(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setItem(name, v), 500)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div>
      <label className="lab" htmlFor={id}>{label}</label>
      <textarea id={id} value={text} onChange={change} onBlur={() => { clearTimeout(timer.current); if (text !== value) setItem(name, text) }} placeholder={placeholder} />
    </div>
  )
}

export function StepCard({ day, index, step, state, isNext, open, onToggleOpen, onToggleDone }) {
  const key = `${day.id}:${index}`
  const done = !!val(state, `done:${key}`, false)
  const p = step.place ? places[step.place] : null
  const lodging = p ? val(state, `lodging:${p.id}`, '') : ''
  return (
    <li className={`step${done ? ' done' : ''}${isNext ? ' cur' : ''}`} id={`step-${index}`}>
      <div className="srow">
        <button className="chk" type="button" aria-pressed={done} aria-label="Marquer comme fait" onClick={() => onToggleDone(key, !done)}>
          <span>{done ? '✓' : ''}</span>
        </button>
        <button className="shead" type="button" aria-expanded={open} onClick={onToggleOpen}>
          <span className="t">{step.time}</span>
          <span className="tt">{step.title}</span>
          {step.text && <span className="ds">{step.text}</span>}
        </button>
      </div>
      {open && (
        <div className="sbody">
          {p && <Photo place={p} />}
          {p && <p>{p.description}</p>}
          {p && (p.minutes > 0 || p.kids > 0) && (
            <div className="chips">
              {p.minutes > 0 && <span className="chip">Visite : <b>{fmtMin(p.minutes)}</b></span>}
              {p.kids > 0 && <span className="chip">Enfants <span className="dots" aria-label={`${p.kids} sur 5`}>{dots(p.kids)}</span></span>}
            </div>
          )}
          {p?.tip && <div className="tip">{p.tip}</div>}
          {p && <WazeButton placeId={p.id} lodging={lodging} />}
          {p?.type === 'base' && (
            <LodgingField baseId={p.id} value={lodging} />
          )}
          <NoteField id={`n-${index}`} name={`note:${key}`} label="Notes" placeholder="Ce qu'on a vu, adresses, idées…" value={val(state, `note:${key}`, '')} />
        </div>
      )}
    </li>
  )
}

export function LodgingField({ baseId, value, label = "Adresse de l'hébergement" }) {
  const [text, setText] = useState(value)
  const timer = useRef(0)
  useEffect(() => setText(value), [value])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div>
      <label className="lab" htmlFor={`lg-${baseId}`}>{label}</label>
      <input
        className="in" id={`lg-${baseId}`} value={text} placeholder="Nom ou adresse, utilisée pour le GPS"
        onChange={(e) => { const v = e.target.value; setText(v); clearTimeout(timer.current); timer.current = setTimeout(() => setItem(`lodging:${baseId}`, v), 500) }}
        onBlur={() => { clearTimeout(timer.current); if (text !== value) setItem(`lodging:${baseId}`, text) }}
      />
    </div>
  )
}
