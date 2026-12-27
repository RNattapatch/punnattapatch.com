import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { flatPlan, stairPlan, comm } from '../src/scripts/sales-planner/calc.js';
import { loopKm, tour, cut, runRep, visitsOf, costZone, payZone } from '../src/scripts/sales-planner/territory.js';

const raw = readFileSync(new URL('../src/data/sales-territory.json', import.meta.url), 'utf8'), { provinces: P, km } = JSON.parse(raw);
const id = (n) => P.findIndex((p) => p.name === n), near = (a, b, m, e = 0.01) => assert(Math.abs(a - b) < e, `${m}: ${a} != ${b}`);
const a = { fixed: 37000, rate: 4, hotel: 700, days: 20, hours: 8, meet: 60, speed: 60, near: 15, trip: 5 };
const weight = (i) => P[i].factories;

test('public data only, complete', () => {
  assert.equal(P.length, 77); assert(km.length === 77 && km.every((r, i) => r.length === 77 && r[i] === 0 && r.every((v, j) => v === km[j][i])));
  assert.deepEqual(Object.keys(P[0]).sort(), ['biz_now', 'biz_prev', 'd', 'estates', 'factories', 'mfg_now', 'mfg_prev', 'name', 'r', 'sez', 'trade_now', 'x', 'y']);
  assert.doesNotMatch(raw, /customer|sales/);
});
test('province order is frozen: result links people already have use the position', () => {
  assert.equal(createHash('sha256').update(P.map((p) => p.name).join()).digest('hex').slice(0, 16), '6626056921b083f5');
});
test('routes', () => {
  // line of towns at 0, 100, 200, 300 km
  const line = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => Math.abs(i - j) * 100));
  assert.equal(loopKm(tour([2, 1, 3], 0, line), 0, line), 600);
  assert.deepEqual(visitsOf([0, 1], 10, (i) => [3, 1][i]).map((x) => x.v), [7, 3]);
  assert.equal(visitsOf([0, 1, 2], 1, () => 1).length, 3, 'every province gets a visit');
  assert.deepEqual(cut([{ i: 0, v: 5 }, { i: 1, v: 5 }], 2, 0.25).map((p) => p.map((x) => x.i)), [[0], [1]]);
  // home town: 75 min each, 6 a day. 12 visits = 2 days, 12 × 15 km
  const home = runRep([{ i: 0, v: 12 }], 0, line, a); near(home.days, 2, 'home days'); near(home.km, 180, 'home km');
  // one visit 100 km away takes half a day here, but the car still drives there and back
  assert.equal(runRep([{ i: 1, v: 1 }], 0, line, a).km, 215);
  // 300 km away: 10 h of driving + 4 × 1.25 h = 15 h = 2 days, 1 night
  const far = runRep([{ i: 3, v: 4 }], 0, line, a); assert.deepEqual([far.days, far.nights, far.trips, far.km], [2, 1, 1, 660]);
  assert.equal(runRep([{ i: 3, v: 1 }], 0, line, { ...a, trip: 1 }).ok, false, 'too far for one day');
  assert.equal(runRep([{ i: 0, v: 1 }], 0, line, { ...a, meet: 600 }).ok, false, 'meeting longer than the day');
});
test('zone cost and break-even', () => {
  const T = stairPlan([[2e5, 2], [4e5, 3], [6e5, 4], [1e6, 5]].map(([from, rate]) => ({ from, rate })), 'part'), All = stairPlan([[2e5, 2], [4e5, 3]].map(([from, rate]) => ({ from, rate })), 'all');
  const list = ['ชลบุรี', 'ระยอง', 'ฉะเชิงเทรา'].map(id);
  for (const reps of [1, 2, 3, 6]) for (const local of [false, true]) {
    const z = costZone({ list, visits: 60, reps, local, sell: 1.2e6 }, id('กรุงเทพมหานคร'), km, weight, a);
    assert.equal(z.team.length, reps); near(z.team.reduce((s, r) => s + r.sales, 0), 1.2e6, 'sales split'); assert.equal(z.team.flatMap((r) => r.stops).reduce((s, x) => s + x.v, 0), 60);
    near(z.run, reps * 37000 + z.km * 4 + z.nights * 700, 'running cost');
    for (const plan of [flatPlan(3), T, All]) {
      const p = payZone(z, plan, 20); near(p.com, z.team.reduce((s, r) => s + comm(plan, r.sales), 0), 'commission');
      // at the break-even sales the money left is zero, or a step in the plan sits right there
      const at = (sell) => payZone({ ...z, sell, team: z.team.map((r) => ({ ...r, sales: (r.sales / 1.2e6) * sell })) }, plan, 20).left;
      assert(at(p.even + 1) > -0.01 && at(p.even - 1) < 0.2, `break-even ${p.even}`);
    }
  }
  assert.equal(costZone({ list: [], visits: 60, reps: 1, sell: 0 }, 0, km, weight, a), null);
  const all = costZone({ list: P.map((_, i) => i), visits: 500, reps: 6, sell: 1e6 }, id('กรุงเทพมหานคร'), km, weight, a); assert(all.km > 0 && !all.fit);
});
