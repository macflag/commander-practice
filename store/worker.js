// A small Cloudflare Worker that keeps practice results. It can only add. There is no way to read results through it:
// the owner reads them with Cloudflare's own tool. Its address is not in the app; it is typed in once on each device.
const FROM = 'https://macflag.github.io', MOST = { items: 40, item: 9000, body: 200000, day: 3000 };
const KINDS = ['turn', 'hand', 'quick', 'end'];
const headers = o => ({ 'Access-Control-Allow-Origin': o, 'Vary': 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' });
const say = (o, code, x) => new Response(JSON.stringify(x), { status: code, headers: headers(o) });
export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '', path = new URL(req.url).pathname; if (path !== '/add') return new Response('Not found', { status: 404 });
    if (o !== FROM && o !== env.ALSO) return new Response('Not allowed', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers(o), 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
    if (req.method !== 'POST') return say(o, 405, { error: 'add only' });
    if (+(req.headers.get('Content-Length') || 0) > MOST.body) return say(o, 413, { error: 'too much at once' });
    let m; try { const t = await req.text(); if (t.length > MOST.body) return say(o, 413, { error: 'too much at once' }); m = JSON.parse(t); } catch { return say(o, 400, { error: 'not readable' }); }
    if (!m || typeof m.dev !== 'string' || !/^[a-z0-9]{12,40}$/.test(m.dev) || !Array.isArray(m.items) || !m.items.length || m.items.length > MOST.items) return say(o, 400, { error: 'not in the right shape' });
    const rows = []; for (const x of m.items) { const s = JSON.stringify(x); if (!x || !Number.isInteger(x.n) || x.n < 1 || !KINDS.includes(x.kind) || !Number.isFinite(x.at) || s.length > MOST.item) return say(o, 400, { error: 'not in the right shape' }); rows.push([m.dev, x.n, x.kind, Math.round(x.at), s]); }
    const now = Date.now(), c = await env.DB.prepare('SELECT COUNT(*) AS n FROM results WHERE got > ?').bind(now - 864e5).first(); if (c.n + rows.length > MOST.day) return say(o, 429, { error: 'enough for today' });
    await env.DB.batch(rows.map(r => env.DB.prepare('INSERT INTO results (dev, n, kind, at, body, got) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (dev, n) DO NOTHING').bind(...r, now)));
    return say(o, 200, { ok: rows.map(r => r[1]) });
  }
};
