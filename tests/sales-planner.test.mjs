// Expected values come from the commission ladder workbook (same rates) plus brute force.
import test from 'node:test';
import assert from 'node:assert/strict';
import { flatPlan, stairPlan, comm, staysAbove, teamCost, salesGoal, hirePlan, sellersNeeded, roleCost, hiringAnswer } from '../src/scripts/sales-planner/calc.js';

test('sales planner formulas', () => {
const near = (a, b, m) => assert(Math.abs(a - b) < 0.01, `${m}: ${a} != ${b}`);
const T = [[2e5, 2], [4e5, 3], [6e5, 4], [1e6, 5]].map(([from, rate]) => ({ from, rate }));
const X = [150000, 250000, 450000, 800000, 1200000];
const all = stairPlan(T, 'all'), part = stairPlan(T, 'part'), flat = flatPlan(3);
X.forEach((x, i) => { near(comm(all, x), [0, 5000, 13500, 32000, 60000][i], 'all ' + x); near(comm(part, x), [0, 1000, 5500, 18000, 36000][i], 'part ' + x); near(comm(flat, x), x * .03, 'flat'); });
near(comm(stairPlan([{ from: 0, rate: 1 }, { from: 100, rate: 2 }], 'part'), 200), 3, 'tier from zero');
near(comm(stairPlan([], 'part'), 5e5), 0, 'no tiers');
near(staysAbove(part, 1, -.03, 0), 1.2e6, 'crossover part'); near(staysAbove(all, 1, -.03, 0), 4e5, 'crossover all');
near(staysAbove(flat, -1, .2, 45000), 45000 / .17, 'break-even flat');
assert.equal(staysAbove(flat, -1, .02, 45000), null);
// brute force: random plans, last losing sales level on a 1,000 baht grid
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let k = 0; k < 300; k++) {
  const tiers = Array.from({ length: 1 + rnd() * 5 | 0 }, () => ({ from: (rnd() * 20 | 0) * 1e5, rate: rnd() * 12 }));
  const pl = stairPlan(tiers, k % 2 ? 'all' : 'part'), m = .13 + rnd() * .2, F = 1e4 + rnd() * 6e4, e = staysAbove(pl, -1, m, F);
  let last = 0; for (let x = 0; x <= 1e7; x += 1000) if (m * x - comm(pl, x) - F < -1e-6) last = x;
  if (e !== null) assert(e >= last && e - last <= 1000.01, `break-even ${e} vs grid ${last}`);
}
const c = teamCost(part, [1.2e6, 8e5, 4.5e5], 45000, 20);
near(c.com, 59500, 'team commission'); near(c.pay, 194500, 'team pay'); near(c.left, 490000 - 194500, 'left');
// headcount planner: 100M, +5%, 5% churn, 10% of old customers handed over
const g = salesGoal({ cur: 1e8, grow: 5, lost: 5, hand: 10 });
near(g.target, 1.05e8, 'target'); near(g.fresh, 1e7, 'new sales'); near(g.old, 9.5e6, 'handed over'); near(g.own + g.old + g.fresh, g.target, 'parts add up');
const down = salesGoal({ cur: 1e8, grow: 0, lost: 0, hand: 0 }); near(down.team, 0, 'nothing to do');
assert.equal(sellersNeeded(g.team, 1e6, 3), 2); assert.equal(sellersNeeded(2.1e7, 1e6, 3), 2); assert.equal(sellersNeeded(g.team, 0, 3), null);
const o = { base: 35000, oth: 10000, gm: 20, ramp: 3 }, h = hirePlan(flat, 2, g.team, o);
near(h.goal, 19.5e6 / 21, 'goal per seller'); near(h.com, g.team * .03, 'flat commission = 3% of team sales'); near(h.cost, 1.08e6 + 585000, 'cost'); near(h.left, 3.9e6 - 1.665e6, 'left');
let sum = 0; for (const f of [1 / 6, 3 / 6, 5 / 6, 1, 1, 1, 1, 1, 1, 1, 1, 1]) sum += 2 * comm(part, h.goal * f);
near(hirePlan(part, 2, g.team, o).com, sum, 'tiered commission month by month');
near(roleCost({ n: 1, base: 18000, oth: 2000, kind: 'case', rate: 200 }, g, 20), 288000, 'admin'); near(roleCost({ n: 1, base: 35000, oth: 10000, kind: 'fresh', rate: 4 }, g, 20), 940000, 'hunter');
  // 12M +13%: the monthly goal is exactly the 130,000 step, so commission is paid and the hire loses money
  const edge = salesGoal({ cur: 1.2e7, grow: 13, lost: 0, hand: 0 }), one = { base: 22100, oth: 0, gm: 20, ramp: 0, cap: 1e6 };
  near(hirePlan(stairPlan([{ from: 130000, rate: 5 }], 'all'), 1, edge.team, one).com, 78000, 'a goal exactly on a step');
  assert.equal(hiringAnswer(flatPlan(3), edge, one).gain(1), 0); assert.equal(hiringAnswer(flatPlan(3), edge, one).loss, 2, 'an exact tie covers its cost');
  const p = { ...o, cap: 1e6 }, a = hiringAnswer(part, g, p);
  assert.equal(a.need, 2); near(a.gain(2), 2e6 - hirePlan(part, 2, g.team, o).cost, 'gain from new sales');
  assert.equal(a.loss, 4); assert(a.gain(3) >= 0 && a.gain(4) < 0);
  assert.equal(hiringAnswer(part, g, { ...p, gm: 5 }).loss, 2, 'even the needed team costs too much');
  assert.equal(hiringAnswer(part, g, { ...p, cap: 0 }).need, null);
  assert.equal(hiringAnswer(flatPlan(0), g, { ...p, base: 0, oth: 0 }).loss, null, 'free sellers never lose');
});
