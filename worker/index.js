// Worker Cloudflare : stocke des lignes déjà chiffrées par les téléphones (aucun contenu lisible).
const MAX_ROWS = 200;
const MAX_BLOB = 12000;

export default {
  async fetch(req, env) {
    const origin = env.ALLOWED_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const m = new URL(req.url).pathname.match(/^\/sync\/([a-f0-9]{64})$/);
    if (!m) return json({ error: 'not_found' }, 404);
    const space = m[1];

    if (req.method === 'GET') {
      const since = Number(new URL(req.url).searchParams.get('since') || 0) || 0;
      const { results } = await env.DB.prepare(
        'SELECT id, t, srv, blob FROM items WHERE space = ? AND srv > ? ORDER BY srv LIMIT 1000'
      ).bind(space, since).all();
      return json({ rows: results, now: Date.now() });
    }

    if (req.method === 'PUT') {
      let body;
      try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
      const rows = Array.isArray(body.rows) ? body.rows : [];
      if (rows.length > MAX_ROWS) return json({ error: 'too_many_rows' }, 413);
      const srv = Date.now();
      const stmts = [];
      for (const r of rows) {
        if (typeof r.id !== 'string' || !/^[a-f0-9]{16,64}$/.test(r.id)) continue;
        if (typeof r.blob !== 'string' || r.blob.length > MAX_BLOB) continue;
        const t = Number(r.t);
        if (!Number.isFinite(t)) continue;
        stmts.push(
          env.DB.prepare(
            `INSERT INTO items (space, id, t, srv, blob) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(space, id) DO UPDATE SET t = excluded.t, srv = excluded.srv, blob = excluded.blob
             WHERE excluded.t > items.t`
          ).bind(space, r.id, t, srv, r.blob)
        );
      }
      if (stmts.length) await env.DB.batch(stmts);
      return json({ ok: true, now: srv });
    }

    return json({ error: 'method_not_allowed' }, 405);
  },
};
