// GMC Sports Meet — Cloudflare Worker. Paste into the Worker editor.
// Needs: KV binding "KV" | variable LANYARD_ID | secrets ADMIN_TOKEN, LANYARD_KEY
// Discord logging happens here on the server. The webhook is never sent to the browser.
// Better practice: add a secret named DISCORD_WEBHOOK in the Worker settings and remove the default below.
const WEBHOOK = 'https://discord.com/api/webhooks/1581320315630518282/HCdHleyA0Yy4XGTJhb-F2QAke5jjDH5HL9zgTrQQ6IOM91Yse2oMoK1LNudi6S2n92t-';
const NAMES = { cricket: 'Cricket', football: 'Football', futsal: 'Futsal', volleyball: 'Volleyball', basketball: 'Basketball', tt: 'Table Tennis', badminton: 'Badminton', chess: 'Chess', pubg: 'PUBG', tug: 'Tug of War', sack: 'Sack Race', spoon: 'Spoon Race', '100m': '100m Race' };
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
    const keyIds = async () => JSON.parse((await K.get('mk:' + r.headers.get('x-mkey'))) || 'null');
    try {
      if (p === '/api/auth') return adm ? J({ ok: 1 }) : J({ error: 'Unauthorized' }, 401);

      if (p === '/api/config') {
        if (r.method === 'POST') {
          if (!adm) return J({ error: 'Unauthorized' }, 401);
          await K.put('cfg', JSON.stringify(await body()));
          return J({ ok: 1 });
        }
        return J(JSON.parse((await K.get('cfg')) || '{}'));
      }

      if (p === '/api/register' && r.method === 'POST') {
        const d = await body(), s = x => String(x || '').slice(0, 120);
        if (!/^[a-z0-9]+$/.test(d.game || '') || !/^[a-z-]+$/.test(d.cat || '') || !d.name || !d.phone || !d.email)
          return J({ error: 'Invalid form' }, 400);
        const e = { game: d.game, cat: d.cat, mode: s(d.mode), team: s(d.team), name: s(d.name), phone: s(d.phone),
          insta: s(d.insta), email: s(d.email), batch: s(d.batch), dept: s(d.dept), partner: s(d.partner),
          players: (d.players || []).slice(0, 20).map(s), subs: (d.subs || []).slice(0, 10).map(s), at: Date.now() };
        await K.put(`reg:${e.game}:${e.cat}:${e.at}${Math.random().toString(36).slice(2, 6)}`, JSON.stringify(e));
        notify(env, ctx, `New registration · ${NAMES[e.game] || e.game} (${e.cat})`, [e.team && `**${e.mode === 'pair' ? 'Pair' : 'Team'}:** ${e.team}`, `**${e.mode === 'team' ? 'Manager' : 'Name'}:** ${e.name}`, `**Phone:** ${e.phone}`, `**Email:** ${e.email}`, `**Batch:** ${e.batch}${e.dept ? ' · ' + e.dept : ''}`, e.partner && `**Partner:** ${e.partner}`, e.players.length && `**Players:** ${e.players.join(', ')}`, e.subs.length && `**Substitutes:** ${e.subs.join(', ')}`].filter(Boolean));
        return J({ ok: 1 });
      }

      if (p === '/api/cultural' && r.method === 'POST') {
        const d = await body(), s = (x, n = 120) => String(x || '').slice(0, n);
        if (!d.title || !d.name || !d.phone || !d.desc) return J({ error: 'Invalid form' }, 400);
        const e = { game: 'cultural', cat: 'open', mode: 'free', team: s(d.title), name: s(d.name), phone: s(d.phone), desc: s(d.desc, 4000), players: [], subs: [], at: Date.now() };
        await K.put(`reg:cultural:open:${e.at}${Math.random().toString(36).slice(2, 6)}`, JSON.stringify(e));
        notify(env, ctx, 'New Cultural Festival entry', [`**Title:** ${e.team}`, `**Name:** ${e.name}`, `**Phone:** ${e.phone}`, `**Details:**\n${e.desc}`]);
        return J({ ok: 1 });
      }

      if (p === '/api/regs') {
        const g = q.get('game'), c = q.get('cat');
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

      if (p === '/api/mkeys' && r.method === 'POST') {
        if (!adm) return J({ error: 'Unauthorized' }, 401);
        const d = await body();
        if (!/^\w{4,40}$/.test(d.key || '')) return J({ error: 'Bad key' }, 400);
        await K.put('mk:' + d.key, JSON.stringify(d.ids || []));
        return J({ ok: 1 });
      }

      if (p === '/api/me') {
        const ids = await keyIds();
        return ids ? J({ ids }) : J({ error: 'Invalid key' }, 403);
      }

      if (p === '/api/score' && r.method === 'POST') {
        const d = await body();
        let ok = adm;
        if (!ok) { const ids = await keyIds(); ok = !!ids && (ids.includes('*') || ids.includes(d.id)); }
        if (!ok || !/^[a-z0-9]{1,30}$/i.test(d.id || '')) return J({ error: 'Not allowed' }, 403);
        const t = x => String(x ?? '').slice(0, 60), x = d.data || {};
        const v = JSON.stringify({ sa: t(x.sa), sb: t(x.sb), st: ['up', 'live', 'ft'].includes(x.st) ? x.st : 'up', n: t(x.n) });
        const res = await fetch(`https://api.lanyard.rest/v1/users/${env.LANYARD_ID}/kv/sc${d.id}`, {
          method: 'PUT', headers: { Authorization: env.LANYARD_KEY }, body: v });
        return res.ok ? J({ ok: 1 }) : J({ error: 'Lanyard error ' + res.status }, 502);
      }

      return J({ error: 'Not found' }, 404);
    } catch (e) {
      return J({ error: 'Server error: ' + (e && e.message ? e.message : e) }, 500);
    }
  },
};
