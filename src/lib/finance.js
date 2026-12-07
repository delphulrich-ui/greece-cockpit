// Dépenses : une donnée par dépense ("exp:<id>"), supprimée par { del: true } pour que la suppression se synchronise.
export const CATS = ['Repas', 'Transport', 'Hébergement', 'Visites', 'Autre']
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5)

export function listExpenses(state) {
  return Object.entries(state.items)
    .filter(([n, it]) => n.startsWith('exp:') && it.v && !it.v.del)
    .map(([n, it]) => ({ id: n.slice(4), ...it.v }))
    .sort((a, b) => b.at - a.at)
}
export function listDocs(state) {
  return Object.entries(state.items)
    .filter(([n, it]) => n.startsWith('doc:') && it.v && !it.v.del)
    .map(([n, it]) => ({ id: n.slice(4), ...it.v }))
    .sort((a, b) => b.at - a.at)
}
export const eur = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'

// Pièces jointes des documents : stockées sur ce téléphone seulement (IndexedDB), trop lourdes pour la synchro.
const DB = 'greece-files'
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore('f')
  r.onsuccess = () => res(r.result)
  r.onerror = () => rej(r.error)
})
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('f', mode); const r = fn(t.objectStore('f')); t.oncomplete = () => res(r.result); t.onerror = () => rej(t.error) }) }
export const putFile = (id, blob) => tx('readwrite', (s) => s.put(blob, id))
export const getFile = (id) => tx('readonly', (s) => s.get(id))
export const delFile = (id) => tx('readwrite', (s) => s.delete(id))
