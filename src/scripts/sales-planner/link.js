// A result link: #view?key=value. The figures sit after the #, so no server ever receives them.
// Written by the MCP server, read by the page. An AI copies the link by hand, so a check value catches a wrong or missing digit.
const NUM = ['x', 'flat', 'base', 'oth', 'gm', 'extra', 'keep', 'cases', 'cur', 'grow', 'lost', 'hand', 'cap', 'ramp', 'misc', 'rate', 'hotel', 'days', 'hours', 'meet', 'speed', 'near', 'trip', 'aim'];
const WORD = ['mode', 'pp', 'by', 'home'], VIEWS = ['commission', 'cost', 'breakeven', 'activity', 'territory', 'headcount'];
const name = (s) => String(s).normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'ไม่มีชื่อ', said = (s) => s.replace(/-/g, ' ');
const check = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) % 2147483647; return h.toString(36); };

// home and at are positions in sales-territory.json. zones: { name, reps, visits, sell, local, at: [index] }
export function toLink(origin, view, s) {
  const q = [...NUM, ...WORD].filter((k) => s[k] !== undefined).map((k) => `${k}=${s[k]}`);
  if (s.tiers) q.push(`tiers=${s.tiers.map((t) => `${t.from}:${t.rate}`)}`);
  if (s.team) q.push(`team=${s.team}`);
  if (s.crew) q.push(`crew=${s.crew.map((c) => [name(c.name), c.n, c.base, c.oth, c.kind, c.rate].join(':'))}`);
  if (s.zones) q.push(`zones=${s.zones.map((z) => [name(z.name), z.reps, z.visits, z.sell, +z.local, z.at.join('.')].join(':'))}`);
  if (s.act) q.push(`win=${s.act.win}`, `deal=${s.act.deal}`, `repeat=${s.act.repeat}`, `do=${s.act.names.map(name)}`, `who=${s.act.cards.map((c) => [name(c.name), name(c.role), ...c.k.map((r) => r.join('.'))].join(':'))}`);
  const text = `${view}?${q.join('&')}`;
  return `${origin}#${text}&ok=${check(text)}`;
}
// places = the province names of that file, in order. Returns { view, state } to lay over the visitor's own figures, or null when the link is damaged.
export function readLink(hash, places) {
  try {
    const [, text, ok] = decodeURIComponent(hash.replace(/^#/, '')).normalize('NFC').match(/^(.+)&ok=([a-z0-9]+)$/s) || [];
    if (!text || check(text) !== ok) return null;
    const [view, query] = text.split('?'), q = Object.fromEntries(query.split('&').map((p) => p.split('='))), list = (k) => (q[k] ? q[k].split(',') : []), parts = (k) => list(k).map((x) => x.split(':'));
    if (!VIEWS.includes(view)) return null;
    const state = { sim: null, pick: null, aim: null, tz: 0 };
    for (const k of NUM) if (k in q) state[k] = +q[k];
    for (const k of WORD) if (k in q) state[k] = q[k];
    if ('home' in q) state.home = places[q.home];
    if ('tiers' in q) {
      const t = parts('tiers').map(([from, rate]) => ({ from: +from, rate: +rate }));
      state.goal = Math.max(0, ...t.map((x) => x.from)) || 1e6; // the page shows steps as percent of the target: the top step is 100%
      state.tiers = t.map((x) => ({ pct: (x.from / state.goal) * 100, rate: x.rate }));
    }
    if ('team' in q) state.team = list('team').map((v, i) => ({ name: `เซลล์ ${i + 1}`, sales: +v }));
    if ('crew' in q) state.crew = parts('crew').map(([a, n, base, oth, kind, rate]) => ({ name: said(a), n: +n, base: +base, oth: +oth, kind, rate: +rate }));
    if ('zones' in q) {
      const z = parts('zones');
      state.zones = z.map(([a, reps, visits, sell, local]) => ({ name: said(a), reps: +reps, visits: +visits, sell: +sell, local: local === '1' }));
      state.of = Object.fromEntries(z.flatMap((x, i) => x[5].split('.').map((p) => [places[p], i])));
    }
    if ('who' in q) state.act = { win: +q.win, deal: +q.deal, repeat: +q.repeat, names: list('do').map(said), cards: parts('who').map(([a, b, ...k]) => ({ name: said(a), role: said(b), k: k.map((r) => r.split('.').map(Number)) })) };
    return { view, state };
  } catch { return null; }
}
