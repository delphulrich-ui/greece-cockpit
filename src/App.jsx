import { useEffect, useMemo, useRef, useState } from 'react'
import { days, places, applyPlan } from './lib/plan'
import { useStore, setItem, val, watchLocalChanges } from './lib/store'
import { createSync } from './lib/sync'
import { dayDate, fmtDate, fmtMin, todayIndex } from './lib/util'
import MapView from './components/MapView'
import Weather from './components/Weather'
import { weatherPoint } from './lib/geo'
import { StepCard, WazeButton } from './components/Steps'
import { Carnet, Reglages } from './components/Views'
import Sommaire from './components/Sommaire'
import { NoteField } from './components/Steps'

const sync = createSync((s) => window.dispatchEvent(new CustomEvent('sync-status', { detail: s })))

function initialDay(start) {
  const h = days.findIndex((d) => '#' + d.id === location.hash)
  if (h >= 0) return h
  const t = todayIndex(start)
  if (t >= 0 && t < days.length) return t
  try { const v = Number(localStorage.getItem('greece-cockpit-day')); if (v >= 0 && v < days.length) return v } catch { /* ignoré */ }
  return 0
}

export default function App() {
  const state = useStore()
  applyPlan(state)
  const start = val(state, 'start', '')
  const [view, setView] = useState('sommaire')
  const [dayIndex, setDayIndex] = useState(() => initialDay(start))
  const [open, setOpen] = useState(-1)
  const [syncStatus, setSyncStatus] = useState('off')
  const day = days[Math.min(dayIndex, days.length - 1)]
  const tabsRef = useRef(null)

  useEffect(() => {
    const h = (e) => setSyncStatus(e.detail)
    window.addEventListener('sync-status', h)
    const off = watchLocalChanges(() => sync.kick())
    sync.start()
    return () => { window.removeEventListener('sync-status', h); off(); sync.stop() }
  }, [])

  useEffect(() => {
    history.replaceState(null, '', '#' + day.id)
    try { localStorage.setItem('greece-cockpit-day', String(dayIndex)) } catch { /* ignoré */ }
    tabsRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [dayIndex, day.id, view])

  const isDone = (i) => !!val(state, `done:${day.id}:${i}`, false)
  const nextIndex = day.steps.findIndex((s, i) => s.place && !isDone(i))
  const next = nextIndex >= 0 ? day.steps[nextIndex] : null
  const doneCount = day.steps.filter((_, i) => isDone(i)).length
  const donePlaces = useMemo(() => {
    const set = new Set()
    for (const id of new Set(day.steps.map((s) => s.place).filter(Boolean))) {
      if (day.steps.every((s, i) => s.place !== id || val(state, `done:${day.id}:${i}`, false))) set.add(id)
    }
    return set
  }, [state, day])

  const todayI = todayIndex(start)
  const goDay = (i) => { setDayIndex(i); setOpen(-1); setView('jour'); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const pickPlace = (id) => {
    const i = day.steps.findIndex((s) => s.place === id)
    if (i >= 0) { setOpen(i); setTimeout(() => document.getElementById(`step-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50) }
  }
  const dt = dayDate(start, dayIndex)

  return (
    <>
      <header className="top">
        <div className="row"><h1>Grèce en famille</h1><small>Fin avril · 8 jours · 3 bases</small></div>
        {view === 'jour' && <nav className="tabs" ref={tabsRef} role="tablist" aria-label="Jours du voyage">
          {days.map((d, i) => {
            const date = dayDate(start, i)
            return (
              <button key={d.id} type="button" role="tab" aria-selected={i === dayIndex} className={`tab${i === todayI ? ' today' : ''}`} onClick={() => goDay(i)}>
                <b>{d.tab}</b><span>{date ? fmtDate(date) : d.short}</span>
              </button>
            )
          })}
        </nav>}
      </header>

      <main className="wrap">
        {view === 'jour' && (
          <>
            <MapView day={day} dayIndex={dayIndex} nextPlace={next?.place} donePlaces={donePlaces} onPick={pickPlace} />
            <div className="card dayhead">
              <h2>{day.tab} · {day.title}</h2>
              <p>{dt ? fmtDate(dt) + ' · ' : ''}{day.subtitle}</p>
              <div className="kpis">
                <div className="kpi"><b>{day.km}</b><span>km</span></div>
                <div className="kpi"><b>{day.drive}</b><span>{day.driveLabel || 'de route'}</span></div>
                <div className="kpi"><b>{doneCount}/{day.steps.length}</b><span>étapes faites</span></div>
                <div className="kpi"><b>{day.night}</b><span>nuit</span></div>
              </div>
            </div>

            {dt && <Weather lat={weatherPoint(day).lat} lon={weatherPoint(day).lon} date={dt} where={weatherPoint(day).name} />}

            {next ? (
              <div className="card next">
                <span className="lbl">Prochaine étape</span>
                <h3>{next.title}</h3>
                <p>{next.time} · {places[next.place].name}{places[next.place].minutes ? ' · visite ' + fmtMin(places[next.place].minutes) : ''}</p>
                <WazeButton placeId={next.place} lodging={val(state, `lodging:${next.place}`, '')} />
                <div className="btns">
                  <button className="btn pri" type="button" onClick={() => setItem(`done:${day.id}:${nextIndex}`, true)}>Étape faite</button>
                  <button className="btn" type="button" onClick={() => { setOpen(nextIndex); setTimeout(() => document.getElementById(`step-${nextIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50) }}>Détails</button>
                </div>
              </div>
            ) : (
              <div className="card next done">
                <span className="lbl">Journée terminée</span>
                <h3>Toutes les étapes sont faites</h3>
                {dayIndex < days.length - 1 && <button className="btn pri" type="button" onClick={() => goDay(dayIndex + 1)}>Voir le jour suivant</button>}
              </div>
            )}

            <ol className="steps">
              {day.steps.map((s, i) => (
                <StepCard key={i} day={day} index={i} step={s} state={state} isNext={i === nextIndex} open={open === i}
                  onToggleOpen={() => setOpen(open === i ? -1 : i)}
                  onToggleDone={(key, v) => setItem(`done:${key}`, v)} />
              ))}
            </ol>

            <div className="card">
              <NoteField id="day-note" name={`note:${day.id}`} label="Notes du jour" placeholder="Souvenirs, dépenses, idées pour demain…" value={val(state, `note:${day.id}`, '')} />
            </div>
          </>
        )}
        {view === 'sommaire' && <Sommaire state={state} onGoDay={goDay} />}
        {view === 'carnet' && <Carnet state={state} />}
        {view === 'reglages' && <Reglages state={state} syncStatus={syncStatus} onSyncConfig={() => sync.start()} />}
      </main>

      <nav className="bar" aria-label="Sections">
        {[['sommaire', 'Sommaire'], ['jour', 'Jour'], ['carnet', 'Carnet'], ['reglages', 'Réglages']].map(([v, l]) => (
          <button key={v} type="button" aria-current={view === v ? 'page' : undefined} onClick={() => { setView(v); window.scrollTo({ top: 0 }) }}>{l}</button>
        ))}
      </nav>
    </>
  )
}
