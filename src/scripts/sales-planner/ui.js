// Interface for /free/commission-calculator. One state object, redrawn after every change, kept in localStorage only.
import { flatPlan, stairPlan, pieceAt, comm, staysAbove, teamCost, salesGoal, hirePlan, roleCost, hiringAnswer } from './calc.js';
import { costZone, payZone } from './territory.js';

const $ = (i) => document.getElementById(i), all = (q, e = document) => [...e.querySelectorAll(q)];
const fmt = (n) => Math.round(n).toLocaleString('en-US'), pct = (n) => (+n.toFixed(2)).toString(), p1 = (n) => (+n.toFixed(1)).toString();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (s, max = 1e10) => Math.min(max, Math.max(0, parseFloat(String(s).replace(/[^\d.]/g, '')) || 0));
const LIMIT = { flat: 100, gm: 100, grow: 1000, lost: 100, hand: 100, ramp: 12, days: 31, hours: 14, meet: 240, speed: 120, near: 200, trip: 14, rate: 100 }, ZLIMIT = { reps: 6, visits: 500 }, VIEWS = ['commission', 'headcount', 'territory', 'cost', 'teams', 'guide'], KEY = 'pn_sales_planner_1';
const KIND = { team: 'ยอดที่ทีมดูแล (%)', fresh: 'ยอดลูกค้าใหม่ (%)', old: 'ยอดลูกค้าเก่า (%)', case: 'ลูกค้าที่ส่งต่อ (บาทต่อราย)', none: 'ไม่มี' };
const role = (name, n, base, oth, kind, rate) => ({ name, n, base, oth, kind, rate });
const demo = () => ({
  x: 800000, flat: 3, mode: 'part', base: 35000, oth: 10000, gm: 20,
  tiers: [{ from: 200000, rate: 2 }, { from: 400000, rate: 3 }, { from: 600000, rate: 4 }, { from: 1000000, rate: 5 }],
  team: [{ name: 'เซลล์ 1', sales: 1200000 }, { name: 'เซลล์ 2', sales: 800000 }, { name: 'เซลล์ 3', sales: 450000 }],
  home: 'กรุงเทพมหานคร', misc: 2000, rate: 4, hotel: 700, days: 20, hours: 8, meet: 60, speed: 60, near: 15, trip: 5, tz: 0,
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
let S = demo(), F, T, xmax = 1.5e6, view = 'commission', out = {}, geo;

const nb = (s) => `<span class="nb">${s}</span>`; // Thai wraps mid phrase without this
const cell = (label, inner, cls = '') => `<td data-l="${label}"${cls ? ` class="${cls}"` : ''}>${inner}</td>`;
const input = (id, attrs, value, label, mode = 'numeric') => `<input id="${id}" ${attrs}${mode === 'text' ? ' maxlength="40"' : ' data-n'} inputmode="${mode}" autocomplete="off" enterkeyhint="done" value="${value}" aria-label="${label}">`;
const dl = (rows) => rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
const seg = (parts) => parts.filter((p) => p[0] > 0).map(([w, c]) => `<i class="${c}" style="flex:${w} 0 0"></i>`).join('');

// ---- rows the visitor can add or remove ----
function tierRows() {
  $('tiers').innerHTML = S.tiers.map((t, i) => `<div class="sp-tier">${input(`tf${i}`, `data-t="${i}" data-k="from"`, fmt(t.from), `ขั้นที่ ${i + 1} ยอดตั้งแต่`)}${input(`tr${i}`, `data-t="${i}" data-k="rate"`, pct(t.rate), `ขั้นที่ ${i + 1} อัตราเปอร์เซ็นต์`, 'decimal')}<button type="button" class="sp-x" data-delt="${i}" aria-label="ลบขั้นที่ ${i + 1}">ลบ</button></div>`).join('');
}
function teamRows() {
  $('team').tBodies[0].innerHTML = S.team.map((p, i) => `<tr>${cell('เซลล์', input(`p${i}`, `data-p="${i}" data-k="name"`, esc(p.name), `ชื่อเซลล์คนที่ ${i + 1}`, 'text'))}${cell('ยอดขายต่อเดือน (บาท)', input(`s${i}`, `data-p="${i}" data-k="sales"`, fmt(p.sales), `ยอดขายต่อเดือนของเซลล์คนที่ ${i + 1}`))}${cell('ค่าคอม Flat rate', '', 'num')}${cell('ค่าคอมขั้นบันได', '', 'num')}<td><button type="button" class="sp-x" data-delp="${i}" aria-label="ลบเซลล์คนที่ ${i + 1}"${S.team.length < 2 ? ' disabled' : ''}>ลบ</button></td></tr>`).join('');
}
function roleRows() {
  $('roles').tBodies[0].innerHTML = S.lays[S.li].rows.map((x, i) => {
    const f = (k, l, v, m) => cell(l, input(`r${i}${k}`, `data-r="${i}" data-k="${k}"`, v, `${l} แถวที่ ${i + 1}`, m));
    return `<tr>${f('name', 'ตำแหน่ง', esc(x.name), 'text')}${f('n', 'จำนวนคน', x.n)}${f('base', 'เงินเดือน', fmt(x.base))}${f('oth', 'ค่าใช้จ่ายอื่น', fmt(x.oth))}${cell('จ่ายตามผลงานจาก', `<select id="r${i}kind" data-r="${i}" data-k="kind" aria-label="จ่ายตามผลงานจาก แถวที่ ${i + 1}">${Object.entries(KIND).map(([k, t]) => `<option value="${k}"${k === x.kind ? ' selected' : ''}>${t}</option>`).join('')}</select>`)}${f('rate', 'อัตรา', pct(x.rate), 'decimal')}${cell('ต้นทุนต่อปี', '', 'num')}</tr>`;
  }).join('');
}
function layRows() {
  $('lay').innerHTML = `<legend class="sr-only">แบบทีมขาย</legend>${S.lays.map((L, i) => `<label><input type="radio" name="li" value="${i}"${i === S.li ? ' checked' : ''}><span><b>${esc(L.name)}</b><small>${esc(L.how)}</small></span><span class="sp-hbar" aria-hidden="true"></span><span class="v"></span></label>`).join('')}`;
}
function fill(skip) {
  all('[data-s]').forEach((e) => { if (e !== skip) e.value = e.inputMode === 'decimal' ? pct(S[e.dataset.s]) : fmt(S[e.dataset.s]); });
  all('[name=mode],[name=pp],[name=pp2]').forEach((e) => { e.checked = S[e.name === 'pp2' ? 'pp' : e.name] === e.value; });
  if (G) $('z-home').value = P[home()].name;
}
function rows() { tierRows(); teamRows(); layRows(); roleRows(); if (G) { zoneRows(); provRows(); } fill(); scale(); calc(); }

// ---- results ----
function commission() {
  const a = comm(F, S.x), b = comm(T, S.x), d = Math.round(b - a), cur = pieceAt(T, S.x);
  const steps = S.mode === 'all'
    ? cur.r > 0 ? [[`${fmt(S.x)} × ${pct(cur.r * 100)}%`, b]] : []
    : T.map((p, i) => { const end = Math.min(S.x, T[i + 1]?.from ?? Infinity); return end > p.from && p.r > 0 ? [`${p.from ? `${fmt(p.from)} ถึง ` : ''}${fmt(end)} × ${pct(p.r * 100)}%`, (end - p.from) * p.r] : null; }).filter(Boolean);
  const slip = (id, name, c, lines, com) => {
    $(id).innerHTML = `<h2 class="key ${c}">${name}</h2><dl class="sp-dl">${dl([['เงินเดือน', fmt(S.base)], ...lines.map(([k, v]) => [k, fmt(v)])])}</dl><dl class="sp-net">${dl([['ค่าคอม', fmt(com)], ['เซลล์รับรวม', `${fmt(S.base + com)} <small>บาท</small>`]])}</dl>`;
  };
  slip('slip-flat', 'Flat rate', 'flat', [[`${fmt(S.x)} × ${pct(S.flat)}%`, a]], a);
  slip('slip-stair', 'ขั้นบันได', 'stair', steps.length ? steps : [['ยอดยังไม่ถึงขั้นแรก', 0]], b);
  $('xr').value = S.x;
  $('diff').innerHTML = `${nb(`ที่ยอด ${fmt(S.x)} บาท`)} ${nb(d === 0 ? 'ทั้งสองแบบจ่ายเท่ากัน' : `ขั้นบันไดจ่าย${d > 0 ? 'มากกว่า' : 'น้อยกว่า'} ${fmt(Math.abs(d))} บาท`)}`;
  const cr = staysAbove(T, 1, -S.flat / 100, 0);
  $('cross').innerHTML = cr === null ? 'เมื่อยอดสูงขึ้น Flat rate จะจ่ายมากกว่าขั้นบันได' : cr === 0 ? 'ขั้นบันไดจ่ายไม่น้อยกว่า Flat rate ทุกระดับยอด' : `${nb('ขั้นบันไดจะจ่ายไม่น้อยกว่า Flat rate')} ${nb(`เมื่อยอดตั้งแต่ ${fmt(cr)} บาทขึ้นไป`)}`;
  const k = T.findIndex((p, i) => i > 1 && p.from > 0), q = T[k];
  $('jump').hidden = !(S.mode === 'all' && q);
  if (q) $('jump').textContent = `ระวังค่าคอมกระโดดตรงรอยต่อ พอยอดแตะ ${fmt(q.from)} บาท ค่าคอมจะเปลี่ยนจาก ${fmt(T[k - 1].r * q.from)} เป็น ${fmt(q.b)} บาททันที เซลล์จึงอาจดึงดีลข้ามเดือน`;
  out.commission = `Flat ${fmt(a)} บาท ขั้นบันได ${fmt(b)} บาท`;
}
const SEAT = '<svg viewBox="0 0 64 72" aria-hidden="true"><path class="ch bk" d="M19 48V29a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v19"/><path class="ch" d="M14 48h36M32 48v12M20 67l12-7 12 7"/><g class="who"><circle cx="32" cy="13" r="8"/><path d="M18 45V37a12 12 0 0 1 12-12h4a12 12 0 0 1 12 12v8Z"/></g></svg>';
function headcount() {
  const g = salesGoal(S), P = S.pp === 'flat' ? F : T, { need, gain, loss } = hiringAnswer(P, g, S), money = (v) => (v < 0 ? `ขาด ${fmt(-v)}` : `เหลือ ${fmt(v)}`);
  const n = Math.min(300, S.pick || need || 1), from = Math.max(1, Math.min(n, need || 1) - 3), R = Array.from({ length: Math.min(12, Math.max(6, n - from + 1)) }, (_, i) => hirePlan(P, from + i, g.team, S)), me = R.find((x) => x.n === n) || hirePlan(P, n, g.team, S), gp = (g.fresh * S.gm) / 100, max = Math.max(...R.map((x) => x.cost), gp, 1);
  const status = (x) => (need === null ? 'ใส่ยอดต่อคนก่อน' : x.n < need ? 'เป้าสูงเกินกำลัง' : gain(x.n) < 0 ? 'ต้นทุนเกินกำไร' : x.n === need ? 'พอดีกับเป้า' : 'มีกำลังเหลือ');
  all('[data-pp=flat]').forEach((e) => { e.textContent = `Flat rate ${pct(S.flat)}%`; });
  all('[data-pp=stair]').forEach((e) => { e.textContent = S.tiers.length ? `ขั้นบันได ${pct(Math.min(...S.tiers.map((t) => t.rate)))} ถึง ${pct(Math.max(...S.tiers.map((t) => t.rate)))}%` : 'ขั้นบันได (ยังไม่มีขั้น)'; });
  let say, more = '';
  if (need === null) say = 'ใส่ยอดที่เซลล์ 1 คนทำได้ก่อน แล้วจะเห็นจำนวนคนที่พอดี';
  else if (g.team <= 0) say = 'เป้านี้ยังไม่มียอดให้เซลล์ใหม่รับผิดชอบ จึงยังไม่ต้องรับคนเพิ่ม';
  else if (gain(need) < 0) { say = `เป้านี้ต้องใช้เซลล์ ${fmt(need)} คน แต่ยังไม่คุ้ม`; more = `กำไรจากยอดใหม่ยังไม่พอจ่ายค่าทีม ขาดอีกปีละ ${fmt(-gain(need))} บาท`; }
  else { say = `รับเซลล์ ${fmt(need)} คนพอดีกับเป้า${loss === null ? '' : loss === need + 1 ? ` แต่คนที่ ${fmt(loss)} ยังไม่คุ้ม` : ` แต่ถ้ารับถึง ${fmt(loss)} คนจะไม่คุ้ม`}`; more = `ตั้งเป้าคนละ ${fmt(hirePlan(P, need, g.team, S).goal)} บาทต่อเดือนหลังพ้นช่วงเริ่มงาน แล้วกำไรจากยอดใหม่จะเหลือปีละ ${fmt(gain(need))} บาทหลังจ่ายค่าทีม`; }
  // The seller's own output is the shakiest number typed in, so always show the weaker case next to the answer.
  const low = hiringAnswer(P, g, { ...S, cap: S.cap * 0.8 });
  $('risk').hidden = need === null || g.team <= 0;
  if (!$('risk').hidden) $('risk').textContent = `ถ้าเซลล์ทำได้จริงแค่ ${fmt(S.cap * 0.8)} บาทต่อเดือน หรือน้อยกว่าที่คุณใส่ไว้ 20% ${low.need === need ? `ก็ยังใช้ ${fmt(need)} คนเท่าเดิม` : `จะต้องใช้ ${fmt(low.need)} คน และกำไรจากยอดใหม่จะ${low.gain(low.need) < 0 ? 'ขาด' : 'เหลือ'}ปีละ ${fmt(Math.abs(low.gain(low.need)))} บาท`}`;
  $('advice').innerHTML = say.split(' แต่').map((t, i) => nb(i ? `แต่${t}` : t)).join(' '); $('advice2').textContent = more; $('advice2').hidden = !more; out.headcount = say;
  $('seats').innerHTML = `<legend>แตะเก้าอี้เพื่อลองรับเซลล์</legend>${R.map((x) => `<label class="${x.n <= n ? 'in' : ''}${gain(x.n) < 0 && x.n >= need ? ' bad' : ''}"><input type="radio" name="pick" value="${x.n}"${x.n === n ? ' checked' : ''}>${SEAT}<b>${x.n} คน</b><span>${x.n < need ? 'เป้าเกินกำลัง' : money(gain(x.n))}</span></label>`).join('')}`;
  $('d1').textContent = `เมื่อรับเซลล์ ${fmt(n)} คน`;
  // Same goal, more people: say what the extra seat costs instead of leaving the visitor to compare rows.
  const v = need !== null && g.team > 0 && n !== need, diff = Math.abs(gain(n) - gain(need));
  $('versus').hidden = !v;
  if (v) $('versus').textContent = n < need ? `ถ้ารับแค่ ${fmt(n)} คน เซลล์ต้องขายคนละ ${fmt(me.goal)} บาทต่อเดือน แต่คุณใส่ไว้ว่าทำได้จริง ${fmt(S.cap)} บาท ทีมจึงน่าจะไปไม่ถึงเป้า` : `ถ้ารับ ${fmt(n)} คน กำไรจะน้อยลงปีละ ${fmt(diff)} บาทเมื่อเทียบกับ ${fmt(need)} คน เพราะเป้ายังเท่าเดิม แต่บริษัทจ่ายเงินเดือนเพิ่ม`;
  $('dl1').innerHTML = dl([['เป้าต่อคนต่อเดือน', fmt(me.goal)], ['รายได้เซลล์ต่อเดือนเมื่อถึงเป้า', fmt(me.income)], ['เงินเดือนและค่าใช้จ่ายต่อปี', fmt(me.fixed)], ['ค่าคอมต่อปี', fmt(me.com)], ['ต้นทุนรวมเฉลี่ยต่อเดือน', fmt(me.cost / 12)], ['ต้นทุนเทียบยอดขายทั้งบริษัท', `${p1(g.target ? (me.cost / g.target) * 100 : 0)}%`]]);
  $('hire').tBodies[0].innerHTML = R.map((x) => `<tr${x.n === n ? ' class="on"' : ''}>${cell('จำนวนเซลล์', `<b>${x.n} คน</b>`)}${cell('เป้าต่อคนต่อเดือน', fmt(x.goal), 'num')}${cell('ต้นทุนทีมต่อปี', fmt(x.cost), 'num')}${cell('เทียบยอดที่ทีมทำ', `${p1(x.pct)}%`, 'num')}${cell('กำไรจากยอดใหม่ที่เหลือ', money(gain(x.n)), gain(x.n) < 0 ? 'num loss' : 'num')}${cell('ผล', status(x))}</tr>`).join('');
  // Cost bars against one line, the gross profit new sales bring in. Only the part past the line is red.
  const bad = R.filter((x) => gain(x.n) < 0), at = (gp / max) * 100;
  $('be-title').textContent = !bad.length ? 'ทุกจำนวนในกราฟมีต้นทุนไม่เกินกำไรจากยอดใหม่' : bad.length === R.length ? 'ทุกจำนวนในกราฟมีต้นทุนเกินกำไรจากยอดใหม่' : bad[0].n + bad.length - 1 === R.at(-1).n ? `ทีมตั้งแต่ ${bad[0].n} คนขึ้นไปมีต้นทุนเกินกำไรจากยอดใหม่` : 'บางจำนวนมีต้นทุนเกินกำไรจากยอดใหม่';
  $('be').innerHTML = `<div class="lb"><span class="${at > 50 ? 'r' : ''}" style="--at:${at}%">${nb('กำไรจากยอดใหม่')} ${nb(fmt(gp))}</span></div>${R.map((x) => `<div class="rw${x.n === n ? ' on' : ''}"><b>${x.n} คน</b><div class="tr" style="--at:${at}%" aria-hidden="true"><i style="width:${(Math.min(x.cost, gp) / max) * 100}%"></i><i class="over" style="width:${(Math.max(0, x.cost - gp) / max) * 100}%"></i></div><span>${fmt(x.cost)}${x.n < need ? '<small>เป้าเกินกำลัง</small>' : gain(x.n) < 0 ? `<small class="loss">เกิน ${fmt(-gain(x.n))}</small>` : ''}</span></div>`).join('')}`;
  const parts = [['ลูกค้าเก่าที่บริษัทดูแลเอง', g.own, 'base'], ['ลูกค้าเก่าที่โอนให้เซลล์', g.old, 'oth'], ['ยอดใหม่ที่ต้องหาเพิ่ม', g.fresh, 'navy']], up = g.target - S.cur;
  $('target').textContent = fmt(g.target);
  $('split').innerHTML = seg(parts.map((p) => [p[1] / (g.target || 1), p[2]]));
  $('splitl').innerHTML = dl([...parts.map((p) => [`<span class="key ${p[2]}">${p[0]}</span>`, `${fmt(p[1])} <small>${p1(g.target ? (p[1] / g.target) * 100 : 0)}%</small>`]), ['<b>ยอดที่ทีมขายต้องรับผิดชอบ</b>', fmt(g.team)]]);
  const extra = g.fresh > up + 1;
  $('gap').innerHTML = extra && up > 0 ? `${nb(`บริษัทอยากโต ${fmt(up)} บาท`)} ${nb(`แต่ต้องหายอดใหม่ ${fmt(g.fresh)} บาท`)}` : `ทีมต้องหายอดใหม่ ${fmt(g.fresh)} บาทต่อปี`;
  $('gap2').textContent = extra ? `ส่วนต่าง ${fmt(g.fresh - up)} บาทคือยอดที่ต้องหามาทดแทนลูกค้าเก่าที่คาดว่าจะหายไป` : `คิดเป็นเดือนละ ${fmt(g.fresh / 12)} บาท`;
  return g;
}
function cost() {
  const fixed = S.base + S.oth, sales = S.team.map((p) => p.sales), A = teamCost(F, sales, fixed, S.gm), B = teamCost(T, sales, fixed, S.gm), n = S.team.length;
  [...$('team').tBodies[0].rows].forEach((r, i) => { r.cells[2].textContent = fmt(A.each[i]); r.cells[3].textContent = fmt(B.each[i]); });
  $('sum').innerHTML = `${cell('รวม', `<b>รวม ${n} คน</b>`)}${cell('ยอดขายต่อเดือน (บาท)', fmt(A.sales), 'sum')}${cell('ค่าคอม Flat rate', fmt(A.com), 'num')}${cell('ค่าคอมขั้นบันได', fmt(B.com), 'num')}<td></td>`;
  const g = Math.round(A.pay - B.pay), max = Math.max(A.pay, B.pay, 1);
  $('verdict').textContent = g === 0 ? `บริษัทจ่ายทีมขายเดือนละ ${fmt(A.pay)} บาทเท่ากันทั้ง 2 แบบ` : `ขั้นบันไดทำให้บริษัทจ่าย${g > 0 ? 'น้อยลง' : 'มากขึ้น'}เดือนละ ${fmt(Math.abs(g))} บาท`;
  // The company's saving is the sellers' loss, so never show one without the other.
  $('verdict2').textContent = g === 0 ? '' : `บริษัทจ่าย${g > 0 ? 'ลดลง' : 'เพิ่มขึ้น'} ${p1((Math.abs(g) / A.pay) * 100)}% เมื่อเทียบกับ Flat rate แต่ค่าคอมรวมของเซลล์ทั้งทีมก็${g > 0 ? 'ลดลง' : 'เพิ่มขึ้น'}จาก ${fmt(A.com)} เป็น ${fmt(B.com)} บาทเช่นกัน`;
  const card = (name, c, R) => `<div><h3 class="key ${c}">${name}</h3><p class="sp-big">${fmt(R.pay)} <small>บาทต่อเดือน</small></p><div class="sp-hbar" aria-hidden="true">${seg([[(S.base * n) / max, 'base'], [(S.oth * n) / max, 'oth'], [R.com / max, c], [1 - R.pay / max, '']])}</div><dl class="sp-dl">${dl([['<span class="key base">เงินเดือน</span>', fmt(S.base * n)], ['<span class="key oth">ค่าเดินทางและอื่นๆ</span>', fmt(S.oth * n)], [`<span class="key ${c}">ค่าคอม</span>`, fmt(R.com)], ['เทียบยอดขาย', R.sales ? `${p1((R.pay / R.sales) * 100)}%` : 'ยังไม่มียอด'], ['บริษัทจ่ายต่อปี', fmt(R.pay * 12)], ['กำไรขั้นต้นหลังจ่ายทีม', R.left < 0 ? `ขาดทุน ${fmt(-R.left)}` : fmt(R.left)], ['ยอดต่อคนที่เริ่มคุ้มค่าจ้าง', R.even === null ? 'ค่าคอมกินกำไรหมด' : fmt(Math.ceil(R.even))]])}</dl></div>`;
  $('cost').innerHTML = card('Flat rate', 'flat', A) + card('ขั้นบันได', 'stair', B);
  $('addp').disabled = n >= 50; $('addt').disabled = S.tiers.length >= 8;
  Object.assign(out, { A, B, cost: `Flat ${fmt(A.pay)} บาท ขั้นบันได ${fmt(B.pay)} บาท` });
}
function teams(g) {
  const C = S.lays.map((L) => ({ cost: L.rows.reduce((a, x) => a + roleCost(x, g, S.cases), 0), heads: L.rows.reduce((a, x) => a + x.n, 0) })), top = Math.max(...C.map((x) => x.cost), 1), me = C[S.li];
  all('label', $('lay')).forEach((e, i) => {
    e.querySelector('.sp-hbar').innerHTML = seg([[C[i].cost / top, i === S.li ? 'navy' : 'base'], [1 - C[i].cost / top, '']]);
    e.querySelector('.v').innerHTML = `<b>${fmt(C[i].cost)} บาทต่อปี</b><small>ทีม ${C[i].heads} คน ใช้ ${p1(g.team ? (C[i].cost / g.team) * 100 : 0)}% ของยอด</small>`;
  });
  $('layt').textContent = out.teams = `${S.lays[S.li].name} ใช้ต้นทุนปีละ ${fmt(me.cost)} บาท`;
  const least = Math.min(...C.map((x) => x.cost));
  $('layd').textContent = me.cost > least ? `แบบนี้ใช้เงินมากกว่าแบบที่ต้นทุนต่ำสุดปีละ ${fmt(me.cost - least)} บาท` : 'แบบนี้ต้นทุนต่ำสุดในบรรดาแบบที่เทียบ แต่ต้นทุนต่ำไม่ได้แปลว่าเหมาะกับลูกค้าของคุณที่สุด';
  [...$('roles').tBodies[0].rows].forEach((r, i) => { r.cells[6].textContent = fmt(roleCost(S.lays[S.li].rows[i], g, S.cases)); });
  $('addr').disabled = S.lays[S.li].rows.length >= 8;
}
// ---- territory: which seller drives where, and what the month costs ----
const HUE = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#c23a3a'], DARK = [1, 2, 3, 4]; // DARK: hues that need dark text
const AREA = { all: [-8, -8, 558, 1016], bkk: [49, 318, 270, 230], n: [-6, -6, 303, 406], ne: [222, 134, 326, 307], e: [197, 402, 175, 210], s: [26, 528, 290, 478] };
const FLOOR = { days: 1, hours: 4, meet: 10, speed: 20, trip: 1 }, letter = (i) => String.fromCharCode(65 + i), sign = (v) => (v < 0 ? `ลด ${p1(-v)}%` : `เพิ่ม ${p1(v)}%`);
const zoneName = (i) => `เขต ${i + 1} ${esc(S.zones[i].name)}`, minus = (v) => (v < -0.5 ? `ขาด ${fmt(-v)}` : fmt(v));
let G, P, seen1 = null;
async function loadMap() {
  if (G) return;
  try { G = (await import('../../data/sales-territory.json')).default; } catch { $('maperr').hidden = false; return; }
  $('maperr').hidden = true; P = G.provinces;
  P.forEach((p) => { p.biz_pct = (p.biz_now / p.biz_prev - 1) * 100; p.mfg_pct = (p.mfg_now / p.mfg_prev - 1) * 100; });
  $('z-home').innerHTML = P.map((p) => `<option>${p.name}</option>`).join('');
  $('map').innerHTML = `<g>${P.map((p, i) => `<path d="${p.d}" data-i="${i}"/>`).join('')}</g><g class="tx"></g>`;
  zoneRows(); fill(); calc();
}
const home = () => Math.max(0, P.findIndex((p) => p.name === S.home));
function zoneRows() {
  const f = (i, k, l, v) => `<label class="sp-field" for="z${i}${k}"><span>${l}</span>${input(`z${i}${k}`, `data-z="${i}" data-k="${k}"`, fmt(v), `${l} เขต ${i + 1}`)}</label>`;
  $('zones').innerHTML = S.zones.map((z, i) => `<article class="sp-zone" style="--c:${HUE[i]};--on:${DARK.includes(i) ? '#1e1b16' : '#fff'}"><div class="top"><b class="chip">${i + 1}</b>${input(`z${i}name`, `data-z="${i}" data-k="name"`, esc(z.name), `ชื่อเขต ${i + 1}`, 'text')}<button type="button" class="sp-btn" data-pickz="${i}"></button><button type="button" class="sp-x" data-delz="${i}" aria-label="ลบเขต ${i + 1}"${S.zones.length < 2 ? ' disabled' : ''}>ลบ</button></div><div class="sp-grid">${f(i, 'reps', 'เซลล์ (คน)', z.reps)}${f(i, 'visits', 'เข้าพบต่อเดือน (ครั้ง)', z.visits)}${f(i, 'sell', 'เป้าขายต่อเดือน (บาท)', z.sell)}<label class="sp-field" for="z${i}local"><span>เซลล์เริ่มวิ่งจาก</span><select id="z${i}local" data-z="${i}" data-k="local"><option value="">บริษัท</option><option value="1"${z.local ? ' selected' : ''}>บ้านในพื้นที่</option></select></label></div><div class="res"></div></article>`).join('');
  $('addz').disabled = S.zones.length >= HUE.length;
}
function provRows() {
  if (!G || !$('provmore').open) return;
  const h = home(), key = $('z-sort').value, val = (i) => (key === 'km' ? -G.km[h][i] : key === 'estates' ? P[i].estates.length : P[i][key]);
  $('provs').tBodies[0].innerHTML = P.map((_, i) => i).sort((a, b) => val(b) - val(a)).map((i) => {
    const p = P[i], z = S.of[p.name], ch = (v) => cell('เทียบปีก่อน', sign(v), v < 0 ? 'num loss' : 'num');
    return `<tr>${cell('จังหวัด', `<b>${p.name}</b>`)}${cell('เขต', `<select id="pz${i}" data-prov="${p.name}" aria-label="เขตของ${p.name}"><option value="">ไม่มีเขต</option>${S.zones.map((x, j) => `<option value="${j}"${j === z ? ' selected' : ''}>${j + 1} ${esc(x.name)}</option>`).join('')}</select>`)}${cell('โรงงาน', fmt(p.factories), 'num')}${cell('นิคม', p.estates.length, 'num')}${cell('ธุรกิจ', fmt(p.biz_now), 'num')}${ch(p.biz_pct)}${cell('ภาคการผลิต', fmt(p.mfg_now), 'num')}${ch(p.mfg_pct)}${cell('ห่างจากบริษัท', `${fmt(G.km[h][i])} กม.`, 'num')}</tr>`;
  }).join('');
}
function assign(name, z) { if (z === undefined) delete S.of[name]; else S.of[name] = z; provRows(); calc(); }
function showProv(i) {
  if (i === null) { $('prov').innerHTML = '<p class="sp-note">แตะหรือชี้ที่จังหวัด แล้วจะเห็นจำนวนโรงงาน ธุรกิจ และรายชื่อนิคม</p>'; return; }
  const p = P[i], z = S.of[p.name]; seen1 = i;
  $('prov').innerHTML = `<h3>${p.name} <small>${z === undefined ? 'ยังไม่มีเขต' : zoneName(z)}</small></h3><dl class="sp-dl">${dl([['โรงงาน', `${fmt(p.factories)} แห่ง`], ['ธุรกิจ', `${fmt(p.biz_now)} ราย <small>${sign(p.biz_pct)}</small>`], ['ภาคการผลิต', `${fmt(p.mfg_now)} ราย <small>${sign(p.mfg_pct)}</small>`], ['ภาคการค้า', `${fmt(p.trade_now)} ราย`], ['ห่างจากบริษัท', `${fmt(G.km[home()][i])} กม.`]])}</dl>${p.estates.length ? `<p><b>นิคม ${p.estates.length} แห่ง</b> ${esc(p.estates.join(', '))}</p>` : '<p>ไม่มีนิคมในรายชื่อของ กนอ.</p>'}${p.sez ? `<p class="sp-note">บางพื้นที่ของจังหวัดอยู่ใน ${esc(p.sez)}</p>` : ''}`;
}
function drawMap(Z) {
  const by = $('z-color').value, v = AREA[$('z-area').value], svg = $('map'), scale = svg.clientWidth / v[2], heat = by !== 'zone', val = (p) => (by === 'estates' ? p.estates.length : p[by]), top = heat ? Math.sqrt(Math.max(...P.map(val))) : 1;
  const who = (i, z) => Z[z]?.team.flatMap((r, k) => (r.stops.some((x) => x.i === i) ? [k] : [])) || [];
  const color = (p, i) => {
    const z = S.of[p.name], mix = (c, k) => `color-mix(in srgb, ${c} ${Math.round(k)}%, #fff)`;
    if (by.endsWith('_pct')) return mix(val(p) < 0 ? '#a12620' : '#1f7a4d', 8 + Math.min(1, Math.abs(val(p)) / 6) * 80);
    if (heat) return val(p) ? mix('#1f5fa8', 6 + (Math.sqrt(val(p)) / top) * 88) : '#fff';
    return z === undefined ? '#fff' : mix(HUE[z], Math.max(40, 100 - (who(i, z)[0] || 0) * 25));
  };
  svg.setAttribute('viewBox', v.join(' ')); svg.classList.toggle('heat', heat);
  all('path', svg).forEach((e, i) => { e.style.fill = color(P[i], i); e.classList.toggle('on', S.of[P[i].name] === S.tz); });
  svg.lastElementChild.innerHTML = P.map((p, i) => {
    const z = S.of[p.name], n = val(p), t = heat ? (by.endsWith('_pct') ? `${n > 0 ? '+' : ''}${p1(n)}%` : n ? fmt(n) : '') : z === undefined ? '' : `${z + 1}${S.zones[z].reps > 1 ? who(i, z).map(letter).join('') : ''}`;
    return t && p.r * scale >= 4 + t.length * 3 ? `<text x="${p.x}" y="${p.y}" font-size="${13 / scale}" style="stroke-width:${3 / scale}">${t}</text>` : '';
  }).join('');
  $('maphelp').textContent = !heat ? `แตะจังหวัดเพื่อเพิ่มเข้าเขต ${S.tz + 1} ${S.zones[S.tz].name} แล้วแตะซ้ำเพื่อเอาออก` : by.endsWith('_pct') ? 'สีเขียวคือเพิ่มขึ้นจากปี 2567 ส่วนสีแดงคือลดลง ถ้าอยากแบ่งเขตให้เปลี่ยนสีกลับเป็นเขตของเซลล์' : 'สีเข้มคือมีจำนวนมาก ถ้าอยากแบ่งเขตให้เปลี่ยนสีกลับเป็นเขตของเซลล์';
}
const legs = (z, com) => [[z.fixed, 'base'], [z.road, 'navy'], [z.stay, 'hotel'], [com, 'stair']];
function territory() {
  if (!G || view !== 'territory') return;
  const a = { fixed: S.base + S.misc, ...Object.fromEntries(['rate', 'hotel', 'near', 'days', 'hours', 'meet', 'speed', 'trip'].map((k) => [k, Math.max(FLOOR[k] || 0, S[k])])) }, h = home(), weight = (i) => P[i][$('z-by').value], plan = S.pp === 'flat' ? F : T;
  const lists = S.zones.map((_, z) => P.flatMap((p, i) => (S.of[p.name] === z ? [i] : [])));
  const run = (i, more) => costZone({ list: lists[i], visits: S.zones[i].visits, reps: Math.max(1, S.zones[i].reps), local: S.zones[i].local, sell: S.zones[i].sell, ...more }, h, G.km, weight, a);
  const Z = S.zones.map((_, i) => run(i)), pay = Z.map((z) => z && payZone(z, plan, S.gm)), used = Z.map((z, i) => i).filter((i) => Z[i]), tot = (f) => used.reduce((s, i) => s + f(Z[i], pay[i]), 0), bad = used.filter((i) => !Z[i].reach), slow = used.filter((i) => Z[i].reach && !Z[i].fit);
  all('.sp-zone').forEach((e, i) => {
    const z = Z[i], b = e.querySelector('[data-pickz]'); e.classList.toggle('on', i === S.tz); b.textContent = i === S.tz ? 'กำลังเลือก' : 'เลือกเขตนี้'; b.setAttribute('aria-pressed', i === S.tz);
    const sum = (k) => lists[i].reduce((s, j) => s + (k === 'estates' ? P[j].estates.length : P[j][k]), 0);
    e.querySelector('.res').innerHTML = !z ? '<p class="sp-note">เขตนี้ยังไม่มีจังหวัด เลือกเขตนี้แล้วแตะจังหวัดบนแผนที่</p>' : !z.reach ? `<p class="loss">มีจังหวัดที่ไกลเกินกว่าจะไปกลับในทริปเดียว ลองให้เซลล์เริ่มวิ่งจากบ้านในพื้นที่ หรือเพิ่มจำนวนวันที่ค้างได้</p>` : `<dl class="sp-dl">${dl([['วันวิ่งต่อคนต่อเดือน', `<span class="${z.fit ? '' : 'loss'}">${fmt(Math.ceil(z.days - 1e-9))} จาก ${fmt(a.days)} วัน</span>`], ['ระยะทางต่อเดือน', `${fmt(z.km)} กม.`], ['บริษัทจ่ายต่อเดือน', `${fmt(pay[i].total)} บาท`], ['ยอดที่เริ่มคุ้มค่าจ้าง', pay[i].even === null ? 'ค่าคอมกินกำไรหมด' : `${fmt(Math.ceil(pay[i].even))} บาท`]])}</dl>${z.fit ? '' : '<p class="loss">เขตนี้วิ่งไม่ทัน ลองเพิ่มเซลล์ ลดจำนวนครั้ง หรือให้เซลล์เริ่มวิ่งจากบ้านในพื้นที่</p>'}${z.team.map((r, k) => `<p class="rep"><b>เซลล์ ${i + 1}${z.reps > 1 ? letter(k) : ''}</b> ${r.stops.map((x) => `<span class="nb">${P[x.i].name} ${x.v} ครั้ง</span>`).join(' ')}${r.base !== h ? ` <span class="nb">เริ่มจาก${P[r.base].name}</span>` : ''}${r.nights ? ` <span class="nb">ออกต่างจังหวัด ${r.trips} รอบ ค้าง ${r.nights} คืน</span>` : ''}</p>`).join('')}<p class="sp-note">ในเขตนี้มีโรงงาน ${fmt(sum('factories'))} แห่ง นิคม ${sum('estates')} แห่ง และธุรกิจ ${fmt(sum('biz_now'))} ราย</p>`;
  });
  drawMap(Z); showProv(seen1);
  const reps = tot((z) => z.reps), total = tot((_, p) => p.total), com = tot((_, p) => p.com), road = tot((z) => z.road), stay = tot((z) => z.stay), sell = tot((z) => z.sell), left = tot((_, p) => p.left), names = (l) => l.map((i, k) => `${k && k === l.length - 1 ? 'และ' : ''}เขต ${i + 1}`).join(' ');
  $('tsay').innerHTML = !used.length ? 'เลือกจังหวัดให้เขตแรกก่อน แล้วจะเห็นค่าใช้จ่ายของทีม' : bad.length ? `${names(bad)} ไกลเกินไป จึงยังคิดค่าใช้จ่ายรวมไม่ได้` : `${nb(`แบ่ง ${used.length} เขต ใช้เซลล์ ${fmt(reps)} คน`)} ${nb(`บริษัทจ่ายเดือนละ ${fmt(total)} บาท`)}`;
  const ready = used.length > 0 && !bad.length;
  $('tsay2').textContent = !ready ? '' : `${slow.length ? `แต่${names(slow)} ยังวิ่งไม่ทันตามจำนวนครั้งที่ตั้งไว้ ` : ''}ถ้าทุกเขตขายได้ตามเป้ารวม ${fmt(sell)} บาท บริษัทจะ${left < 0 ? 'ขาดทุน' : 'เหลือกำไรขั้นต้น'}เดือนละ ${fmt(Math.abs(left))} บาทหลังจ่ายทีมขาย`;
  for (const id of ['tsplit', 'tdl', 'tpay']) $(id).hidden = !ready;
  $('useteam').disabled = !ready; out.zones = ready ? { Z, used, oth: S.misc + (road + stay) / reps } : null;
  out.territory = ready ? `บริษัทจ่ายเดือนละ ${fmt(total)} บาท` : '';
  if (ready) {
    $('tsplit').innerHTML = seg(legs({ fixed: reps * a.fixed, road, stay }, com));
    $('tdl').innerHTML = dl([['<span class="key base">เงินเดือนและค่าใช้จ่ายอื่น</span>', fmt(reps * a.fixed)], ['<span class="key navy">ค่าเดินทาง</span>', fmt(road)], ['<span class="key hotel">ค่าที่พัก</span>', fmt(stay)], ['<span class="key stair">ค่าคอม</span>', fmt(com)], ['ต้นทุนเทียบเป้าขาย', sell ? `${p1((total / sell) * 100)}%` : 'ยังไม่มีเป้า'], ['บริษัทจ่ายต่อปี', fmt(total * 12)]]);
    $('tpay').tBodies[0].innerHTML = used.map((i) => { const z = Z[i], c = (pl) => fmt(payZone(z, pl, S.gm).com); return `<tr>${cell('เขต', `<div><b>${zoneName(i)}</b> <small class="nb">เซลล์ ${z.reps} คน</small></div>`)}${cell('เป้าขายต่อเดือน', fmt(z.sell), 'num')}${cell('เดินทางและที่พัก', fmt(z.road + z.stay), 'num')}${cell('ค่าคอม Flat rate', c(F), 'num')}${cell('ค่าคอมขั้นบันได', c(T), 'num')}${cell('บริษัทจ่ายรวม', fmt(pay[i].total), 'num')}${cell('กำไรที่เหลือ', minus(pay[i].left), pay[i].left < -0.5 ? 'num loss' : 'num')}</tr>`; }).join('');
  }
  // Same zone, same visits and sales: 1 to 3 sellers, from the office or from home.
  const O = lists[S.tz].length ? [1, 2, 3].flatMap((n) => [false, true].map((local) => { const z = run(S.tz, { reps: n, local }); return { z, n, local, ...payZone(z, plan, S.gm) }; })) : [], fit = O.filter((o) => o.z.fit).sort((x, y) => x.total - y.total), best = fit.find((o) => !o.local && o.total <= fit[0].total * 1.03) || fit[0], how = (o) => `เซลล์ ${o.n} คน ${o.local ? 'เริ่มจากบ้านในพื้นที่' : 'เริ่มจากบริษัท'}`, max = Math.max(1, ...O.filter((o) => o.z.reach).map((o) => o.total));
  $('cmp-title').innerHTML = !O.length ? 'เลือกเขตที่มีจังหวัดแล้ว เพื่อเทียบจำนวนเซลล์' : best ? `${zoneName(S.tz)} ใช้${how(best)} ก็วิ่งทัน` : `${zoneName(S.tz)} ใช้เซลล์ 3 คนก็ยังวิ่งไม่ทัน ควรแบ่งเป็นหลายเขต`;
  $('cmp').innerHTML = O.map((o) => `<div class="rw${o === best ? ' on' : ''}"><div><b>${how(o)}</b><small class="${o.z.fit ? '' : 'loss'}">${!o.z.reach ? 'ไกลเกินกว่าจะไปกลับในทริปเดียว' : `ใช้ ${fmt(Math.ceil(o.z.days - 1e-9))} จาก ${fmt(a.days)} วันต่อคน${o.z.fit ? '' : ' จึงวิ่งไม่ทัน'}`}</small></div><div class="sp-hbar" aria-hidden="true">${o.z.reach ? seg([...legs(o.z, o.com).map(([w, c]) => [w / max, c]), [1 - o.total / max, '']]) : ''}</div><span>${o.z.reach ? `${fmt(o.total)} <small>บาท</small>` : ''}</span></div>`).join('');
}
function scale() {
  const top = Math.max(S.x, 1.4 * Math.max(0, ...S.tiers.map((t) => t.from)), 100000), p = 10 ** Math.floor(Math.log10(top));
  xmax = [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= top);
  $('xr').max = xmax; $('xr').step = Math.max(1, p / 100);
}
function calc() {
  F = flatPlan(S.flat); T = stairPlan(S.tiers, S.mode);
  $('demo').hidden = JSON.stringify({ ...S, pick: null, tz: 0, li: 1, mode: 'part', pp: 'stair' }) !== JSON.stringify(demo());
  commission(); cost(); teams(headcount()); territory(); draw(); dock();
  $('xr').style.setProperty('--at', `${(S.x / xmax) * 100}%`);
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: the tool still works */ }
}

// ---- chart ----
function draw() {
  const s = $('ch'), W = s.clientWidth, H = s.clientHeight; if (!W || !F) return;
  const L = 60, R = 12, U = 30, D = 30, tick = (m, n) => { const p = 10 ** Math.floor(Math.log10(m / n)); return [1, 2, 2.5, 5, 10].map((k) => k * p).find((v) => v * n >= m * 0.999); };
  const st = tick(Math.max(comm(F, xmax), comm(T, xmax), 1), 4), yn = Math.ceil(Math.max(comm(F, xmax), comm(T, xmax), 1) / st), ymax = st * yn, xt = tick(xmax, W < 480 ? 3 : 5);
  const X = (v) => L + (v / xmax) * (W - L - R), Y = (v) => H - D - (v / ymax) * (H - U - D), short = (v) => (v && xmax >= 1e6 ? `${pct(v / 1e6)} ล้าน` : fmt(v)), money = (v) => (v >= 1e6 ? `${pct(v / 1e6)} ล้าน` : fmt(v));
  geo = { L, w: W - L - R };
  const path = (pl) => pl.filter((q) => q.from < xmax).map((q, i, a) => { const e = Math.min(xmax, a[i + 1]?.from ?? xmax); return `${i ? 'L' : 'M'}${X(q.from)} ${Y(q.b)}L${X(e)} ${Y(q.b + q.r * (e - q.from))}`; }).join('');
  let h = '';
  for (let i = 0; i <= yn; i++) h += `<line class="g" x1="${L}" x2="${W - R}" y1="${Y(st * i)}" y2="${Y(st * i)}"/><text x="${L - 8}" y="${Y(st * i) + 4}" text-anchor="end">${money(st * i)}</text>`;
  for (let v = 0; v <= xmax * 1.001; v += xt) h += `<text x="${X(v)}" y="${H - 8}" text-anchor="${v > xmax * 0.95 ? 'end' : v ? 'middle' : 'start'}">${short(v)}</text>`;
  let lx = -99;
  T.forEach((q) => { if (q.from >= xmax || (!q.r && !q.from)) return; h += `<line class="g t" x1="${X(q.from)}" x2="${X(q.from)}" y1="${U}" y2="${H - D}"/>`; if (X(q.from) - lx > 38) { lx = X(q.from); h += `<text x="${lx + 4}" y="${U - 8}">${pct(q.r * 100)}%</text>`; } });
  h += `<path class="flat" d="${path(F)}"/><path class="stair" d="${path(T)}"/>`;
  const cr = staysAbove(T, 1, -S.flat / 100, 0);
  if (cr > 0 && cr < xmax) h += `<circle class="cr" cx="${X(cr)}" cy="${Y(comm(F, cr))}" r="6"/>${Math.abs(X(cr) - X(S.x)) > 150 ? `<text class="tip" x="${X(cr) - 10}" y="${Y(comm(F, cr)) - 14}" text-anchor="end">เส้นตัดกันที่ ${fmt(cr)}</text>` : ''}`;
  // Both lines rise, so above-left of the higher dot and below-right of the lower dot stay clear.
  const x = X(S.x), pts = [['Flat rate', 'flat', comm(F, S.x)], ['ขั้นบันได', 'stair', comm(T, S.x)]].sort((a, b) => b[2] - a[2]), low = Math.min(H - D - 8, Y(pts[1][2]) + 26), high = Math.max(U + 14, Math.min(Y(pts[0][2]) - 14, low - 22));
  h += `<line class="now" x1="${x}" x2="${x}" y1="${U}" y2="${H - D}"/>`;
  pts.forEach(([n, c, v], i) => { const l = i ? x > W - 135 : x > L + 130; h += `<circle class="${c}" cx="${x}" cy="${Y(v)}" r="6"/><text class="tip" x="${x + (l ? -12 : 12)}" y="${i ? low : high}" text-anchor="${l ? 'end' : 'start'}">${n} ${fmt(v)}</text>`; });
  s.innerHTML = h;
}

// ---- pages and the answer strip on phones ----
let seen = true;
function dock() { const d = $('dock'); d.textContent = out[view] || ''; d.hidden = seen || !out[view]; }
const watch = new IntersectionObserver((es) => { for (const e of es) if (e.target.closest('.sp-view').id === `view-${view}`) seen = e.isIntersecting || e.boundingClientRect.top < 0; dock(); });
function route(first) {
  const h = location.hash.slice(1);
  if (h && !VIEWS.includes(h) && first !== true) return;
  view = VIEWS.includes(h) ? h : 'commission'; seen = true;
  all('.sp-view').forEach((v) => { v.hidden = v.id !== `view-${view}`; });
  all('.sp-rail nav a,.sp-bar nav a').forEach((a) => { if (a.hash === `#${view}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('sp-menu').open = false; watch.disconnect(); all(`#view-${view} [data-answer]`).forEach((e) => watch.observe(e));
  if (first !== true) { scrollTo({ top: 0, behavior: 'instant' }); $(`h-${view}`).focus({ preventScroll: true }); }
  if (view === 'territory') { if (G) { provRows(); territory(); } else loadMap(); }
  draw(); dock();
}
// One event per page the visitor really uses. Never sends the numbers.
const used = new Set();
function track() {
  if (used.has(view)) return; used.add(view);
  try { window.plausible?.('Sales Planner Use', { props: { view } }); window.fbq?.('trackCustom', 'SalesPlannerUse', { content_name: `sales_planner_${view}` }); } catch { /* tracking must never break the tool */ }
}

try {
  const v = JSON.parse(localStorage.getItem(KEY)), okLays = Array.isArray(v?.lays) && v.lays.length === S.lays.length && v.lays.every((l) => Array.isArray(l.rows));
  if (Array.isArray(v?.tiers) && Array.isArray(v?.team) && v.team.length && okLays && S.lays[v.li]) S = { ...S, ...v };
} catch { /* unreadable save: start from the example */ }
rows(); route(true);
addEventListener('hashchange', route);
addEventListener('beforeprint', () => all('.sp-more:not(#provmore)').forEach((e) => { e.open = true; }));
new ResizeObserver(draw).observe($('ch'));

document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset; if (!t.closest('.sp')) return;
  track();
  if (t.id === 'xr') { S.x = +t.value; fill(); return calc(); }
  if (t.name === 'mode' || t.name === 'pp') { S[t.name] = t.value; return calc(); }
  if (t.name === 'pp2') { S.pp = t.value; fill(); return calc(); }
  if (t.name === 'pick') { S.pick = +t.value; calc(); return document.querySelector('[name=pick]:checked')?.focus(); }
  if (t.name === 'li') { S.li = +t.value; roleRows(); return calc(); }
  if (t.id === 'z-home') { S.home = t.value; provRows(); return calc(); }
  if (t.id === 'z-sort') return provRows();
  if (d.prov) return assign(d.prov, t.value === '' ? undefined : +t.value);
  if (d.z) { S.zones[d.z][d.k] = d.k === 'name' ? t.value : d.k === 'local' ? !!t.value : Math.round(num(t.value, ZLIMIT[d.k])); if (d.k === 'name') provRows(); return calc(); }
  if (d.r) { const x = S.lays[S.li].rows[d.r]; x[d.k] = d.k === 'name' || d.k === 'kind' ? t.value : d.k === 'n' ? Math.round(num(t.value, 200)) : num(t.value); return calc(); }
  if (d.t) { S.tiers[d.t][d.k] = num(t.value, d.k === 'rate' ? 100 : 1e10); scale(); }
  else if (d.p) S.team[d.p][d.k] = d.k === 'name' ? t.value : num(t.value);
  else if (d.s) {
    const v = num(t.value, LIMIT[d.s]); S[d.s] = d.s === 'ramp' ? Math.round(v) : v; fill(t);
    if (d.s === 'x') scale();
    if ('cur grow lost hand cap ramp'.includes(d.s)) S.pick = null;
  }
  calc();
});
document.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset; if (!('n' in d)) return;
  t.value = d.s ? (t.inputMode === 'decimal' ? pct(S[d.s]) : fmt(S[d.s])) : d.z ? fmt(S.zones[d.z][d.k]) : t.inputMode === 'decimal' ? pct(num(t.value, d.t ? 100 : 1e10)) : fmt(num(t.value, d.k === 'n' ? 200 : 1e10));
});
// Sort only once focus has left the list, so an open field never changes place under the cursor.
$('tiers').addEventListener('focusout', (e) => {
  if ($('tiers').contains(e.relatedTarget)) return;
  const o = [...S.tiers]; S.tiers.sort((a, b) => a.from - b.from);
  if (o.some((t, i) => t !== S.tiers[i])) setTimeout(tierRows);
});
let undo;
document.addEventListener('click', async (e) => {
  const t = e.target, b = t.closest('button');
  if ($('sp-menu').open && (!$('sp-menu').contains(t) || t.closest('nav a'))) $('sp-menu').open = false;
  if (t.id === 'dock') { e.preventDefault(); return document.querySelector(`#view-${view} [data-answer]`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  if (!b || !b.closest('.sp')) return;
  const { delt, delp, delz, pickz } = b.dataset;
  if (delt) { S.tiers.splice(delt, 1); tierRows(); scale(); calc(); $('addt').focus(); }
  else if (delp) { S.team.splice(delp, 1); teamRows(); calc(); $('addp').focus(); }
  else if (pickz) { S.tz = +pickz; calc(); }
  else if (delz) {
    S.zones.splice(delz, 1); S.of = Object.fromEntries(Object.entries(S.of).filter(([, z]) => z !== +delz).map(([p, z]) => [p, z > delz ? z - 1 : z]));
    S.tz = Math.max(0, S.tz >= delz ? S.tz - 1 : S.tz); zoneRows(); provRows(); calc(); $('addz').focus();
  }
  else if (b.id === 'addz') { S.tz = S.zones.push({ name: `เขตใหม่ ${S.zones.length + 1}`, reps: 1, visits: 60, sell: S.cap, local: false }) - 1; zoneRows(); provRows(); calc(); $(`z${S.tz}name`).focus(); }
  else if (b.id === 'useteam' && out.zones) {
    const { Z, used, oth } = out.zones; S.oth = Math.round(oth);
    S.team = used.flatMap((i) => Z[i].team.map((r, k) => ({ name: `เซลล์ ${i + 1}${Z[i].reps > 1 ? letter(k) : ''} ${S.zones[i].name}`.slice(0, 40), sales: Math.round(r.sales) })));
    rows(); location.hash = 'cost';
  }
  else if (b.id === 'addt') { const l = S.tiers.at(-1) || { from: 0, rate: 0 }; S.tiers.push({ from: l.from + 200000, rate: Math.min(100, l.rate + 1) }); tierRows(); scale(); calc(); $(`tf${S.tiers.length - 1}`).focus(); }
  else if (b.id === 'addp') { S.team.push({ name: `เซลล์ ${S.team.length + 1}`, sales: S.team.at(-1).sales }); teamRows(); calc(); $(`s${S.team.length - 1}`).focus(); }
  else if (b.id === 'addr') { S.lays[S.li].rows.push(role('ตำแหน่งใหม่', 1, S.base, S.oth, 'team', 1)); roleRows(); calc(); }
  else if ('print' in b.dataset) window.print();
  else if (b.id === 'reset') { if (undo) { S = undo; undo = null; } else { undo = S; S = demo(); } b.textContent = undo ? 'เลิกทำ เอาตัวเลขเดิมกลับมา' : 'ล้างตัวเลขแล้วกลับไปใช้ตัวอย่าง'; rows(); }
  else if (b.id === 'copy') {
    const { A, B } = out, text = ['สรุปต้นทุนทีมขายต่อเดือน', `เซลล์ ${S.team.length} คน ยอดรวม ${fmt(A.sales)} บาท`, '', `Flat rate ${pct(S.flat)}%`, `ค่าคอมรวม ${fmt(A.com)} บาท`, `บริษัทจ่ายรวม ${fmt(A.pay)} บาท`, '', `ขั้นบันได (${S.mode === 'all' ? 'คิดทั้งยอด' : 'คิดเฉพาะส่วนที่เกิน'})`, `ค่าคอมรวม ${fmt(B.com)} บาท`, `บริษัทจ่ายรวม ${fmt(B.pay)} บาท`, '', $('verdict').textContent, '', `คำนวณที่ ${location.origin}${location.pathname}`].join('\n');
    try { await navigator.clipboard.writeText(text); $('msg').textContent = 'คัดลอกแล้ว'; } catch { $('msg').textContent = 'เบราว์เซอร์ไม่ให้คัดลอก กรุณาแคปหน้าจอแทน'; }
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('sp-menu').open) { $('sp-menu').open = false; $('sp-menu').querySelector('summary').focus(); } });
const at = (e) => { const r = $('ch').getBoundingClientRect(), v = ((e.clientX - r.left - geo.L) / geo.w) * xmax, s = +$('xr').step; S.x = Math.round(Math.min(xmax, Math.max(0, v)) / s) * s; fill(); calc(); track(); };
$('map').addEventListener('click', (e) => {
  const i = e.target.dataset.i; if (!i) return; const p = P[i].name; seen1 = +i; track();
  if ($('z-color').value === 'zone') assign(p, S.of[p] === S.tz ? undefined : S.tz); else showProv(+i);
});
$('map').addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && e.target.dataset.i) showProv(+e.target.dataset.i); });
$('provmore').addEventListener('toggle', provRows);
new ResizeObserver(territory).observe($('map'));
let drag = false;
$('ch').addEventListener('pointerdown', (e) => { drag = true; try { $('ch').setPointerCapture(e.pointerId); } catch { /* old browser */ } at(e); });
$('ch').addEventListener('pointermove', (e) => { if (drag) at(e); });
for (const k of ['pointerup', 'pointercancel']) $('ch').addEventListener(k, () => { drag = false; });
