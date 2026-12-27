// Pure formulas for the whole sales team: ladder by target, team cost against sales and margin, sales activity.
import { comm, staysAbove, roleCost } from './calc.js';
import { teamPlan } from './territory.js';
const sum = (l, f) => l.reduce((s, x) => s + f(x), 0);

// The visitor sets each step as a percent of the target. No target = no steps, or every step would start at 0 baht. Whole baht, or 400,000 could land a hair above the sales of exactly 400,000.
export const tiersAt = (tiers, goal) => (goal > 0 ? tiers.map((t) => ({ from: Math.round((goal * t.pct) / 100), rate: t.rate })) : []);

// Whole team per month. sales = baht per seller now. crew = everyone else ({ n, base, oth, kind: team | case | none, rate }).
// extra = other fixed costs of the company, keep = profit the owner wants left, percent of sales.
// Any other sales level keeps each seller's present share of the total.
export function teamBooks(plan, sales, crew, { base, oth, gm, cases, extra = 0, keep = 0 }) {
  const n = sales.length, now = sum(sales, (x) => x), w = sales.map((x) => (now ? x / now : 1 / n));
  const at = (x) => {
    const fixed = n * (base + oth), com = sum(w, (s) => comm(plan, s * x)), others = sum(crew, (r) => roleCost(r, { team: x * 12 }, cases) / 12), pay = fixed + com + others;
    return { x, fixed, com, others, pay, gross: (x * gm) / 100, left: (x * gm) / 100 - pay - extra };
  };
  const rate = sum(crew, (r) => (r.kind === 'team' ? r.rate : 0)), still = at(0), F = still.fixed + still.others + extra;
  // Sales after which the money left never drops under k percent of sales again. null = the margin is too thin at any sales.
  const need = (k) => staysAbove(teamPlan(plan, w), -1, (gm - rate - k) / 100, F);
  return { now: at(now), at, even: need(0), goal: need(keep), heads: n + sum(crew, (r) => r.n) };
}

// cards = [{ k }]; k has one row per activity and the last row is quotes. Columns: new, returning, current customers.
export function activityPlan(cards, { win, deal, repeat }) {
  const rows = (cards[0]?.k || []).map((_, i) => [0, 1, 2].map((t) => sum(cards, (c) => c.k[i][t]))), quotes = rows.at(-1) || [0, 0, 0];
  const orders = quotes.map((q) => (q * win) / 100), sales = sum(orders, (x) => x) * deal + repeat;
  return { rows, orders, sales, quotesFor: (target) => (target <= sales ? 0 : win > 0 && deal > 0 ? Math.ceil((target - sales) / ((win / 100) * deal) - 1e-9) : null) };
}

// Numbers saved by the older page: steps were in baht, and there were no other positions. Never add a position the visitor did not type.
export function upgrade(v) {
  const goal = v.goal > 0 ? v.goal : 1e6;
  return { ...v, goal: v.goal ?? goal, crew: Array.isArray(v.crew) ? v.crew : [], tiers: v.tiers.map((t) => (t.pct === undefined ? { pct: (t.from / goal) * 100, rate: t.rate } : t)) };
}
