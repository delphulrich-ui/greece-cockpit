import { getState, mergeMany, clearPending } from './store'

// Synchronisation chiffrée de bout en bout via un Worker Cloudflare (D1).
// Le « code voyage » partagé entre les deux téléphones sert à la fois d'identifiant opaque
// (SHA-256) et de clé de chiffrement (PBKDF2 puis AES-GCM). Le serveur ne stocke que du texte chiffré.
const CFG = 'greece-cockpit-sync'
const enc = new TextEncoder()
const dec = new TextDecoder()

export const getConfig = () => {
  try { return JSON.parse(localStorage.getItem(CFG) || '{}') } catch { return {} }
}
export const saveConfig = (c) => localStorage.setItem(CFG, JSON.stringify(c))

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
const b64 = (u8) => btoa(String.fromCharCode(...u8))
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function deriveKey(code) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: enc.encode('greece-cockpit-v1'), iterations: 200000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  )
}
async function encrypt(key, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text)))
  const out = new Uint8Array(iv.length + ct.length); out.set(iv); out.set(ct, iv.length)
  return b64(out)
}
async function decrypt(key, blob) {
  const u8 = unb64(blob)
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(0, 12) }, key, u8.slice(12))
  return dec.decode(pt)
}

export function createSync(onStatus) {
  let ctx = null, timer = 0, interval = 0, running = false, again = false

  async function setup() {
    const { url, code } = getConfig()
    if (!url || !code) return null
    return { url: url.replace(/\/$/, ''), code, space: await sha('space:' + code), key: await deriveKey(code) }
  }
  const lastKey = () => 'greece-cockpit-srv:' + ctx.space

  async function once() {
    if (!ctx) return
    if (running) { again = true; return }
    running = true; onStatus('syncing')
    try {
      // 1. Réception
      let since = Number(localStorage.getItem(lastKey()) || 0)
      const res = await fetch(`${ctx.url}/sync/${ctx.space}?since=${since}`)
      if (!res.ok) throw new Error('pull ' + res.status)
      const { rows } = await res.json()
      const list = []
      for (const r of rows) {
        try { const o = JSON.parse(await decrypt(ctx.key, r.blob)); list.push(o); since = Math.max(since, r.srv) }
        catch { /* ligne d'un autre code : ignorée */ }
      }
      mergeMany(list)
      localStorage.setItem(lastKey(), String(since))
      // 2. Envoi
      const pending = { ...getState().pending }
      const names = Object.keys(pending)
      for (let i = 0; i < names.length; i += 100) {
        const chunk = names.slice(i, i + 100), sent = {}, out = []
        for (const n of chunk) {
          const it = getState().items[n]; if (!it) continue
          const payload = JSON.stringify({ n, v: it.v, t: it.t })
          out.push({ id: (await sha(ctx.code + '|' + n)).slice(0, 32), t: it.t, blob: await encrypt(ctx.key, payload) })
          sent[n] = pending[n]
        }
        const put = await fetch(`${ctx.url}/sync/${ctx.space}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rows: out }),
        })
        if (!put.ok) throw new Error('push ' + put.status)
        clearPending(sent)
      }
      onStatus('ok')
    } catch {
      onStatus(navigator.onLine ? 'error' : 'offline')
    }
    running = false
    if (again) { again = false; kick() }
  }

  function kick() { clearTimeout(timer); timer = setTimeout(once, 1200) }
  const onVisible = () => { if (document.visibilityState === 'visible') kick() }

  async function start() {
    stop()
    ctx = await setup()
    if (!ctx) { onStatus('off'); return }
    window.addEventListener('online', kick)
    document.addEventListener('visibilitychange', onVisible)
    interval = setInterval(() => { if (document.visibilityState === 'visible') once() }, 30000)
    once()
  }
  function stop() {
    clearTimeout(timer); clearInterval(interval)
    window.removeEventListener('online', kick)
    document.removeEventListener('visibilitychange', onVisible)
    ctx = null
  }
  return { start, stop, kick }
}
