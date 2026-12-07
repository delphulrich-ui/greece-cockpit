import { useEffect, useState } from 'react'
import { days, basesOf } from '../lib/plan'
import PlanEditor from './PlanEditor'
import { setItem, val, pendingCount } from '../lib/store'
import { getConfig, saveConfig } from '../lib/sync'
import { LodgingField, NoteField } from './Steps'
import { Depenses, Documents } from './CarnetExtras'


export function Carnet({ state }) {
  const items = []
  days.forEach((d) => {
    const dn = val(state, `note:${d.id}`, '')
    if (dn) items.push([`${d.tab} · note du jour`, dn])
    d.steps.forEach((s, i) => {
      const t = val(state, `note:${d.id}:${i}`, '')
      if (t) items.push([`${d.tab} · ${s.title}`, t])
    })
  })
  return (
    <>
      <Depenses state={state} />
      <Documents state={state} />
      <div className="card sec">
        <h3>Carnet libre</h3>
        <NoteField id="free" name="note:libre" label="Notes" placeholder="Adresses, réservations, idées…" value={val(state, 'note:libre', '')} />
      </div>
      <div className="card sec">
        <h3>Notes par jour et par étape</h3>
        {items.length === 0 && <p className="note">Aucune note pour le moment. Elles apparaîtront ici, jour par jour.</p>}
        {items.map(([title, text], i) => (
          <div key={i}><span className="lab">{title}</span><div className="pre">{text}</div></div>
        ))}
      </div>
    </>
  )
}

const STATUS = {
  off: 'Synchronisation désactivée : les données restent sur ce téléphone.',
  syncing: 'Synchronisation en cours…',
  ok: 'Synchronisé.',
  error: 'Synchronisation impossible pour le moment. Les modifications sont gardées et seront envoyées plus tard.',
  offline: 'Hors connexion. Les modifications seront envoyées au retour du réseau.',
}

function randomCode() {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789'
  const r = crypto.getRandomValues(new Uint8Array(16))
  return [...r].map((n) => a[n % a.length]).join('').replace(/(.{4})/g, '$1-').slice(0, -1)
}

export function Reglages({ state, syncStatus, onSyncConfig }) {
  const [cfg, setCfg] = useState(getConfig())
  const [saved, setSaved] = useState(false)
  const [installEvt, setInstallEvt] = useState(window.__installPrompt || null)
  useEffect(() => {
    const h = (e) => { e.preventDefault(); window.__installPrompt = e; setInstallEvt(e) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
  const BASES = basesOf().map((b) => ({ ...b, days: b.first === b.last ? `Jour ${b.first + 1}` : `Jours ${b.first + 1} à ${b.last + 1}`, nights: `${b.nights} nuit${b.nights > 1 ? 's' : ''}` }))
  const total = days.reduce((a, d) => a + d.km, 0)
  const pending = pendingCount(state)

  return (
    <>
      <div className="card sec">
        <h3>Dates du voyage</h3>
        <div>
          <label className="lab" htmlFor="start">Premier jour (jour 1)</label>
          <input className="in" type="date" id="start" value={val(state, 'start', '')} onChange={(e) => setItem('start', e.target.value)} />
        </div>
        <p className="note">Avec la date, l'application ouvre automatiquement la bonne journée pendant le voyage. La Pâque orthodoxe tombe en 2027 le 2 mai : vérifiez les fermetures de sites en Semaine sainte.</p>
      </div>

      <PlanEditor />

      <div className="card sec">
        <h3>Hébergements</h3>
        {BASES.map((b) => (
          <LodgingField key={b.id} baseId={b.id} value={val(state, `lodging:${b.id}`, '')} label={`${b.name} · ${b.nights}`} />
        ))}
        <p className="note">Ces adresses sont utilisées par le bouton Waze des lieux de nuit.</p>
      </div>

      <div className="card sec">
        <h3>Synchronisation entre téléphones</h3>
        <p className="note">{STATUS[syncStatus]}{pending > 0 && syncStatus !== 'off' ? ` ${pending} modification(s) en attente.` : ''}</p>
        <div>
          <label className="lab" htmlFor="sync-url">Adresse du service</label>
          <input className="in" id="sync-url" inputMode="url" autoCapitalize="none" value={cfg.url || ''} placeholder="https://greece-cockpit-sync.xxx.workers.dev" onChange={(e) => { setCfg({ ...cfg, url: e.target.value.trim() }); setSaved(false) }} />
        </div>
        <div>
          <label className="lab" htmlFor="sync-code">Code voyage (identique sur les deux téléphones)</label>
          <input className="in" id="sync-code" autoCapitalize="none" autoCorrect="off" value={cfg.code || ''} placeholder="xxxx-xxxx-xxxx-xxxx" onChange={(e) => { setCfg({ ...cfg, code: e.target.value.trim() }); setSaved(false) }} />
        </div>
        <div className="btns">
          <button className="btn" type="button" onClick={() => { setCfg({ ...cfg, code: randomCode() }); setSaved(false) }}>Générer un code</button>
          <button className="btn pri" type="button" onClick={() => { saveConfig(cfg); setSaved(true); onSyncConfig() }}>Enregistrer</button>
        </div>
        {saved && <p className="note">Enregistré. Saisissez le même code et la même adresse sur l'autre téléphone.</p>}
        <p className="note">Les données sont chiffrées sur le téléphone avec ce code avant l'envoi : le service ne peut pas les lire. Gardez le code à part, il ne peut pas être récupéré.</p>
      </div>

      <div className="card sec">
        <h3>Installation</h3>
        {standalone
          ? <p className="note">L'application est installée sur cet appareil.</p>
          : installEvt
            ? <button className="btn pri" type="button" onClick={async () => { installEvt.prompt(); await installEvt.userChoice; window.__installPrompt = null; setInstallEvt(null) }}>Installer l'application</button>
            : <p className="note">Sur iPhone : bouton Partager puis « Sur l'écran d'accueil ». Sur Android : menu du navigateur puis « Installer l'application ».</p>}
        <p className="note">Une fois installée et ouverte une première fois avec du réseau, l'application fonctionne sans connexion : étapes, carte, notes et cases cochées. Waze et la synchronisation demandent du réseau.</p>
      </div>

      <div className="card sec">
        <h3>Vue d'ensemble</h3>
        <table className="tbl">
          <thead><tr><th>Base</th><th>Jours</th><th>Nuits</th></tr></thead>
          <tbody>{BASES.map((b) => <tr key={b.id}><td>{b.name}</td><td>{b.days}</td><td>{b.nights}</td></tr>)}</tbody>
        </table>
        <p className="note">{total} km au total, voiture de location à partir du jour 3. Version bêta {__APP_VERSION__}.</p>
      </div>
    </>
  )
}
