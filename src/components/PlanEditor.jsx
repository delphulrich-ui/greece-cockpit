import { useState } from 'react'
import { useStore, setItem } from '../lib/store'
import { days, places, basesOf, newId, orderNow, baseDayIds, baseDayById, hasCoords, normalizePlace } from '../lib/plan'

const MAX_JSON = 6000 // la synchro limite chaque donnée à environ 8 Ko une fois chiffrée

const Field = ({ id, label, children }) => (
  <div><label className="lab" htmlFor={id}>{label}</label>{children}</div>
)

export function PlaceEditor({ initial, onSave, onCancel }) {
  const isBase = !!initial && initial.base
  const [d, setD] = useState({
    name: initial?.name || '', query: initial?.query || '', description: initial?.description || '', tip: initial?.tip || '',
    minutes: initial?.minutes ?? 60, kids: initial?.kids ?? 3, type: initial?.type || 'poi',
    lon: initial?.lon ?? '', lat: initial?.lat ?? '',
  })
  const [found, setFound] = useState(null)
  const [msg, setMsg] = useState('')
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value })

  const search = async () => {
    const q = d.name.trim() || d.query.trim()
    if (!q) { setMsg("Saisissez d'abord le nom du lieu."); return }
    setMsg('Recherche…'); setFound(null)
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=fr&format=json`)
      const j = await r.json()
      setFound(j.results || []); setMsg(j.results?.length ? 'Choisissez le bon résultat :' : 'Aucun résultat. Essayez un autre nom ou saisissez les coordonnées.')
    } catch { setMsg('Recherche impossible sans réseau.') }
  }
  const save = () => {
    if (!d.name.trim()) { setMsg('Le nom est obligatoire.'); return }
    const id = initial?.id || newId('c-')
    const payload = { name: d.name.trim(), query: d.query.trim(), description: d.description.trim(), tip: d.tip.trim(), minutes: Number(d.minutes) || 0, kids: Number(d.kids) || 0 }
    if (!isBase) Object.assign(payload, { type: d.type, label: 'r' })
    if (!isBase) {
      const lon = d.lon === '' ? undefined : Number(String(d.lon).replace(',', '.')), lat = d.lat === '' ? undefined : Number(String(d.lat).replace(',', '.'))
      if ((lon !== undefined && !Number.isFinite(lon)) || (lat !== undefined && !Number.isFinite(lat))) { setMsg('Coordonnées invalides.'); return }
      if (lon !== undefined) payload.lon = lon
      if (lat !== undefined) payload.lat = lat
    }
    if (JSON.stringify(payload).length > MAX_JSON) { setMsg('Textes trop longs.'); return }
    setItem(`place:${id}`, payload)
    onSave(id)
  }
  return (
    <div className="card sec edit">
      <h3>{initial?.id ? 'Modifier le lieu' : 'Nouveau lieu'}</h3>
      <Field id="pl-n" label="Nom"><input className="in" id="pl-n" value={d.name} onChange={set('name')} /></Field>
      <Field id="pl-q" label="Adresse ou recherche pour Waze"><input className="in" id="pl-q" value={d.query} placeholder="Ancienne Olympie, Grèce" onChange={set('query')} /></Field>
      <Field id="pl-d" label="Description"><textarea id="pl-d" value={d.description} onChange={set('description')} /></Field>
      <Field id="pl-t" label="Conseil (facultatif)"><input className="in" id="pl-t" value={d.tip} onChange={set('tip')} /></Field>
      <div className="form2">
        <Field id="pl-m" label="Durée de visite (min)"><input className="in" id="pl-m" inputMode="numeric" value={d.minutes} onChange={set('minutes')} /></Field>
        <Field id="pl-k" label="Intérêt enfants (0 à 5)"><select className="in" id="pl-k" value={d.kids} onChange={set('kids')}>{[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
      </div>
      {!isBase && (
        <>
          <Field id="pl-y" label="Type"><select className="in" id="pl-y" value={d.type} onChange={set('type')}><option value="poi">Site à visiter</option><option value="base">Lieu de nuit</option></select></Field>
          <p className="note">Position sur la carte : {hasCoords({ lon: Number(d.lon), lat: Number(d.lat) }) && d.lon !== '' ? `${Number(d.lat).toFixed(4)}, ${Number(d.lon).toFixed(4)}` : 'non renseignée (le lieu ne sera pas sur la carte)'}</p>
          <button className="btn" type="button" onClick={search}>Chercher la position</button>
          {msg && <p className="note" role="status">{msg}</p>}
          {found && found.map((r) => (
            <button key={r.id} type="button" className="rowbtn" onClick={() => { setD({ ...d, lat: r.latitude, lon: r.longitude }); setFound(null); setMsg('Position enregistrée.') }}>
              <b>{r.name}</b><span>{[r.admin2, r.admin1, r.country].filter(Boolean).join(', ')} · {r.latitude.toFixed(3)}, {r.longitude.toFixed(3)}</span>
            </button>
          ))}
          <div className="form2">
            <Field id="pl-la" label="Latitude"><input className="in" id="pl-la" inputMode="decimal" value={d.lat} onChange={set('lat')} /></Field>
            <Field id="pl-lo" label="Longitude"><input className="in" id="pl-lo" inputMode="decimal" value={d.lon} onChange={set('lon')} /></Field>
          </div>
        </>
      )}
      {isBase && msg && <p className="note" role="alert">{msg}</p>}
      <div className="btns">
        <button className="btn pri" type="button" onClick={save}>Enregistrer le lieu</button>
        <button className="btn" type="button" onClick={onCancel}>Annuler</button>
      </div>
    </div>
  )
}

function DayEditor({ id, onClose }) {
  const cur = days.find((d) => d.id === id)
  const [d, setD] = useState(() => cur
    ? { title: cur.title, subtitle: cur.subtitle, night: cur.night, km: cur.km, drive: cur.drive, short: cur.short, steps: cur.steps.map((s) => ({ ...s })) }
    : { title: '', subtitle: '', night: '', km: '', drive: '', short: '', steps: [{ time: '', title: '', text: '', place: null }] })
  const [placeEd, setPlaceEd] = useState(null) // { step }
  const [msg, setMsg] = useState('')
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value })
  const setStep = (i, k, v) => setD({ ...d, steps: d.steps.map((s, j) => (j === i ? { ...s, [k]: v } : s)) })
  const move = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= d.steps.length) return
    const steps = [...d.steps];[steps[i], steps[j]] = [steps[j], steps[i]]
    setD({ ...d, steps })
  }
  const baseNames = [...new Set([...basesOf().map((b) => b.name), ...Object.values(places).filter((p) => p.type === 'base').map((p) => p.name.replace(/\s*\(.*\)$/, ''))])]

  const save = () => {
    if (!d.title.trim()) { setMsg('Donnez un titre au jour.'); return }
    const payload = {
      title: d.title.trim(), subtitle: d.subtitle.trim(), night: d.night.trim(), short: (d.short || d.title).trim().slice(0, 24),
      km: d.km === '' ? '' : Number(String(d.km).replace(',', '.')), drive: d.drive.trim(),
      steps: d.steps.filter((s) => s.title.trim() || s.text.trim()).map((s) => ({ time: s.time.trim(), title: s.title.trim(), text: s.text.trim(), place: s.place || null })),
    }
    if (payload.km !== '' && !Number.isFinite(payload.km)) { setMsg('Kilométrage invalide.'); return }
    if (JSON.stringify(payload).length > MAX_JSON) { setMsg('Ce jour est trop long pour être synchronisé : raccourcissez les textes ou retirez des étapes.'); return }
    const newDayId = cur ? id : newId('j-')
    setItem(`day:${newDayId}`, payload)
    if (!cur) setItem('plan:order', [...orderNow(), newDayId])
    onClose()
  }

  if (placeEd) {
    return <PlaceEditor onCancel={() => setPlaceEd(null)} onSave={(pid) => { setStep(placeEd.step, 'place', pid); setPlaceEd(null) }} />
  }
  const placeList = Object.values(places).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  return (
    <div className="card sec edit">
      <h3>{cur ? `Modifier ${cur.tab}` : 'Nouveau jour'}</h3>
      <Field id="dy-t" label="Titre"><input className="in" id="dy-t" value={d.title} placeholder="D'Athènes à Olympie" onChange={set('title')} /></Field>
      <Field id="dy-s" label="Sous-titre"><input className="in" id="dy-s" value={d.subtitle} onChange={set('subtitle')} /></Field>
      <Field id="dy-n" label="Nuit à (ville)"><input className="in" id="dy-n" list="dy-bases" value={d.night} placeholder="Nauplie" onChange={set('night')} /></Field>
      <datalist id="dy-bases">{baseNames.map((n) => <option key={n} value={n} />)}</datalist>
      <div className="form2">
        <Field id="dy-k" label="Distance (km)"><input className="in" id="dy-k" inputMode="decimal" value={d.km} placeholder="auto" onChange={set('km')} /></Field>
        <Field id="dy-d" label="Durée de route"><input className="in" id="dy-d" value={d.drive} placeholder="2 h 45 (auto)" onChange={set('drive')} /></Field>
      </div>
      <p className="note">Distance et durée laissées vides : estimation à vol d'oiseau entre les lieux de la carte, à corriger si besoin.</p>
      <h3>Étapes</h3>
      {d.steps.map((s, i) => (
        <div className="stepedit" key={i}>
          <div className="form2">
            <Field id={`st-h${i}`} label="Heure"><input className="in" id={`st-h${i}`} value={s.time} placeholder="9 h 30" onChange={(e) => setStep(i, 'time', e.target.value)} /></Field>
            <Field id={`st-p${i}`} label="Lieu">
              <select className="in" id={`st-p${i}`} value={s.place || ''} onChange={(e) => (e.target.value === '__new' ? setPlaceEd({ step: i }) : setStep(i, 'place', e.target.value || null))}>
                <option value="">Aucun lieu</option>
                {placeList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                <option value="__new">+ Nouveau lieu…</option>
              </select>
            </Field>
          </div>
          <Field id={`st-t${i}`} label="Titre"><input className="in" id={`st-t${i}`} value={s.title} onChange={(e) => setStep(i, 'title', e.target.value)} /></Field>
          <Field id={`st-x${i}`} label="Texte"><textarea id={`st-x${i}`} value={s.text} onChange={(e) => setStep(i, 'text', e.target.value)} /></Field>
          <div className="btns">
            <button type="button" className="btn sm" aria-label="Monter l'étape" onClick={() => move(i, -1)}>↑</button>
            <button type="button" className="btn sm" aria-label="Descendre l'étape" onClick={() => move(i, 1)}>↓</button>
            <button type="button" className="btn sm" onClick={() => setD({ ...d, steps: d.steps.filter((_, j) => j !== i) })}>Retirer</button>
          </div>
        </div>
      ))}
      <button className="btn" type="button" onClick={() => setD({ ...d, steps: [...d.steps, { time: '', title: '', text: '', place: null }] })}>Ajouter une étape</button>
      {msg && <p className="note" role="alert">{msg}</p>}
      <div className="btns">
        <button className="btn pri" type="button" onClick={save}>Enregistrer le jour</button>
        <button className="btn" type="button" onClick={onClose}>Annuler</button>
      </div>
      <p className="note">Les coches et notes des étapes sont rattachées à leur position : après avoir réordonné ou retiré des étapes d'un jour déjà commencé, vérifiez-les.</p>
    </div>
  )
}

export default function PlanEditor() {
  useStore()
  const [mode, setMode] = useState(null) // { kind: 'day', id } | { kind: 'places' } | { kind: 'place', id }
  const close = () => setMode(null)

  if (mode?.kind === 'day') return <DayEditor id={mode.id} onClose={close} />
  if (mode?.kind === 'place') {
    const p = places[mode.id]
    return <PlaceEditor initial={p ? { ...p, base: !!p.id && !p.id.startsWith('c-') } : null} onCancel={() => setMode({ kind: 'places' })} onSave={() => setMode({ kind: 'places' })} />
  }
  if (mode?.kind === 'places') {
    const list = Object.values(places).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    return (
      <div className="card sec">
        <h3>Lieux</h3>
        <p className="note">Modifiez la description d'un lieu ou ajoutez-en un nouveau pour l'utiliser dans vos étapes.</p>
        <button className="btn pri" type="button" onClick={() => setMode({ kind: 'place', id: null })}>Ajouter un lieu</button>
        {list.map((p) => (
          <div className="exprow" key={p.id}>
            <button type="button" className="rowbtn" onClick={() => setMode({ kind: 'place', id: p.id })}><b>{p.name}</b><span>{p.id.startsWith('c-') ? 'ajouté' : 'd\'origine'}{hasCoords(p) ? '' : ' · sans position'}</span></button>
            {p.id.startsWith('c-') && <button type="button" className="btn sm" onClick={() => { if (window.confirm(`Supprimer « ${p.name} » ?`)) setItem(`place:${p.id}`, { del: true }) }}>Supprimer</button>}
          </div>
        ))}
        <button className="btn" type="button" onClick={close}>Retour</button>
      </div>
    )
  }

  const reorder = (i, dir) => {
    const o = orderNow(), j = i + dir
    if (j < 0 || j >= o.length) return
    ;[o[i], o[j]] = [o[j], o[i]]
    setItem('plan:order', o)
  }
  const remove = (d) => {
    if (!window.confirm(`Retirer ${d.tab} (${d.title}) du voyage ?`)) return
    setItem('plan:order', orderNow().filter((x) => x !== d.id))
    if (!baseDayById(d.id)) setItem(`day:${d.id}`, { del: true })
  }
  const resetAll = () => {
    if (!window.confirm("Rétablir l'itinéraire d'origine ? Vos jours et lieux modifiés ou ajoutés seront supprimés.")) return
    days.forEach((d) => setItem(`day:${d.id}`, { del: true }))
    baseDayIds.forEach((id) => setItem(`day:${id}`, { del: true }))
    Object.values(places).forEach((p) => setItem(`place:${p.id}`, { del: true }))
    setItem('plan:order', baseDayIds)
  }
  return (
    <div className="card sec">
      <h3>Itinéraire du voyage</h3>
      <p className="note">Modifiez les jours, leurs étapes et leurs descriptions, ajoutez des jours ou changez leur ordre. Les changements sont synchronisés entre téléphones.</p>
      {days.map((d, i) => (
        <div className="dayrow" key={d.id}>
          <div><b>{d.tab} · {d.title || 'Sans titre'}</b><span className="note"> {d.steps.length} étape{d.steps.length > 1 ? 's' : ''}{d.night ? ' · nuit : ' + d.night : ''}{d.edited ? ' · modifié' : ''}</span></div>
          <div className="btns">
            <button type="button" className="btn sm" aria-label={`Monter ${d.tab}`} onClick={() => reorder(i, -1)}>↑</button>
            <button type="button" className="btn sm" aria-label={`Descendre ${d.tab}`} onClick={() => reorder(i, 1)}>↓</button>
            <button type="button" className="btn sm" onClick={() => setMode({ kind: 'day', id: d.id })}>Modifier</button>
            <button type="button" className="btn sm" onClick={() => remove(d)}>Retirer</button>
          </div>
        </div>
      ))}
      <div className="btns">
        <button className="btn pri" type="button" onClick={() => setMode({ kind: 'day', id: null })}>Ajouter un jour</button>
        <button className="btn" type="button" onClick={() => setMode({ kind: 'places' })}>Gérer les lieux</button>
      </div>
      <button className="btn sm" type="button" onClick={resetAll}>Rétablir l'itinéraire d'origine</button>
      <p className="note">Les fiches pratiques et quiz fournis restent liés aux lieux d'origine.</p>
    </div>
  )
}
