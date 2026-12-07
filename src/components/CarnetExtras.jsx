import { useEffect, useState } from 'react'
import { days } from '../lib/plan'
import { setItem } from '../lib/store'
import { CATS, newId, listExpenses, listDocs, eur, putFile, getFile, delFile } from '../lib/finance'
import { todayIndex } from '../lib/util'
import { val } from '../lib/store'

export function Depenses({ state }) {
  const list = listExpenses(state)
  const t = todayIndex(val(state, 'start', ''))
  const [amount, setAmount] = useState('')
  const [cat, setCat] = useState(CATS[0])
  const [label, setLabel] = useState('')
  const [day, setDay] = useState(t >= 0 && t < days.length ? t : 0)
  const [err, setErr] = useState('')
  const total = list.reduce((a, e) => a + e.amount, 0)
  const byCat = CATS.map((c) => [c, list.filter((e) => e.cat === c).reduce((a, e) => a + e.amount, 0)]).filter(([, v]) => v > 0)
  const byDay = days.map((d, i) => [d.tab, list.filter((e) => e.day === i).reduce((a, e) => a + e.amount, 0)]).filter(([, v]) => v > 0)

  const add = () => {
    const n = Number(String(amount).replace(',', '.'))
    if (!(n > 0) || !isFinite(n)) { setErr('Montant invalide.'); return }
    setErr('')
    setItem(`exp:${newId()}`, { amount: Math.round(n * 100) / 100, cat, label: label.trim(), day, at: Date.now() })
    setAmount(''); setLabel('')
  }
  return (
    <div className="card sec">
      <h3>Dépenses</h3>
      <div className="kpis k3">
        <div className="kpi"><b>{eur(total)}</b><span>total</span></div>
        <div className="kpi"><b>{list.length}</b><span>dépense{list.length > 1 ? 's' : ''}</span></div>
        <div className="kpi"><b>{byDay.length ? eur(total / byDay.length) : '—'}</b><span>par jour dépensé</span></div>
      </div>
      <div className="form2">
        <div><label className="lab" htmlFor="ex-a">Montant (€)</label>
          <input className="in" id="ex-a" inputMode="decimal" value={amount} placeholder="12,50" onChange={(e) => setAmount(e.target.value)} /></div>
        <div><label className="lab" htmlFor="ex-c">Catégorie</label>
          <select className="in" id="ex-c" value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label className="lab" htmlFor="ex-d">Jour</label>
          <select className="in" id="ex-d" value={day} onChange={(e) => setDay(Number(e.target.value))}>{days.map((d, i) => <option key={d.id} value={i}>{d.tab}</option>)}</select></div>
        <div><label className="lab" htmlFor="ex-l">Libellé</label>
          <input className="in" id="ex-l" value={label} placeholder="Taverne, péage…" onChange={(e) => setLabel(e.target.value)} /></div>
      </div>
      {err && <p className="note" role="alert">{err}</p>}
      <button className="btn pri" type="button" onClick={add}>Ajouter la dépense</button>
      {byCat.length > 0 && <table className="tbl"><thead><tr><th>Catégorie</th><th>Total</th></tr></thead><tbody>{byCat.map(([c, v]) => <tr key={c}><td>{c}</td><td>{eur(v)}</td></tr>)}</tbody></table>}
      {byDay.length > 0 && <table className="tbl"><thead><tr><th>Jour</th><th>Total</th></tr></thead><tbody>{byDay.map(([c, v]) => <tr key={c}><td>{c}</td><td>{eur(v)}</td></tr>)}</tbody></table>}
      {list.map((e) => (
        <div className="exprow" key={e.id}>
          <div><b>{eur(e.amount)}</b> · {e.cat}<span className="note"> · {days[e.day]?.tab}{e.label ? ' · ' + e.label : ''}</span></div>
          <button type="button" className="btn sm" aria-label={`Supprimer la dépense de ${eur(e.amount)}`} onClick={() => { if (window.confirm('Supprimer cette dépense ?')) setItem(`exp:${e.id}`, { del: true, at: Date.now() }) }}>Supprimer</button>
        </div>
      ))}
      {list.length === 0 && <p className="note">Aucune dépense saisie. Elles sont synchronisées entre les deux téléphones.</p>}
    </div>
  )
}

const MAX_FILE = 15 * 1024 * 1024

export function Documents({ state }) {
  const list = listDocs(state)
  const [title, setTitle] = useState('')
  const [ref, setRef] = useState('')
  const [note, setNote] = useState('')
  const [file, setFile] = useState(null)
  const [err, setErr] = useState('')
  const [local, setLocal] = useState({})

  useEffect(() => {
    let live = true
    Promise.all(list.map(async (d) => [d.id, d.file ? !!(await getFile(d.id).catch(() => null)) : false])).then((r) => { if (live) setLocal(Object.fromEntries(r)) })
    return () => { live = false }
  }, [list.map((d) => d.id).join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  const add = async () => {
    if (!title.trim()) { setErr('Donnez un titre au document.'); return }
    if (file && file.size > MAX_FILE) { setErr('Fichier trop lourd (15 Mo maximum).'); return }
    setErr('')
    const id = newId()
    try { if (file) await putFile(id, file) } catch { setErr("Impossible d'enregistrer le fichier sur ce téléphone."); return }
    setItem(`doc:${id}`, { title: title.trim(), ref: ref.trim(), note: note.trim(), file: file ? file.name : '', at: Date.now() })
    setTitle(''); setRef(''); setNote(''); setFile(null)
    const inp = document.getElementById('dc-f'); if (inp) inp.value = ''
  }
  const openFile = async (id) => {
    const b = await getFile(id).catch(() => null)
    if (!b) return
    const u = URL.createObjectURL(b)
    window.open(u, '_blank')
    setTimeout(() => URL.revokeObjectURL(u), 60000)
  }
  return (
    <div className="card sec">
      <h3>Documents importants</h3>
      <p className="note">Billets, réservations, assurance, location de voiture. Le titre, la référence et la note se synchronisent entre téléphones. Le fichier joint reste uniquement sur le téléphone où vous l'ajoutez. N'y mettez pas de pièce d'identité ni de données bancaires.</p>
      <div><label className="lab" htmlFor="dc-t">Titre</label><input className="in" id="dc-t" value={title} placeholder="Location de voiture" onChange={(e) => setTitle(e.target.value)} /></div>
      <div><label className="lab" htmlFor="dc-r">Référence ou numéro de réservation</label><input className="in" id="dc-r" value={ref} autoCapitalize="characters" onChange={(e) => setRef(e.target.value)} /></div>
      <div><label className="lab" htmlFor="dc-n">Note</label><textarea id="dc-n" value={note} placeholder="Adresse de retrait, horaires, téléphone…" onChange={(e) => setNote(e.target.value)} /></div>
      <div><label className="lab" htmlFor="dc-f">Fichier (photo ou PDF, ce téléphone seulement)</label><input className="in" id="dc-f" type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files[0] || null)} /></div>
      {err && <p className="note" role="alert">{err}</p>}
      <button className="btn pri" type="button" onClick={add}>Ajouter le document</button>
      {list.map((d) => (
        <div className="doc" key={d.id}>
          <b>{d.title}</b>
          {d.ref && <div className="pre">Réf. {d.ref}</div>}
          {d.note && <div className="pre">{d.note}</div>}
          <div className="btns">
            {d.file && (local[d.id]
              ? <button type="button" className="btn" onClick={() => openFile(d.id)}>Ouvrir {d.file}</button>
              : <span className="note">Fichier « {d.file} » ajouté sur l'autre téléphone.</span>)}
            <button type="button" className="btn sm" onClick={async () => { if (window.confirm('Supprimer ce document ?')) { await delFile(d.id).catch(() => {}); setItem(`doc:${d.id}`, { del: true, at: Date.now() }) } }}>Supprimer</button>
          </div>
        </div>
      ))}
      {list.length === 0 && <p className="note">Aucun document pour le moment.</p>}
    </div>
  )
}
