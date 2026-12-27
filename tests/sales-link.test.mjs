import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toLink, readLink } from '../src/scripts/sales-planner/link.js';
import { restore } from '../src/scripts/sales-planner/state.js';
import { stairPlan, comm } from '../src/scripts/sales-planner/calc.js';
import { tiersAt } from '../src/scripts/sales-planner/plan.js';

const places = JSON.parse(readFileSync(new URL('../src/data/sales-territory.json', import.meta.url), 'utf8')).provinces.map((p) => p.name);
const tiers = [{ from: 150000, rate: 1.5 }, { from: 350000, rate: 3 }, { from: 700000, rate: 6 }];
const full = { x: 350000, flat: 2.5, base: 20000, oth: 0, gm: 18.5, extra: 90000, keep: 7, cases: 12, mode: 'all', pp: 'flat', by: 'biz_now', home: 5, tiers, team: [350000, 0], crew: [{ name: 'หัวหน้า ทีม, (A)', n: 1, base: 50000, oth: 5000, kind: 'team', rate: 0.5 }],
  zones: [{ name: 'ภาคเหนือ ตอนบน', reps: 2, visits: 40, sell: 9e5, local: true, at: [3, 7] }, { name: '***', reps: 1, visits: 9, sell: 1, local: false, at: [5] }], act: { win: 20, deal: 5e4, repeat: 0, names: ['โทร', 'ส่งใบเสนอราคา'], cards: [{ name: 'เซลล์ 1', role: 'เซลล์', k: [[9, 8, 7], [1, 2, 3]] }] } };

test('every figure survives the trip, also when the chat app escapes the link', () => {
  const link = toLink('https://x.test/p', 'territory', full), hash = link.slice(link.indexOf('#')); assert.doesNotMatch(link, /[\s()<>*"']/);
  for (const h of [hash, encodeURI(hash), `#${encodeURIComponent(hash.slice(1))}`, hash.normalize('NFD')]) {
    const { view, state } = readLink(h, places), S = restore(state); assert.equal(view, 'territory');
    for (const k of ['x', 'flat', 'base', 'oth', 'gm', 'extra', 'keep', 'cases', 'mode', 'pp', 'by']) assert.equal(S[k], full[k], k);
    assert.equal(S.home, places[5]); assert.deepEqual(S.team.map((t) => t.sales), [350000, 0]); assert.deepEqual(S.crew, [{ ...full.crew[0], name: 'หัวหน้า ทีม A' }]);
    assert.deepEqual(S.zones.map((z) => [z.name, z.reps, z.visits, z.sell, z.local]), [['ภาคเหนือ ตอนบน', 2, 40, 9e5, true], ['ไม่มีชื่อ', 1, 9, 1, false]]); assert.deepEqual(S.of, { [places[3]]: 0, [places[7]]: 0, [places[5]]: 1 });
    assert.deepEqual(S.act, full.act); for (const x of [149999, 150000, 350000, 700000, 9e5]) assert.equal(comm(stairPlan(tiersAt(S.tiers, S.goal), 'all'), x), comm(stairPlan(tiers, 'all'), x), `commission at ${x}`);
  }
});
test('a link the AI copied wrong is refused, never shown as somebody else\'s numbers', () => {
  const link = toLink('', 'cost', full);
  for (const bad of [link.replace('base=20000', 'base=2000'), link.slice(0, -4), link.replace(/&ok=.*/, ''), '#cost?', '#cost?base=1&ok=0', '#%E0%A4%A']) assert.equal(readLink(bad, places), null, bad.slice(0, 40));
  assert.equal(readLink(toLink('', 'territory', full), null), null, 'province list did not load');
});
test('a target travels with the activity plan, and 0 is a target too', () => {
  const aim = (s) => restore(readLink(toLink('', 'activity', s), places).state).aim;
  assert.deepEqual([aim({ aim: 2e5 }), aim({ aim: 0 }), aim({})], [2e5, 0, null]);
});
test('damaged saved plans fall back part by part', () => {
  for (const v of [null, 'x', [], 7]) assert.equal(restore(v).goal, 1e6);
  assert.equal(restore({ by: '__proto__', grow: 300 }).by, 'factories'); assert.equal(restore({ grow: 300 }).grow, 300);
});
