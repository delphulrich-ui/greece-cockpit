import { useSyncExternalStore } from 'react'

// Chaque donnée est { v: valeur, t: date de modification }. Deux téléphones fusionnent par donnée :
// la modification la plus récente gagne, personne n'écrase le travail de l'autre.
// Noms : "start", "done:<jour>:<étape>", "note:<jour>:<étape>", "note:<jour>", "note:libre", "lodging:<base>".
const KEY = 'greece-cockpit-v3'

function load() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (r && typeof r.items === 'object') return { items: r.items, pending: r.pending || {} }
  } catch { /* données illisibles : on repart de zéro */ }
  return { items: {}, pending: {} }
}

let state = load()
const onLocalChange = new Set()
export const watchLocalChanges = (f) => { onLocalChange.add(f); return () => onLocalChange.delete(f) }
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())
const persist = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* stockage plein ou bloqué */ }
}

export const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const getState = () => state
export const useStore = () => useSyncExternalStore(subscribe, getState)

export function setItem(name, v) {
  const t = Date.now()
  state = { items: { ...state.items, [name]: { v, t } }, pending: { ...state.pending, [name]: t } }
  persist(); emit()
  onLocalChange.forEach((f) => f())
}


// Fusion de données reçues d'un autre téléphone. Renvoie true si quelque chose a changé.
export function mergeMany(list) {
  let items = state.items, changed = false
  for (const { n, v, t } of list) {
    if (typeof n !== 'string' || typeof t !== 'number') continue
    if (!items[n] || t > items[n].t) {
      if (!changed) items = { ...items }
      items[n] = { v, t }; changed = true
    }
  }
  if (changed) { state = { ...state, items }; persist(); emit() }
  return changed
}

export function clearPending(sent) {
  const pending = { ...state.pending }
  for (const [n, t] of Object.entries(sent)) if (pending[n] === t) delete pending[n]
  state = { ...state, pending }; persist()
}

export const val = (s, name, d) => (s.items[name] ? s.items[name].v : d)
export const pendingCount = (s) => Object.keys(s.pending).length
