// GMC Sports Meet — Cloudflare Worker. Paste into the Worker editor.
// Needs: KV binding "KV" | variable LANYARD_ID | secrets ADMIN_TOKEN, LANYARD_KEY (optional secret: DISCORD_WEBHOOK)
// Discord logging happens here on the server. The webhook is never sent to the browser.
const WEBHOOK = 'https://discord.com/api/webhooks/1581320315630518282/HCdHleyA0Yy4XGTJhb-F2QAke5jjDH5HL9zgTrQQ6IOM91Yse2oMoK1LNudi6S2n92t-';
const NAMES = { cricket: 'Cricket', football: 'Football', futsal: 'Futsal', volleyball: 'Volleyball', basketball: 'Basketball', efootball: 'E-Football', tt: 'Table Tennis', badminton: 'Badminton', chess: 'Chess', pubg: 'PUBG', tug: 'Tug of War', sack: 'Sack Race', spoon: 'Spoon Race', '100m': '100m Race' };
const NP = 20700000; // Nepal is UTC+5:45
const fmt = t => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const npDate = () => { const n = new Date(Date.now() + NP); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()); };
const startOf = c => (c && /^\d{4}-\d\d-\d\d$/.test(c.start || '')) ? c.start : '2026-12-20'; // 5 Poush 2083
const dayNo = c => { const [y, m, d] = startOf(c).split('-').map(Number); return Math.floor((npDate() - Date.UTC(y, m - 1, d)) / 864e5) + 1; };
const clean = (v, d = 0) => typeof v === 'string' ? v.slice(0, 80) : typeof v === 'number' ? v : typeof v === 'boolean' ? v : Array.isArray(v) && d < 3 ? v.slice(0, 12).map(x => clean(x, d + 1)) : v && typeof v === 'object' && d < 3 ? Object.fromEntries(Object.entries(v).slice(0, 24).map(([k, x]) => [k.slice(0, 20), clean(x, d + 1)])) : '';
const inScope = (k, m) => !!k && ((k.scopes || []).includes('*') || (k.scopes || []).includes((m.gid || '') + ':' + (m.cat || '')) || (k.ids || []).includes('*') || (k.ids || []).includes(m.id));
const notify = (env, ctx, title, lines) => {
  const url = env.DISCORD_WEBHOOK || WEBHOOK;
  if (!url) return;
  const p = fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ allowed_mentions: { parse: [] }, embeds: [{ title: title.slice(0, 250), description: lines.join('\n').slice(0, 4000), color: 0xc92a33, timestamp: new Date().toISOString() }] }) }).catch(() => {});
  if (ctx && ctx.waitUntil) ctx.waitUntil(p);
};
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS' };
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: H });

export default {
  async fetch(r, env, ctx) {
    if (r.method === 'OPTIONS') return new Response(null, { headers: H });
    if (!env.KV) return J({ error: 'KV binding missing: bind a KV namespace to this Worker with the variable name KV' }, 500);
    const u = new URL(r.url), p = u.pathname, q = u.searchParams, K = env.KV;
    const adm = !!env.ADMIN_TOKEN && r.headers.get('x-admin') === env.ADMIN_TOKEN;
    const body = async () => { try { return await r.json(); } catch { return {}; } };
    const cfgGet = async () => JSON.parse((await K.get('cfg')) || '{}');
    const getKey = async () => {
      const raw = JSON.parse((await K.get('mk:' + r.headers.get('x-mkey'))) || 'null');
      if (!raw) return null;
      return Array.isArray(raw) ? { name: 'Legacy pass', scopes: [], ids: raw } : { name: raw.name || '', scopes: raw.scopes || [], ids: raw.ids || [] };
    };
    const mvOk = async () => { if (adm) return true; const pw = await K.get('mvpass'); return !!pw && r.headers.get('x-mvpass') === pw; };
    try {
      if (p === '/api/auth') return adm ? J({ ok: 1 }) : J({ error: 'Unauthorized' }, 401);

      if (p === '/api/config') {
        if (r.method === 'POST') {
          if (!adm) return J({ error: 'Unauthorized' }, 401);
          const b = await body(), old = await cfgGet();
          b.matches = old.matches || [];            // matches are saved through /api/matches
          await K.put('cfg', JSON.stringify(b));
          return J({ ok: 1 });
        }
        return J(await cfgGet());
      }

      if (p === '/api/matches' && r.method === 'POST') {
        if (!adm) return J({ error: 'Unauthorized' }, 401);
        const b = await body(), c = await cfgGet();
        c.matches = (Array.isArray(b.matches) ? b.matches : []).slice(0, 400);
        await K.put('cfg', JSON.stringify(c));
        return J({ ok: 1 });
      }

      if (p === '/api/register' && r.method === 'POST') {
        if ((await cfgGet()).regOpen !== true) return J({ error: 'Registrations are closed. Please contact your game manager.' }, 403);
        const d = await body(), s = x => String(x || '').slice(0, 120);
        if (!/^[a-z0-9]+$/.test(d.game || '') || !/^[a-z-]+$/.test(d.cat || '') || !d.name || !d.phone || !d.email) return J({ error: 'Invalid form' }, 400);
        const e = { game: d.game, cat: d.cat, mode: s(d.mode), team: s(d.team), name: s(d.name), phone: s(d.phone), email: s(d.email), batch: s(d.batch), dept: s(d.dept), partner: s(d.partner), players: (d.players || []).slice(0, 20).map(s), subs: (d.subs || []).slice(0, 10).map(s), at: Date.now() };
        await K.put(`reg:${e.game}:${e.cat}:${e.at}${Math.random().toString(36).slice(2, 6)}`, JSON.stringify(e));
        notify(env, ctx, `New registration · ${NAMES[e.game] || e.game} (${e.cat})`, [e.team && `**${e.mode === 'pair' ? 'Pair' : 'Team'}:** ${e.team}`, `**${e.mode === 'team' ? 'Manager' : 'Name'}:** ${e.name}`, `**Phone:** ${e.phone}`, `**Email:** ${e.email}`, `**Batch:** ${e.batch}${e.dept ? ' · ' + e.dept : ''}`, e.partner && `**Partner:** ${e.partner}`, e.players.length && `**Players:** ${e.players.join(', ')}`, e.subs.length && `**Substitutes:** ${e.subs.join(', ')}`, `**Submitted:** ${fmt(e.at)} (Nepal time)`].filter(Boolean));
        return J({ ok: 1, at: e.at });
      }

      if (p === '/api/cultural' && r.method === 'POST') {
        if ((await cfgGet()).regOpen !== true) return J({ error: 'Registrations are closed. Please contact your game manager.' }, 403);
        const d = await body(), s = (x, n = 120) => String(x || '').slice(0, n);
        if (!d.title || !d.name || !d.phone || !d.desc) return J({ error: 'Invalid form' }, 400);
        const e = { game: 'cultural', cat: 'open', mode: 'free', team: s(d.title), name: s(d.name), phone: s(d.phone), desc: s(d.desc, 4000), players: [], subs: [], at: Date.now() };
        await K.put(`reg:cultural:open:${e.at}${Math.random().toString(36).slice(2, 6)}`, JSON.stringify(e));
        notify(env, ctx, 'New Cultural Festival entry', [`**Title:** ${e.team}`, `**Name:** ${e.name}`, `**Phone:** ${e.phone}`, `**Submitted:** ${fmt(e.at)} (Nepal time)`, `**Details:**\n${e.desc}`]);
        return J({ ok: 1, at: e.at });
      }

      if (p === '/api/mvpass') {
        if (!adm) return J({ error: 'Unauthorized' }, 401);
        if (r.method === 'POST') { const v = String((await body()).password || '').trim(); if (v && v.length < 4) return J({ error: 'Use at least 4 characters' }, 400); if (v) await K.put('mvpass', v.slice(0, 60)); else await K.delete('mvpass'); return J({ ok: 1 }); }
        return J({ set: !!(await K.get('mvpass')) });
      }

      if (p === '/api/counts') {
        if (!(await mvOk())) return J({ error: 'Manager password required' }, 401);
        const out = {}; let cursor;
        do { const l = await K.list({ prefix: 'reg:', cursor, limit: 1000 }); for (const k of l.keys) { const [, g, c] = k.name.split(':'); out[g + ':' + c] = (out[g + ':' + c] || 0) + 1; } cursor = l.list_complete === false ? l.cursor : null; } while (cursor);
        return J(out);
      }

      if (p === '/api/regs') {
        const g = q.get('game'), c = q.get('cat');
        if (!(await mvOk())) return J({ error: 'Manager password required' }, 401);
        if (!adm && !(g && c)) return J({ error: 'game and cat required' }, 400);
        const prefix = ['reg', g, c].filter(Boolean).join(':') + ':';
        const l = await K.list({ prefix, limit: 1000 });
        const rows = await Promise.all(l.keys.map(async k => ({ ...JSON.parse(await K.get(k.name)), k: k.name })));
        rows.sort((a, b) => a.at - b.at);
        return J(rows);
      }

      if (p === '/api/reg' && r.method === 'DELETE') {
        if (!adm) return J({ error: 'Unauthorized' }, 401);
        await K.delete(q.get('k'));
        return J({ ok: 1 });
      }

      if (p === '/api/mkeys') {
        if (!adm) return J({ error: 'Unauthorized' }, 401);
        if (r.method === 'GET') {
          const l = await K.list({ prefix: 'mk:' });
          return J(await Promise.all(l.keys.map(async k => { const v = JSON.parse(await K.get(k.name)); const o = Array.isArray(v) ? { scopes: [], ids: v } : v; return { key: k.name.slice(3), name: o.name || '', scopes: o.scopes || [], ids: o.ids || [] }; })));
        }
        if (r.method === 'DELETE') { await K.delete('mk:' + q.get('key')); return J({ ok: 1 }); }
        const d = await body();
        if (!/^\w{4,40}$/.test(d.key || '')) return J({ error: 'Bad key' }, 400);
        const scopes = (d.scopes || []).filter(x => typeof x === 'string' && /^(\*|[a-z0-9]+:[a-z-]+)$/.test(x)).slice(0, 60);
        await K.put('mk:' + d.key, JSON.stringify({ name: String(d.name || '').slice(0, 60), scopes }));
        return J({ ok: 1 });
      }

      if (p === '/api/me') {
        const k = await getKey();
        return k ? J({ name: k.name, scopes: k.scopes, ids: k.ids, day: dayNo(await cfgGet()) }) : J({ error: 'Invalid key' }, 403);
      }

      if (p === '/api/match' && r.method === 'POST') {          // a manager adds a fixture for a later day
        if (!adm) return J({ error: 'Only the organisers can add matches' }, 403);
        const k = await getKey(), d = await body(), c = await cfgGet(), dn = dayNo(c);
        if (!adm && !k) return J({ error: 'Invalid key' }, 403);
        const day = parseInt(d.day, 10), m = { gid: String(d.gid || ''), cat: String(d.cat || '') };
        if (!NAMES[m.gid] || !/^[a-z-]+$/.test(m.cat)) return J({ error: 'Pick an event and category' }, 400);
        if (!adm && !inScope(k, m)) return J({ error: 'Your pass does not cover this event' }, 403);
        if (!(day >= 1 && day <= 7)) return J({ error: 'Day must be 1 to 7' }, 400);
        if (!adm && dn >= 1 && day <= dn) return J({ error: 'You can only add matches for upcoming days' }, 403);
        const x = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), gid: m.gid, cat: m.cat, game: NAMES[m.gid], day, a: String(d.a || '').slice(0, 60), b: String(d.b || '').slice(0, 60), time: String(d.time || '').slice(0, 30), by: k ? k.name : 'admin' };
        c.matches = [...(c.matches || []), x].slice(-400);
        await K.put('cfg', JSON.stringify(c));
        return J({ ok: 1, match: x });
      }

      if (p === '/api/score' && r.method === 'POST') {
        const d = await body();
        if (!/^[a-z0-9]{1,30}$/i.test(d.id || '')) return J({ error: 'Bad match id' }, 400);
        if (!adm) {
          const k = await getKey();
          if (!k) return J({ error: 'Invalid key' }, 403);
          const c = await cfgGet(), m = (c.matches || []).find(x => x.id === d.id), dn = dayNo(c);
          if (!m) return J({ error: 'Match not found' }, 404);
          if (!inScope(k, m)) return J({ error: 'Your pass does not cover this match' }, 403);
          if (m.lock) return J({ error: 'This result is locked by the organisers' }, 403);
          if (dn >= 1 && m.day > dn) return J({ error: 'This match is not on the schedule yet' }, 403);
        }
        const x = clean(d.data || {});
        x.st = ['up', 'live', 'ft'].includes(x.st) ? x.st : 'up';
        const v = JSON.stringify(x);
        if (v.length > 3000) return J({ error: 'Score data too large' }, 400);
        const res = await fetch(`https://api.lanyard.rest/v1/users/${env.LANYARD_ID}/kv/sc${d.id}`, { method: 'PUT', headers: { Authorization: env.LANYARD_KEY }, body: v });
        return res.ok ? J({ ok: 1 }) : J({ error: 'Lanyard error ' + res.status }, 502);
      }

      return J({ error: 'Not found' }, 404);
    } catch (e) {
      return J({ error: 'Server error: ' + (e && e.message ? e.message : e) }, 500);
    }
  },
};
