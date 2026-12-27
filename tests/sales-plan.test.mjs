import test from 'node:test';
import assert from 'node:assert/strict';
import { flatPlan, stairPlan, comm, teamCost } from '../src/scripts/sales-planner/calc.js';
import { tiersAt, teamBooks, activityPlan, upgrade } from '../src/scripts/sales-planner/plan.js';

const near = (a, b, m) => assert(Math.abs(a - b) < 0.01, `${m}: ${a} != ${b}`);
const L = [[20, 2], [40, 3], [60, 4], [100, 5]].map(([pct, rate]) => ({ pct, rate }));
const crew = [{ n: 1, base: 45000, oth: 10000, kind: 'team', rate: 0.5 }, { n: 2, base: 18000, oth: 2000, kind: 'case', rate: 200 }, { n: 1, base: 20000, oth: 0, kind: 'none', rate: 9 }];
const o = { base: 35000, oth: 10000, gm: 20, cases: 20 };

test('ladder follows the target', () => {
  assert.deepEqual(tiersAt(L, 1e6).map((t) => t.from), [2e5, 4e5, 6e5, 1e6]);
  near(comm(stairPlan(tiersAt(L, 5e5), 'all'), 5e5), 25000, 'target 500,000 reached');
  near(comm(stairPlan(tiersAt(L, 0), 'part'), 8e5), 0, 'no target, no commission');
});
test('team cost by hand', () => {
  const sales = [1.2e6, 8e5, 4.5e5], T = stairPlan(tiersAt(L, 1e6), 'part'), b = teamBooks(T, sales, crew, { ...o, extra: 50000 });
  near(b.now.com, 59500, 'commission'); near(b.now.fixed, 135000, 'sellers');
  near(b.now.others, 55000 + 12250 + 40000 + 4000 + 20000, 'other positions'); near(b.now.left, 490000 - 135000 - 59500 - 131250 - 50000, 'left');
  assert.equal(b.heads, 7);
  near(teamBooks(stairPlan(tiersAt(L, 1e6), 'all'), [1e6, 160000], [], o).now.com, 50000, 'a share of the total still reaches the step');
  assert.equal(teamBooks(flatPlan(100), [0, 0, 0], [], { ...o, base: 0, oth: 0, gm: 100 }).even, 0, 'margin equal to commission, nothing to pay back');
  near(teamBooks(T, sales, [], o).now.pay, teamCost(T, sales, 45000, 20).pay, 'same as the seller-only formula');
  // flat rate, one line of algebra: fixed / (margin − commission − team rate)
  near(teamBooks(flatPlan(3), sales, crew, o).even, (135000 + 55000 + 40000 + 4000 + 20000) / 0.165, 'flat break-even');
  assert.equal(teamBooks(flatPlan(3), sales, crew, { ...o, gm: 3 }).even, null, 'margin smaller than commission');
  near(teamBooks(flatPlan(3), [0, 0], [], o).even, 90000 / 0.17, 'no sales yet: equal shares');
  assert.equal(teamBooks(flatPlan(3), sales, [], { ...o, base: 0, oth: 0 }).even, 0, 'nothing to pay back');
});
test('minimum sales against a grid', () => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 150; k++) {
    const tiers = Array.from({ length: 1 + ((rnd() * 5) | 0) }, () => ({ pct: ((rnd() * 16) | 0) * 10, rate: rnd() * 7 })), T = stairPlan(tiersAt(tiers, 3e5 + rnd() * 1e6), k % 2 ? 'all' : 'part');
    const sales = Array.from({ length: 1 + ((rnd() * 5) | 0) }, () => ((rnd() * 15) | 0) * 1e5), q = { ...o, gm: 14 + rnd() * 20, extra: rnd() * 1e5, keep: rnd() * 5 }, b = teamBooks(T, sales, crew, q);
    for (const [need, pct] of [[b.even, 0], [b.goal, q.keep]]) {
      let last = 0; for (let x = 0; x <= 4e7; x += 10000) if (b.at(x).left - (x * pct) / 100 < -0.01) last = x;
      if (need === null) continue;
      // never a loss above the minimum, and one baht below it there is no profit yet (a step can open a gap narrower than the grid)
      const left = (x) => b.at(x).left - (x * pct) / 100; assert(need >= last - 0.01, `minimum ${need} vs grid ${last}`); assert(need === 0 || left(need - 1) < 0.5, `minimum ${need} is too high: ${left(need - 1)}`);
    }
  }
});
test('activity to sales', () => {
  const cards = [{ k: [[100, 20, 20], [10, 2, 0]] }, { k: [[0, 30, 30], [0, 5, 3]] }], a = activityPlan(cards, { win: 20, deal: 50000, repeat: 1e6 });
  assert.deepEqual(a.rows, [[100, 50, 50], [10, 7, 3]]); near(a.sales, 1.2e6, '20 quotes, 4 orders, plus repeat orders');
  assert.equal(a.quotesFor(1.2e6), 0); assert.equal(a.quotesFor(1.3e6), 10); assert.equal(activityPlan(cards, { win: 0, deal: 5e4, repeat: 0 }).quotesFor(1), null);
});
test('numbers saved by the older page give the same pay', () => {
  const old = { tiers: [{ from: 2e5, rate: 2 }, { from: 350000, rate: 3 }], team: [] }, v = upgrade(old);
  assert.deepEqual(v.crew, []); assert.deepEqual(tiersAt(v.tiers, v.goal).map((t) => Math.round(t.from)), [200000, 350000]);
  assert.deepEqual(upgrade(v), v, 'running it twice changes nothing');
});
