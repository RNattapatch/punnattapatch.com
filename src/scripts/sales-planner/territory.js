// Pure formulas for the territory page. Provinces are indexes into src/data/sales-territory.json; km is its road table.
// a = { fixed, rate, hotel, days, hours, meet, speed, near, trip }: baht per seller, baht per km, baht per night, days a month,
// hours a day, minutes per visit, km per hour, km between customers, longest trip in days.
import { comm, pieceAt, staysAbove } from './calc.js';
const sum = (l, f) => l.reduce((s, x) => s + f(x), 0), visits = (l) => sum(l, (x) => x.v);
export function loopKm(list, base, km) { let s = 0, at = base; for (const i of list) { s += km[at][i]; at = i; } return s + km[at][base]; }
// Round trip: nearest province first, then swap legs until it stops getting shorter.
export function tour(list, base, km) {
  const left = [...list]; let out = [], at = base;
  while (left.length) { left.sort((a, b) => km[at][a] - km[at][b]); at = left.shift(); out.push(at); }
  for (let better = true; better;) {
    better = false;
    for (let i = 0; i < out.length - 1; i++) for (let j = i + 1; j < out.length; j++) {
      const t = [...out.slice(0, i), ...out.slice(i, j + 1).reverse(), ...out.slice(j + 1)];
      if (loopKm(t, base, km) < loopKm(out, base, km) - 1e-6) { out = t; better = true; }
    }
  }
  return out;
}
// Splits an ordered list into n runs with about the same number of visits. snap lets a cut move to a province border.
export function cut(stops, n, snap) {
  const V = visits(stops), edges = [], marks = [0]; let c = 0;
  for (const x of stops) edges.push(c += x.v);
  for (let j = 1; j < n; j++) {
    const t = Math.round((V * j) / n), e = edges.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a), 0), last = marks[j - 1];
    marks.push(Math.max(last, Math.abs(e - t) <= (snap * V) / n && e > last && e < V ? e : t));
  }
  marks.push(V);
  return marks.slice(1).map((hi, j) => {
    const part = []; let at = 0;
    for (const x of stops) { const v = Math.min(hi, at + x.v) - Math.max(marks[j], at); if (v > 0) part.push({ i: x.i, v }); at += x.v; }
    return part;
  });
}
// One seller's month. A province that leaves time for 2 visits after the drive is a day trip, the rest become overnight trips.
export function runRep(stops, base, km, a) {
  const per = a.meet / 60 + a.near / a.speed, daily = (i) => Math.floor((a.hours - (2 * km[base][i]) / a.speed) / per + 1e-9);
  const isNear = (x) => x.i === base || daily(x.i) >= 2, far = stops.filter((x) => !isNear(x));
  let days = 0, dist = visits(stops) * a.near, nights = 0, trips = 0, ok = per <= a.hours;
  for (const x of stops.filter(isNear)) { const d = x.v / Math.max(1, daily(x.i)); days += d; dist += Math.ceil(d - 1e-9) * 2 * km[base][x.i]; } // a part of a day still needs the whole drive
  const length = (d, v) => Math.ceil((d / a.speed + v * per) / a.hours - 1e-9);
  if (far.some((x) => length(2 * km[base][x.i], 1) > a.trip)) ok = false;
  else if (far.length) {
    const seq = tour(far.map((x) => x.i), base, km).map((i) => far.find((x) => x.i === i)), F = visits(far);
    let k = 1, t;
    do t = cut(seq, k, 0).filter((p) => p.length).map((p) => { const d = loopKm(p.map((x) => x.i), base, km); return { d, days: length(d, visits(p)) }; });
    while (t.some((x) => x.days > a.trip) && ++k <= F);
    if (k > F) ok = false;
    else { trips = t.length; for (const x of t) { days += x.days; nights += x.days - 1; dist += x.d; } }
  }
  return { stops, days, km: dist, nights, trips, ok };
}
// Every province gets one visit, the rest follow the weight (factories, companies).
export function visitsOf(list, total, weight) {
  const rest = Math.max(total, list.length) - list.length, w = list.map(weight), W = sum(w, (x) => x), raw = w.map((x) => (rest * x) / W), v = raw.map(Math.floor);
  let left = rest - sum(v, (x) => x);
  raw.map((x, j) => [x - v[j], j]).sort((p, q) => q[0] - p[0]).forEach(([, j]) => { if (left > 0) { v[j]++; left--; } });
  return list.map((i, j) => ({ i, v: v[j] + 1 }));
}
// A zone's commission as one plan of the zone's sales, when seller k sells the share w[k].
export function teamPlan(plan, w) {
  const W = w.filter((s) => s > 0), at = (from, s) => from * s;
  return [...new Set(W.flatMap((s) => plan.map((p) => p.from / s)))].sort((x, y) => x - y).map((from) => ({ from, b: sum(W, (s) => comm(plan, at(from, s))), r: sum(W, (s) => s * pieceAt(plan, at(from, s)).r) }));
}
// zone = { list, visits, reps, local, sell }. local: each seller lives in the province they visit most.
export function costZone(zone, home, km, weight, a) {
  if (!zone.list.length) return null;
  const { reps, sell } = zone, stops = visitsOf(zone.list, Math.max(zone.visits, reps), weight), V = visits(stops), order = tour(zone.list, home, km).map((i) => stops.find((x) => x.i === i));
  const team = cut(order, reps, 0.25).map((part) => {
    const base = zone.local && part.length ? part.reduce((m, x) => (x.v > m.v ? x : m)).i : home;
    return { ...runRep(part, base, km, a), base, sales: (sell * visits(part)) / V };
  });
  const dist = sum(team, (r) => r.km), nights = sum(team, (r) => r.nights), days = Math.max(...team.map((r) => r.days)), reach = team.every((r) => r.ok), fixed = reps * a.fixed, road = dist * a.rate, stay = nights * a.hotel;
  return { team, reps, sell, visits: V, km: dist, nights, days, fixed, road, stay, run: fixed + road + stay, reach, fit: reach && days <= a.days + 1e-9 };
}
// What the company pays for the zone under one commission plan, and the monthly sales that cover it.
export function payZone(z, plan, gm) {
  const com = sum(z.team, (r) => comm(plan, r.sales)), total = z.run + com, w = z.team.map((r) => visits(r.stops) / z.visits);
  return { com, total, left: (z.sell * gm) / 100 - total, even: staysAbove(teamPlan(plan, w), -1, gm / 100, z.run) };
}
