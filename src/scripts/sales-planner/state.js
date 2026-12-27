import { upgrade } from './plan.js';
import { readLink } from './link.js';

export const KEY = 'pn_sales_planner_1';
export const LIMIT = { flat: 100, gm: 100, grow: 1000, lost: 100, hand: 100, keep: 100, ramp: 12, days: 31, hours: 14, meet: 240, speed: 120, near: 200, trip: 14, rate: 100 };
export const KIND = { team: 'ยอดทีม (%)', fresh: 'ยอดใหม่ (%)', old: 'ยอดเก่า (%)', case: 'ส่งต่อ (บาท/ราย)', none: 'ไม่มี' };
export const role = (name, n, base, oth, kind, rate) => ({ name, n, base, oth, kind, rate });
export const demo = () => ({
  x: 800000, flat: 3, mode: 'part', base: 35000, oth: 10000, gm: 20,
  goal: 1000000, extra: 0, keep: 5, sim: null, aim: null,
  tiers: [{ pct: 20, rate: 2 }, { pct: 40, rate: 3 }, { pct: 60, rate: 4 }, { pct: 100, rate: 5 }],
  crew: [role('หัวหน้าทีมขาย', 1, 45000, 10000, 'team', 0.5), role('ประสานงานขาย', 1, 18000, 2000, 'none', 0)],
  act: {
    win: 25, deal: 120000, repeat: 1250000,
    names: ['โทรหาลูกค้า', 'แชทที่ลูกค้าตอบ', 'เข้าพบลูกค้า', 'ส่งใบเสนอราคา'],
    cards: [
      [[80, 24, 32], [32, 12, 20], [16, 6, 12], [8, 2, 4]],
      [[76, 20, 28], [28, 10, 16], [14, 5, 10], [7, 2, 4]],
      [[68, 20, 36], [24, 8, 24], [12, 4, 14], [6, 2, 5]],
    ].map((k, i) => ({ name: `เซลล์ ${i + 1}`, role: 'เซลล์', k })),
  },
  team: [{ name: 'เซลล์ 1', sales: 1200000 }, { name: 'เซลล์ 2', sales: 800000 }, { name: 'เซลล์ 3', sales: 450000 }],
  home: 'กรุงเทพมหานคร', misc: 2000, rate: 4, hotel: 700, days: 20, hours: 8, meet: 60, speed: 60, near: 15, trip: 5, by: 'factories', tz: 0,
  zones: [{ name: 'กรุงเทพฯ และปริมณฑล', reps: 1, visits: 60, sell: 1200000, local: false }, { name: 'ชลบุรีและระยอง', reps: 1, visits: 50, sell: 800000, local: false }, { name: 'ภาคเหนือตอนบน', reps: 1, visits: 25, sell: 450000, local: false }],
  of: Object.fromEntries(['กรุงเทพมหานคร นนทบุรี ปทุมธานี สมุทรปราการ นครปฐม สมุทรสาคร', 'ชลบุรี ระยอง ฉะเชิงเทรา', 'เชียงใหม่ เชียงราย ลำพูน ลำปาง'].flatMap((l, i) => l.split(' ').map((p) => [p, i]))),
  cur: 100000000, grow: 5, lost: 5, hand: 10, cap: 1000000, ramp: 3, pp: 'stair', pick: null, cases: 20, li: 1,
  lays: [
    { name: 'เซลล์คนเดียวดูแลจนจบ', how: 'เซลล์หาลูกค้า ปิดการขาย และดูแลต่อเอง', rows: [role('เซลล์ภาคสนาม', 2, 35000, 10000, 'team', 3)] },
    { name: 'แอดมินออนไลน์ส่งต่อให้เซลล์', how: 'แอดมินรับลูกค้าและคัดกรอง แล้วเซลล์เข้าพบและปิด', rows: [role('แอดมินขายออนไลน์', 1, 18000, 2000, 'case', 200), role('เซลล์ภาคสนาม', 2, 35000, 10000, 'team', 3)] },
    { name: 'แอดมิน เซลล์ และ Account Executive', how: 'เซลล์เปิดลูกค้าใหม่ แล้วส่งให้ AE ดูแลต่อ', rows: [role('แอดมินขายออนไลน์', 1, 18000, 2000, 'case', 200), role('เซลล์ภาคสนาม', 1, 35000, 10000, 'fresh', 4), role('Account Executive', 1, 40000, 10000, 'old', 1.5)] },
    { name: 'แยกคนหาใหม่กับคนดูแลเก่า', how: 'คนหนึ่งหาลูกค้าใหม่ อีกคนดูแลลูกค้าเก่า', rows: [role('เซลล์หาลูกค้าใหม่', 1, 35000, 10000, 'fresh', 4), role('เซลล์ดูแลลูกค้าเก่า', 1, 30000, 5000, 'old', 1.5)] },
  ],
});
const text = (s) => typeof s === 'string';
const list = (x, max, min = 0) => Array.isArray(x) && x.length >= min && x.length <= max;
const amount = (n, max = 1e10) => Number.isFinite(n) && n >= 0 && n <= max;
const count = (n, max) => Number.isInteger(n) && amount(n, max);
function validRole(x, kinds) {
  return text(x?.name) && count(x.n, 200) && amount(x.base) && amount(x.oth)
    && kinds.includes(x.kind) && amount(x.rate, x.kind === 'case' ? 1e10 : 100);
}

// Validate independent sections before migrating. A damaged activity grid, for
// instance, must never reset the owner's pay plan or list of salespeople.
export function restore(v) {
  const sample = demo();
  if (!v || typeof v !== 'object' || Array.isArray(v)) return sample;
  const saved = {};
  for (const key of Object.keys(sample)) {
    if (typeof sample[key] === 'number' && amount(v[key], LIMIT[key])) saved[key] = v[key];
  }
  if (!count(v.cap, 1e10)) delete saved.cap;
  if (!count(v.ramp, 12)) delete saved.ramp;
  if (saved.days === 0) saved.days = 1;
  if (amount(v.sim, 1e24)) saved.sim = v.sim;
  if (amount(v.aim)) saved.aim = v.aim;
  if (count(v.pick, 200)) saved.pick = v.pick;
  if (['part', 'all'].includes(v.mode)) saved.mode = v.mode;
  if (['flat', 'stair'].includes(v.pp)) saved.pp = v.pp;
  if (['factories', 'biz_now', 'mfg_now', 'trade_now'].includes(v.by)) saved.by = v.by;
  if (text(v.home)) saved.home = v.home;
  if (list(v.team, 50, 1) && v.team.every(x => text(x?.name) && amount(x.sales))) saved.team = v.team;
  if (list(v.crew, 20) && v.crew.every(x => validRole(x, ['team', 'case', 'none']))) saved.crew = v.crew;
  else if ('crew' in v || 'act' in v || 'goal' in v || !saved.team) saved.crew = sample.crew;
  saved.tiers = sample.tiers;
  if (list(v.tiers, 8) && v.tiers.every(t => amount(t?.rate, 100) && (t.pct === undefined ? amount(t.from) : amount(t.pct, 1000)))) {
    saved.tiers = v.tiers;
    // Older plans can start above one million. Keep their baht thresholds
    // within 100% by using a larger starting target for these plans.
    if (v.tiers.some(t => t.pct === undefined)) saved.goal = Math.max(saved.goal || sample.goal, ...v.tiers.map(t => t.pct === undefined ? t.from : 0));
  }
  if (list(v.lays, sample.lays.length, sample.lays.length)) {
    saved.lays = sample.lays.map((l, i) => {
      const r = v.lays[i]?.rows;
      return list(r, 8, 1) && r.every(x => validRole(x, Object.keys(KIND))) ? { ...l, rows: r } : l;
    });
  }
  if (!count(v.li, sample.lays.length - 1)) delete saved.li;
  if (list(v.zones, 8, 1) && v.zones.every(z => text(z?.name) && count(z.reps, 6) && z.reps && count(z.visits, 500) && amount(z.sell) && typeof z.local === 'boolean')) {
    saved.zones = v.zones;
    saved.of = Object.fromEntries(Object.entries(v.of && typeof v.of === 'object' ? v.of : sample.of).filter(([,i]) => count(i, v.zones.length - 1)));
  }
  if (!count(v.tz, (saved.zones || sample.zones).length - 1)) delete saved.tz;
  const a = v.act;
  if (a) {
    saved.act = { ...sample.act };
    for (const key of ['win', 'deal', 'repeat']) if (amount(a[key], key === 'win' ? 100 : 1e10)) saved.act[key] = a[key];
    if (list(a.names, 10, 1) && a.names.every(text) && list(a.cards, 30, 1) &&
        a.cards.every(c => text(c?.name) && text(c.role) && list(c.k, a.names.length, a.names.length)
          && c.k.every(row => list(row, 3, 3) && row.every(n => amount(n))))) {
      saved.act.names = a.names;
      saved.act.cards = a.cards;
    }
  }
  return { ...sample, ...upgrade(saved) };
}

// Figures from an AI stay in this tab, so opening a link never overwrites the visitor's own plan.
const read = (store) => { try { return JSON.parse(store().getItem(KEY)); } catch { return null; } };
export function load(link, places) {
  const own = read(() => localStorage), sent = link && readLink(link, places), tab = sent ? { ...own, ...sent.state } : read(() => sessionStorage);
  return { S: restore(tab || own), fromAi: !!tab, broken: !!link && !sent };
}
export function save(S, fromAi) { try { (fromAi ? sessionStorage : localStorage).setItem(KEY, JSON.stringify(S)); return true; } catch { return false; /* Private mode still works in memory. */ } }
export function leaveTab() { try { sessionStorage.removeItem(KEY); } catch { /* nothing was stored */ } }
