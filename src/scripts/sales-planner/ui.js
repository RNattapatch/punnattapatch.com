// Interface for /free/commission-calculator. One state object, redrawn after every change, kept in this browser only.
import { flatPlan, stairPlan, pieceAt, comm, staysAbove, salesGoal, hirePlan, roleCost, hiringAnswer } from './calc.js';
import { tiersAt, teamBooks } from './plan.js';
import { KEY, demo, load, save, leaveTab, role, KIND, LIMIT } from './state.js';
import { setupActivity } from './activity.js';
import { setupEven } from './even.js';
import { setupZones } from './zones.js';

const $ = (i) => document.getElementById(i), all = (q, e = document) => [...e.querySelectorAll(q)];
const fmt = (n) => Math.round(n).toLocaleString('en-US'), pct = (n) => (+n.toFixed(2)).toString(), p1 = (n) => (+n.toFixed(1)).toString();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (s, max = 1e10) => Math.min(max, Math.max(0, parseFloat(String(s).replaceAll(',', '')) || 0));
const VIEWS = all('.sp-view').map(e => e.id.slice(5));
const minus = (v) => v < -0.5 ? `ขาด ${fmt(-v)}` : fmt(v);
// window.aiLink: set in the page head, which also takes the figures out of the address before any tracker reads it.
const link = window.aiLink, places = link?.startsWith('#territory') ? await import('../../data/sales-territory.json').then((m) => m.default.provinces.map((p) => p.name), () => null) : [];
let { S, fromAi, broken } = load(link, places), F, T, xmax, view = 'commission', comparison, geo;
let kept = link && fromAi ? null : JSON.stringify(S); // what is stored now. An AI link is not stored yet.
const RESET = 'ล้างตัวเลขแล้วกลับไปใช้ตัวอย่าง';
const books = (plan = S.pp === 'flat' ? F : T) => teamBooks(plan, S.team.map(x => x.sales), S.crew, S);

const nb = (s) => `<span class="nb">${s}</span>`; // Thai wraps mid phrase without this
const cell = (label, inner, cls = '') => `<td data-l="${label}"${cls ? ` class="${cls}"` : ''}>${inner}</td>`;
const input = (id, attrs, value, label, mode = 'numeric') => `<input id="${id}" ${attrs}${mode === 'text' ? ' maxlength="40"' : ' data-n'} inputmode="${mode}" autocomplete="off" enterkeyhint="done" value="${value}" aria-label="${label}">`;
const dl = (rows) => rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
const seg = (parts) => parts.filter((p) => p[0] > 0).map(([w, c]) => `<i class="${c}" style="flex:${w} 0 0"></i>`).join('');

// ---- rows the visitor can add or remove ----
const remove = (attr, label, disabled = false) => `<button type="button" class="sp-x" ${attr} aria-label="ลบ${label}" title="ลบ${label}" ${disabled ? 'disabled' : ''}>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></button>`;

function tierRows() {
  $('tiers').innerHTML = S.tiers.map((t, i) => `<div class="sp-tier">
    ${input(`tf${i}`, `data-t="${i}" data-k="pct"`, pct(t.pct), `ขั้นที่ ${i+1} เปอร์เซ็นต์ของเป้า`, 'decimal')}
    <span></span>
    ${input(`tr${i}`, `data-t="${i}" data-k="rate"`, pct(t.rate), `ขั้นที่ ${i+1} อัตราเปอร์เซ็นต์`, 'decimal')}
    <b></b>${remove(`data-delt="${i}"`, `ขั้นที่ ${i+1}`)}
  </div>`).join('');
  $('addt').disabled = S.tiers.length >= 8;
}
function teamRows() {
  $('team').innerHTML = S.team.map((p, i) => `<div class="sp-person seller">
    <label class="person-name"><span>ชื่อเซลล์</span>${input(`p${i}`, `data-p="${i}" data-k="name"`, esc(p.name), `ชื่อเซลล์คนที่ ${i+1}`, 'text')}</label>
    ${remove(`data-delp="${i}"`, `เซลล์คนที่ ${i+1}`, S.team.length < 2)}
    <label><span>ยอดขายต่อเดือน</span>${input(`s${i}`, `data-p="${i}" data-k="sales"`, fmt(p.sales), `ยอดขายต่อเดือนของเซลล์คนที่ ${i+1} (บาท)`)}</label>
    <div><span>ค่าคอม (บาท)</span><b id="pay${i}"></b></div>
  </div>`).join('');
  $('addp').disabled = S.team.length >= 50;
}
function roleRows(crew = false) {
  const list = crew ? S.crew : S.lays[S.li].rows, prefix = crew ? 'c' : 'r';
  $(crew ? 'crew' : 'roles').innerHTML = list.map((x,i) => {
    const id = prefix + i, attrs = (key) => `data-r="${i}" data-list="${prefix}" data-k="${key}"`;
    const field = (key, label, mode = 'numeric') => `<label class="person-${key}"><span>${label}</span>${input(id+key, attrs(key), mode === 'text' ? esc(x[key]) : mode === 'decimal' ? pct(x[key]) : fmt(x[key]), `${label} แถวที่ ${i+1}`, mode)}</label>`;
    return `<div class="sp-person position">
      ${field('name','ตำแหน่ง','text')}${remove(`data-delrole="${i}" data-list="${prefix}"`, `ตำแหน่งที่ ${i+1}`, !crew && list.length === 1)}
      ${field('n','จำนวนคน')}${field('base','เงินเดือน')}${field('oth','ค่าใช้จ่ายอื่น')}
      <label class="person-kind"><span>ค่าตอบแทนเพิ่ม</span><select id="${id}kind" ${attrs('kind')} aria-label="ค่าตอบแทนเพิ่ม แถวที่ ${i+1}">
        ${Object.entries(KIND).filter(([k]) => !crew || ['team','case','none'].includes(k)).map(([k,t]) => `<option value="${k}"${k === x.kind ? ' selected' : ''}>${t}</option>`).join('')}
      </select></label>
      ${field('rate', 'อัตรา', 'decimal')}
      <div><span>บาทต่อ${crew ? 'เดือน' : 'ปี'}</span><b id="${id}pay"></b></div>
    </div>`;
  }).join('');
  if (crew) all('[data-addcrew]').forEach(b => { b.disabled = list.length >= 20; });
  else $('addr').disabled = list.length >= 8;
}
function roleTotal(prefix, i, x, total) {
  const rate = $(prefix + i + 'rate');
  rate.disabled = x.kind === 'none';
  rate.setAttribute('aria-label', `${x.kind === 'case' ? 'บาทต่อลูกค้าที่ส่งต่อ' : 'อัตราเปอร์เซ็นต์'} แถวที่ ${i+1}`);
  rate.previousElementSibling.textContent = x.kind === 'case' ? 'บาทต่อราย' : x.kind === 'none' ? 'อัตรา' : 'อัตรา (%)';
  $(prefix + i + 'pay').textContent = fmt(total);
}
function layRows() {
  $('lay').innerHTML = `<legend class="sr-only">แบบทีมขาย</legend>${S.lays.map((L, i) => `<label><input type="radio" name="li" value="${i}"${i === S.li ? ' checked' : ''}><span><b>${esc(L.name)}</b><small>${esc(L.how)}</small></span><span class="sp-hbar" aria-hidden="true"></span><span class="v"></span></label>`).join('')}`;
}
function fill(skip) {
  all('[data-s]').forEach((e) => { if (e !== skip) e.value = e.inputMode === 'decimal' ? pct(S[e.dataset.s]) : fmt(S[e.dataset.s]); });
  all('[name=mode],[name^=pp]').forEach(e => { e.checked = S[e.name === 'mode' ? 'mode' : 'pp'] === e.value; });
  all('[data-pp=flat]').forEach(e => { e.textContent = `Flat rate ${pct(S.flat)}%`; });
  all('[data-pp=stair]').forEach(e => { e.textContent = 'ขั้นบันได'; });
  $('z-by').value = S.by;
}
function rows() {
  tierRows(); teamRows(); layRows(); roleRows(); roleRows(true);
  for (const page of Object.values(pages)) page.render();
  fill(); scale(); calc();
}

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
  slip('slip-stair', 'ขั้นบันได', 'stair', steps.length ? steps : [[!S.goal ? 'ยังไม่มีเป้าขาย' : !S.tiers.length ? 'ยังไม่มีขั้น' : S.x < T.find(p => p.r)?.from ? 'ยอดยังไม่ถึงขั้นแรก' : 'ค่าคอมตามอัตรา', 0]], b);
  $('xr').value = S.x;
  $('xr').setAttribute('aria-valuetext', fmt(S.x) + ' บาท');
  $('diff').innerHTML = `ถ้าเซลล์ขายได้ ${fmt(S.x)} บาท จะได้ค่าคอมแบบ Flat rate <strong>${fmt(a)} บาท</strong> และแบบขั้นบันได <strong>${fmt(b)} บาท</strong>`;
  $('compare').textContent = d === 0 ? 'เซลล์ได้ค่าคอมเท่ากันทั้งสองแบบ' : `เซลล์ได้ค่าคอมแบบขั้นบันได${d > 0 ? 'มากกว่า' : 'น้อยกว่า'} Flat rate ${fmt(Math.abs(d))} บาท`;
  $('ratio').textContent = S.goal ? `ยอดนี้เท่ากับ ${pct(S.x / S.goal * 100)}% ของเป้า` : 'คุณยังไม่ได้ตั้งเป้าขาย จึงยังคิดค่าคอมแบบขั้นบันไดไม่ได้';
  all('.sp-tier').forEach((row, i) => {
    const from = tiersAt([S.tiers[i]], S.goal)[0]?.from ?? 0;
    row.querySelector('span').textContent = fmt(from);
    row.querySelector('b').textContent = fmt(comm(T, from));
    row.style.setProperty('--step', S.tiers[i].pct / Math.max(100, ...S.tiers.map(t => t.pct)) * 100 + '%');
  });
  $('tier-note').hidden = new Set(S.tiers.map(t => t.pct)).size === S.tiers.length;
  $('tier-note').textContent = 'คุณตั้งขั้นซ้ำกัน ระบบจึงใช้อัตราของแถวสุดท้ายที่ยอดนั้น';
  $('xr').style.setProperty('--at', `${S.x / xmax * 100}%`);
  const cr = staysAbove(T, 1, -S.flat / 100, 0);
  $('cross').textContent = cr === null ? 'เมื่อยอดสูงขึ้น เซลล์จะได้ค่าคอมแบบ Flat rate มากกว่าแบบขั้นบันได'
    : cr === 0 ? 'เซลล์ได้ค่าคอมแบบขั้นบันไดไม่น้อยกว่า Flat rate ทุกยอดขาย'
    : `พอขายได้ตั้งแต่ ${fmt(Math.ceil(cr))} บาท เซลล์จะได้ค่าคอมแบบขั้นบันไดไม่น้อยกว่า Flat rate`;
  const k = T.findIndex((p, i) => i > 0 && p.from > 0 && p.r !== T[i-1].r), q = T[k];
  $('jump').hidden = !(S.mode === 'all' && q);
  if (q) $('jump').textContent = `พอเซลล์ขายได้ ${fmt(q.from)} บาท ค่าคอมจะเปลี่ยนจาก ${fmt(T[k - 1].r * q.from)} เป็น ${fmt(q.b)} บาททันที เซลล์จึงอาจเลื่อนวันปิดการขายข้ามเดือน`;
}
const SEAT = '<svg viewBox="0 0 64 72" aria-hidden="true"><path class="ch bk" d="M19 48V29a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v19"/><path class="ch" d="M14 48h36M32 48v12M20 67l12-7 12 7"/><g class="who"><circle cx="32" cy="13" r="8"/><path d="M18 45V37a12 12 0 0 1 12-12h4a12 12 0 0 1 12 12v8Z"/></g></svg>';
function headcount() {
  const g = salesGoal(S), P = S.pp === 'flat' ? F : T, { need, gain, loss } = hiringAnswer(P, g, S), money = (v) => (v < 0 ? `ขาด ${fmt(-v)}` : `เหลือ ${fmt(v)}`);
  const n = Math.min(200, S.pick || need || 1), from = Math.max(1, Math.min(195, n - 3)), R = Array.from({ length: 6 }, (_, i) => hirePlan(P, from + i, g.team, S)), me = R.find((x) => x.n === n) || hirePlan(P, n, g.team, S), gp = (g.fresh * S.gm) / 100, max = Math.max(...R.map((x) => x.cost), gp, 1);
  const status = (x) => (need === null ? 'ใส่ยอดต่อคนก่อน' : x.n < need ? 'เป้าสูงเกินกำลัง' : gain(x.n) < 0 ? 'ต้นทุนเกินกำไร' : x.n === need ? 'พอดีกับเป้า' : 'มีกำลังเหลือ');
  let say, more = '';
  if (need === null) say = 'คุณยังไม่ได้ใส่ยอดขายที่เซลล์ 1 คนทำได้ต่อเดือน จึงยังคำนวณจำนวนคนไม่ได้';
  else if (g.team <= 0) say = 'เป้านี้ยังไม่มียอดให้เซลล์ใหม่รับผิดชอบ จึงยังไม่ต้องรับคนเพิ่ม';
  else if (gain(need) < 0) { say = `เป้านี้ต้องใช้เซลล์ ${fmt(need)} คน แต่ยังไม่คุ้ม`; more = `กำไรจากยอดใหม่ยังไม่พอจ่ายค่าทีม ขาดอีกปีละ ${fmt(-gain(need))} บาท`; }
  else { say = `บริษัทใช้เซลล์ ${fmt(need)} คนก็พอดีกับเป้า${loss === null ? '' : loss === need + 1 ? ` แต่คนที่ ${fmt(loss)} ยังไม่คุ้ม` : ` แต่ถ้ารับถึง ${fmt(loss)} คนจะไม่คุ้ม`}`; more = `ถ้าบริษัทตั้งเป้าให้เซลล์ขายคนละ ${fmt(hirePlan(P, need, g.team, S).goal)} บาทต่อเดือนหลังพ้นช่วงเริ่มงาน แล้วกำไรจากยอดใหม่จะเหลือปีละ ${fmt(gain(need))} บาทหลังจ่ายค่าทีม`; }
  // The seller's own output is the shakiest number typed in, so always show the weaker case next to the answer.
  const low = hiringAnswer(P, g, { ...S, cap: S.cap * 0.8 });
  $('risk').hidden = need === null || g.team <= 0;
  if (!$('risk').hidden) $('risk').textContent = `ถ้าเซลล์ทำได้จริงแค่ ${fmt(S.cap * 0.8)} บาทต่อเดือน หรือน้อยกว่าที่คุณใส่ไว้ 20% ${low.need === need ? `ก็ยังใช้ ${fmt(need)} คนเท่าเดิม` : `จะต้องใช้ ${fmt(low.need)} คน และกำไรจากยอดใหม่จะ${low.gain(low.need) < 0 ? 'ขาด' : 'เหลือ'}ปีละ ${fmt(Math.abs(low.gain(low.need)))} บาท`}`;
  $('advice').innerHTML = esc(say).replace(/เซลล์ ([0-9,]+) คน/, 'เซลล์ <strong>$1 คน</strong>');
  $('advice2').textContent = more;
  $('advice2').hidden = !more;
  $('seats').innerHTML = `<legend>แตะเก้าอี้เพื่อลองรับเซลล์</legend>${R.map((x) => `<label class="${x.n <= n ? 'in' : ''}${gain(x.n) < 0 && x.n >= need ? ' bad' : ''}"><input type="radio" name="pick" value="${x.n}"${x.n === n ? ' checked' : ''}>${SEAT}<b>${x.n} คน</b><span>${x.n < need ? 'เป้าเกินกำลัง' : money(gain(x.n))}</span></label>`).join('')}`;
  $('d1').textContent = `เมื่อรับเซลล์ ${fmt(n)} คน`;
  // Same goal, more people: say what the extra seat costs instead of leaving the visitor to compare rows.
  const v = need !== null && g.team > 0 && n !== need, diff = Math.round(gain(n) - gain(need));
  $('versus').hidden = !v;
  if (v) $('versus').textContent = n < need ? `ถ้ารับแค่ ${fmt(n)} คน เซลล์ต้องขายคนละ ${fmt(me.goal)} บาทต่อเดือน แต่คุณใส่ไว้ว่าทำได้จริง ${fmt(S.cap)} บาท ทีมจึงน่าจะไปไม่ถึงเป้า` : diff === 0 ? `ถ้ารับ ${fmt(n)} คน บริษัทจะได้กำไรเท่ากับตอนรับ ${fmt(need)} คน` : `ถ้ารับ ${fmt(n)} คน กำไรจะ${diff > 0 ? 'เพิ่มขึ้น' : 'น้อยลง'}ปีละ ${fmt(Math.abs(diff))} บาทเมื่อเทียบกับ ${fmt(need)} คน`;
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
  $('gap2').textContent = extra ? `ส่วนต่าง ${fmt(g.fresh - up)} บาทคือยอดที่ต้องหามาทดแทนลูกค้าเก่าที่คาดว่าจะหายไป` : `ทีมต้องขายเพิ่มเดือนละ ${fmt(g.fresh / 12)} บาท`;
  return g;
}
function cost() {
  const plan = S.pp === 'flat' ? F : T, { heads, now } = books(plan);
  const A = plan === F ? now : books(F).now, B = plan === T ? now : books(T).now;
  const { x, pay, gross, fixed, com, others } = now;
  S.team.forEach((p,i) => { $('pay'+i).textContent = fmt(comm(plan, p.sales)); });
  S.crew.forEach((r,i) => roleTotal('c',i,r, roleCost(r,{team:x*12}, S.cases)/12));
  $('t-cases').closest('label').hidden = !S.crew.some(x => x.kind === 'case');
  $('crew-note').hidden = !S.crew.some(x => x.n === 0 && x.rate > 0 && x.kind !== 'none');
  $('sum').textContent = `เซลล์ ${S.team.length} คนขายได้รวม ${fmt(x)} บาทต่อเดือน`;
  $('verdict').innerHTML = `บริษัทจ่ายให้ทีมขาย ${fmt(heads)} คน เดือนละ <strong>${fmt(pay)} บาท</strong>${x ? ` คิดเป็น ${p1(pay / x * 100)}% ของยอดขาย` : ' แต่ทีมยังไม่มียอดขาย'}`;
  const parts = [['เงินเดือนและค่าใช้จ่ายเซลล์', 'เซลล์', fixed, 'navy'], ['ค่าคอมเซลล์', 'ค่าคอม', com, 'commission'], ['ตำแหน่งอื่น', 'ตำแหน่งอื่น', others, 'other']];
  $('cost-breakdown').innerHTML = `<div class="sp-stack" aria-hidden="true">${parts.filter(p => p[2]).map(([,title,n,c]) => `<div class="${c}" style="flex:${n}"><span>${title}</span></div>`).join('')}</div>
    <dl class="sp-dl">${dl([...parts.map(([title,,n,c]) => [`<span class="key ${c}">${title}</span>`,fmt(n)]),['รวมต่อเดือน',fmt(pay)],['รวมต่อปี',fmt(pay*12)]])}</dl>
    <p class="sp-balance${gross < pay ? ' loss' : ''}">หลังจ่ายทีมขาย บริษัท${gross < pay ? 'ขาดทุน' : 'เหลือกำไรขั้นต้น'} <b>${fmt(Math.abs(gross-pay))} บาท</b></p>`;
  $('comparison').innerHTML = dl([['Flat rate',fmt(A.pay)+' บาท'],['ขั้นบันได',fmt(B.pay)+' บาท']]);
  const g = Math.round(A.pay - B.pay);
  $('verdict2').textContent = g === 0 ? 'บริษัทจ่ายเท่ากันทั้งสองแบบ' : `ถ้าบริษัทเปลี่ยนจาก Flat rate เป็นขั้นบันได ต้นทุนจะ${g > 0 ? 'ลดลง' : 'เพิ่มขึ้น'}เดือนละ ${fmt(Math.abs(g))} บาท และเซลล์จะได้ค่าคอมรวม${g > 0 ? 'ลดลง' : 'เพิ่มขึ้น'}จาก ${fmt(A.com)} เป็น ${fmt(B.com)} บาท`;
  $('msg').textContent = '';
  comparison = { A, B };
}
function teams(g) {
  const C = S.lays.map((L) => ({ cost: L.rows.reduce((a, x) => a + roleCost(x, g, S.cases), 0), heads: L.rows.reduce((a, x) => a + x.n, 0) })), top = Math.max(...C.map((x) => x.cost), 1), me = C[S.li];
  all('label', $('lay')).forEach((e, i) => {
    e.querySelector('.sp-hbar').innerHTML = seg([[C[i].cost / top, i === S.li ? 'navy' : 'base'], [1 - C[i].cost / top, '']]);
    e.querySelector('.v').innerHTML = `<b>${fmt(C[i].cost)} บาทต่อปี</b><small>ทีม ${C[i].heads} คน ใช้ ${p1(g.team ? (C[i].cost / g.team) * 100 : 0)}% ของยอด</small>`;
  });
  $('layt').innerHTML = `ถ้าบริษัทจัดทีมแบบ${esc(S.lays[S.li].name)} บริษัทจะจ่ายปีละ <strong>${fmt(me.cost)} บาท</strong>`;
  const least = Math.min(...C.map((x) => x.cost));
  $('layd').textContent = me.cost > least ? `แบบนี้ใช้เงินมากกว่าแบบที่ต้นทุนต่ำสุดปีละ ${fmt(me.cost - least)} บาท` : 'แบบนี้ต้นทุนต่ำสุดในบรรดาแบบที่เทียบ แต่ต้นทุนต่ำไม่ได้แปลว่าเหมาะกับลูกค้าของคุณที่สุด';
  S.lays[S.li].rows.forEach((x,i) => roleTotal('r',i,x,roleCost(x,g,S.cases)));
}
function scale() {
  const top = Math.max(S.x, 1.4 * S.goal, 100000), p = 10 ** Math.floor(Math.log10(top));
  xmax = [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= top);
  xmax = Math.min(1e10, xmax);
  $('xr').max = xmax; $('xr').step = Math.max(1, p / 100);
}
const sample = demo();
const demoKeys = {
  commission: ['base','flat','x','goal','tiers'], cost: ['base','oth','gm','crew','team','cases','tiers','goal','flat'],
  breakeven: ['base','oth','gm','crew','team','cases','tiers','goal','flat','extra','keep'],
  activity: ['act'], territory: ['zones','of','home','base','misc','days','rate','hotel','hours','speed','near','meet','trip','gm'],
  headcount: ['cur','grow','hand','lost','cap','ramp','base','oth','gm'], teams: ['lays','cases','cur','grow','hand','lost'],
};
function calc() {
  F = flatPlan(S.flat);
  T = stairPlan(tiersAt(S.tiers, S.goal), S.mode);
  const isDemo = demoKeys[view]?.every(k => JSON.stringify(S[k]) === JSON.stringify(sample[k]));
  $('demo').hidden = !isDemo;
  if (view === 'commission') { commission(); draw(); }
  else if (view === 'cost') cost();
  else if (view === 'headcount') headcount();
  else if (view === 'teams') teams(salesGoal(S));
  else pages[view]?.refresh();
  // Opening a page is not an edit: an old tab must never write its copy over a newer plan.
  const now = JSON.stringify(S);
  if (now !== kept) { save(S, fromAi); kept = now; }
  placeNext();
}

// ---- chart ----
function draw() {
  const s = $('ch'), W = s.clientWidth, H = s.clientHeight; if (!W || !F) return;
  const L = 60, R = 12, U = 30, D = 30, tick = (m, n) => { const p = 10 ** Math.floor(Math.log10(m / n)); return [1, 2, 2.5, 5, 10].map((k) => k * p).find((v) => v * n >= m * 0.999); };
  // The highest commission can be just before a downward whole-sales step.
  const peak = Math.max(1, comm(F, xmax), comm(T, xmax), ...T.map((p,i) =>
    Math.max(p.b, p.b + p.r * ((T[i+1]?.from ?? xmax) - p.from))));
  const st = tick(peak, 4), yn = Math.ceil(peak / st), ymax = st * yn, xt = tick(xmax, W < 480 ? 3 : 5);
  const X = (v) => L + (v / xmax) * (W - L - R), Y = (v) => H - D - (v / ymax) * (H - U - D), short = (v) => v >= 1e9 ? `${pct(v/1e9)} พันล้าน` : v >= 1e6 ? `${pct(v / 1e6)} ล้าน` : fmt(v);
  const money = v => v >= 1e9 ? `${pct(v/1e9)} พันล.` : v >= 1e6 ? `${pct(v/1e6)} ล.` : fmt(v);
  geo = { L, w: W - L - R };
  const path = (pl) => pl.filter((q) => q.from <= xmax).map((q, i, a) => { const e = Math.min(xmax, a[i + 1]?.from ?? xmax); return `${i ? 'L' : 'M'}${X(q.from)} ${Y(q.b)}L${X(e)} ${Y(q.b + q.r * (e - q.from))}`; }).join('');
  let h = '';
  for (let i = 0; i <= yn; i++) h += `<line class="g" x1="${L}" x2="${W - R}" y1="${Y(st * i)}" y2="${Y(st * i)}"/><text x="${L - 8}" y="${Y(st * i) + 4}" text-anchor="end">${money(st * i)}</text>`;
  for (let v = 0; v <= xmax * 1.001; v += xt) h += `<text x="${X(v)}" y="${H - 8}" text-anchor="${v > xmax * 0.95 ? 'end' : v ? 'middle' : 'start'}">${short(v)}</text>`;
  let lx = -99;
  T.forEach((q) => { if (q.from > xmax || (!q.r && !q.from)) return; h += `<line class="g t" x1="${X(q.from)}" x2="${X(q.from)}" y1="${U}" y2="${H - D}"/>`; if (X(q.from) - lx > 38) { lx = X(q.from); h += `<text x="${Math.min(lx + 4, W - 48)}" y="${U - 8}">${pct(q.r * 100)}%</text>`; } });
  h += `<path class="flat" d="${path(F)}"/><path class="stair" d="${path(T)}"/>`;
  const cr = staysAbove(T, 1, -S.flat / 100, 0);
  if (cr > 0 && cr < xmax) h += `<circle class="cr" cx="${X(cr)}" cy="${Y(comm(F, cr))}" r="6"/>${W > 480 && X(cr) > L + 170 && Math.abs(X(cr) - X(S.x)) > 180 ? `<text class="tip" x="${X(cr) - 10}" y="${Y(comm(F, cr)) - 14}" text-anchor="end">เส้นตัดกันที่ ${fmt(Math.ceil(cr))}</text>` : ''}`;
  // Both lines rise, so above-left of the higher dot and below-right of the lower dot stay clear.
  const x = X(S.x), pts = [['Flat rate', 'flat', comm(F, S.x)], ['ขั้นบันได', 'stair', comm(T, S.x)]].sort((a, b) => b[2] - a[2]), low = Math.min(H - D - 8, Y(pts[1][2]) + 26), high = Math.max(U + 14, Math.min(Y(pts[0][2]) - 14, low - 22));
  h += `<line class="now" x1="${x}" x2="${x}" y1="${U}" y2="${H - D}"/>`;
  pts.forEach(([n, c, v], i) => { const l = i ? x > W - 135 : x > L + 130; h += `<circle class="${c}" cx="${x}" cy="${Y(v)}" r="6"/><text class="tip" x="${x + (l ? -12 : 12)}" y="${i ? low : high}" text-anchor="${l ? 'end' : 'start'}">${n} ${money(v)}</text>`; });
  s.innerHTML = h;
}

// Only redraw the active page. Inputs survive updates, including IME composition.
// The way to the class sits right under the result people came for. The bottom of the page is 3 to 6 phone screens down.
const NEXT = { commission: '#compare', cost: '.sp-budget', breakeven: '.ev-work', activity: '#act-sales', territory: '.z-work', headcount: '.sp-work' };
function placeNext() {
  const next = $('next') || placeNext.el, spot = $(`view-${view}`).querySelector(NEXT[view] || '.sp-card'); placeNext.el = next; // a page that redraws itself drops the strip, so keep hold of it
  if (spot.nextElementSibling !== next) spot.after(next);
  next.querySelectorAll('[data-next]').forEach((e) => { e.hidden = e.dataset.next !== view; });
}
function route(first) {
  const h = location.hash.slice(1);
  if (/\?|%3f/i.test(h)) return location.reload(); // a result link opened in this tab: the page head picks it up
  if (h && !VIEWS.includes(h) && first !== true) return;
  view = VIEWS.includes(h) ? h : 'commission';
  all('.sp-view').forEach(v => { v.hidden = v.id !== `view-${view}`; });
  all('.sp-rail nav a,.sp-bar nav a').forEach(a => {
    if (a.hash === `#${view}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  $('sp-menu').open = false;
  fill(); calc();
  if (first !== true) { scrollTo({ top: 0, behavior: 'instant' }); $(`h-${view}`).focus({ preventScroll: true }); }
}
// One event per page the visitor really uses. Never sends the numbers.
const used = new Set();
function track() {
  if (used.has(view)) return; used.add(view);
  try { window.plausible?.('Sales Planner Use', { props: { view } }); window.fbq?.('trackCustom', 'SalesPlannerUse', { content_name: `sales_planner_${view}` }); } catch { /* tracking must never break the tool */ }
}

const shared = { getState: () => S, getPlans: () => ({ F, T }), $, all, fmt, pct, p1, esc, num, dl, seg, cell, minus, calc, track, rows, books };
const pages = { territory: setupZones(shared), activity: setupActivity(shared), breakeven: setupEven(shared) };
function aiBar() {
  $('ai').hidden = !fromAi && !broken;
  $('ai-say').textContent = broken ? 'ลิงก์ผลลัพธ์นี้คัดลอกมาไม่ครบ หน้านี้จึงแสดงตัวเลขเดิม คุณขอให้ AI ส่งลิงก์ใหม่ได้' : 'AI ของคุณส่งตัวเลขชุดนี้มา ส่วนช่องที่ AI ไม่ได้ส่ง หน้านี้ใช้ตัวเลขเดิมของคุณหรือตัวเลขตัวอย่าง';
  $('ai-keep').hidden = $('ai-drop').hidden = !fromAi;
}
rows(); route(true); aiBar();
addEventListener('hashchange', route);
// Another tab changed the plan: show that one here too.
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue && !fromAi) { ({ S } = load()); kept = JSON.stringify(S); rows(); } });
let expanded = [];
addEventListener('beforeprint', () => {
  expanded = all('.sp-view:not([hidden]) .sp-more:not(#provmore, #z-region, [open])');
  expanded.forEach(e => { e.open = true; });
});
addEventListener('afterprint', () => expanded.forEach(e => { e.open = false; }));
new ResizeObserver(draw).observe($('ch'));

document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset; if (!t.closest('.sp')) return;
  track();
  if (!d.s && ['territory', 'breakeven', 'activity'].includes(view) && !t.name?.startsWith('pp')) return;
  if (t.id === 'xr') { S.x = +t.value; fill(); return calc(); }
  if (t.name === 'mode' || t.name?.startsWith('pp')) { S[t.name === 'mode' ? 'mode' : 'pp'] = t.value; fill(); return calc(); }
  if (t.name === 'pick') { S.pick = num(t.value, 200); calc(); return document.querySelector('[name=pick]:checked')?.focus(); }
  if (t.name === 'li') { S.li = +t.value; roleRows(); return calc(); }
  if (d.r) {
    const x = (d.list === 'c' ? S.crew : S.lays[S.li].rows)[d.r];
    if (d.k === 'name') x.name = t.value;
    else if (d.k === 'kind') {
      x.kind = t.value; x.rate = 0;
      $(d.list+d.r+'rate').value = '0';
    } else if (d.k === 'rate') x.rate = +pct(num(t.value, x.kind === 'case' ? 1e10 : 100));
    else x[d.k] = Math.round(num(t.value, d.k === 'n' ? 200 : 1e10));
  } else if (d.t) S.tiers[d.t][d.k] = +pct(num(t.value, d.k === 'pct' ? 1000 : 100));
  else if (d.p) S.team[d.p][d.k] = d.k === 'name' ? t.value : Math.round(num(t.value));
  else if (d.s) {
    const v = num(t.value, LIMIT[d.s]);
    S[d.s] = t.inputMode === 'decimal' ? +pct(v) : Math.max(d.s === 'days' ? 1 : 0, Math.round(v));
    fill(t);
    if (d.s === 'x' || d.s === 'goal') scale();
    if (['cur','grow','lost','hand','cap','ramp'].includes(d.s)) S.pick = null;
  } else return;
  calc();
});
document.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset;
  if (!('n' in d) || !t.closest('.sp')) return;
  const v = d.s ? S[d.s] : d.t ? S.tiers[d.t][d.k] : d.p ? S.team[d.p][d.k] : d.r ? (d.list === 'c' ? S.crew : S.lays[S.li].rows)[d.r][d.k] : undefined;
  if (v !== undefined) t.value = t.inputMode === 'decimal' ? pct(v) : fmt(v);
});
$('tiers').addEventListener('focusout', () => {
  setTimeout(() => {
    if ($('tiers').contains(document.activeElement)) return;
    if (S.tiers.some((t,i) => i && t.pct < S.tiers[i-1].pct)) {
      S.tiers.sort((a,b) => a.pct-b.pct);
      tierRows(); calc();
    }
  });
});
let undo;
document.addEventListener('click', async (e) => {
  const t = e.target, b = t.closest('button'), toClass = t.closest('[data-to-class]')?.dataset.toClass;
  if (toClass) try { window.plausible?.('Sales Planner To Class', { props: { view, place: toClass } }); window.fbq?.('trackCustom', 'SalesPlannerToClass', { content_name: `${toClass}_${view}` }); } catch { /* tracking must never break the link */ }
  if ($('sp-menu').open && (!$('sp-menu').contains(t) || t.closest('nav a'))) $('sp-menu').open = false;
  if (!b || !b.closest('.sp')) return;
  const { delt, delp, delrole, list, addcrew } = b.dataset;
  if (!('print' in b.dataset) && b.id !== 'reset') track();
  if (delt) {
    S.tiers.splice(delt,1); tierRows(); calc(); ($('tf'+delt) || $('addt')).focus();
  } else if (delp) {
    S.team.splice(delp,1); teamRows(); calc(); ($('p'+delp) || $('addp')).focus();
  } else if (delrole) {
    const crew = list === 'c';
    (crew ? S.crew : S.lays[S.li].rows).splice(delrole,1);
    roleRows(crew); calc();
    ($(list+delrole+'name') || (crew ? document.querySelector('[data-addcrew]') : $('addr'))).focus();
  } else if (addcrew) {
    const presets = [...demo().crew, role('แอดมินขายออนไลน์',1,18000,2000,'case',200), role('ตำแหน่งใหม่',1,0,0,'none',0)];
    S.crew.push(presets[addcrew]); roleRows(true); calc(); $(`c${S.crew.length-1}name`).focus();
  } else if (b.id === 'addt') {
    const l = S.tiers.at(-1) || { pct:0, rate:0 };
    S.tiers.push({pct: Math.min(1000,l.pct+20), rate: Math.min(100,l.rate+1)});
    tierRows(); calc(); $(`tf${S.tiers.length-1}`).select();
  } else if (b.id === 'resett') { S.tiers = demo().tiers; tierRows(); calc(); }
  else if (b.id === 'addp') { S.team.push({ name: `เซลล์ ${S.team.length+1}`, sales: S.team.at(-1).sales }); teamRows(); calc(); $(`s${S.team.length-1}`).focus(); }
  else if (b.id === 'addr') { const r = S.lays[S.li].rows; r.push(role('ตำแหน่งใหม่', 1, S.base, S.oth, 'team', 1)); roleRows(); calc(); $(`r${r.length-1}name`).focus(); }
  else if ('print' in b.dataset) window.print();
  else if (b.id === 'ai-keep' || b.id === 'ai-drop') {
    const drop = b.id === 'ai-drop';
    if (!drop && !save(S)) { $('ai-say').textContent = 'เบราว์เซอร์นี้บันทึกตัวเลขให้ไม่ได้ ตัวเลขจาก AI จึงยังอยู่เฉพาะในแท็บนี้'; return; }
    leaveTab(); fromAi = false; if (drop) { ({ S } = load()); undo = null; $('reset').textContent = RESET; }
    kept = JSON.stringify(S);
    rows(); aiBar(); $(`h-${view}`).focus({ preventScroll: true });
  }
  else if (b.id === 'reset') { if (undo) { S = undo; undo = null; } else { undo = S; S = demo(); } b.textContent = undo ? 'เลิกทำ เอาตัวเลขเดิมกลับมา' : RESET; rows(); }
  else if (b.id === 'copy') {
    const { A, B } = comparison, text = ['สรุปต้นทุนทีมขายต่อเดือน', $('verdict').textContent, `เซลล์ ${S.team.length} คน ยอดรวม ${fmt(A.x)} บาท`, '', `Flat rate ${pct(S.flat)}%`, `ค่าคอมรวม ${fmt(A.com)} บาท`, `บริษัทจ่ายรวม ${fmt(A.pay)} บาท`, '', `ขั้นบันได (${S.mode === 'all' ? 'คิดทั้งยอด' : 'คิดเฉพาะส่วนที่เกิน'})`, `ค่าคอมรวม ${fmt(B.com)} บาท`, `บริษัทจ่ายรวม ${fmt(B.pay)} บาท`, '', $('verdict2').textContent, '', `คำนวณที่ ${location.origin}${location.pathname}`].join('\n');
    try { await navigator.clipboard.writeText(text); $('msg').textContent = 'คัดลอกแล้ว'; } catch { $('msg').textContent = 'เบราว์เซอร์ไม่ให้คัดลอก กรุณาแคปหน้าจอแทน'; }
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('sp-menu').open) { $('sp-menu').open = false; $('sp-menu').querySelector('summary').focus(); } });
const at = (e) => { const r = $('ch').getBoundingClientRect(), v = ((e.clientX - r.left - geo.L) / geo.w) * xmax, s = +$('xr').step; S.x = Math.round(Math.min(xmax, Math.max(0, v)) / s) * s; fill(); calc(); track(); };
let drag = false;
$('ch').addEventListener('pointerdown', (e) => { drag = true; try { $('ch').setPointerCapture(e.pointerId); } catch { /* old browser */ } at(e); });
$('ch').addEventListener('pointermove', (e) => { if (drag) at(e); });
for (const k of ['pointerup', 'pointercancel']) $('ch').addEventListener(k, () => { drag = false; });
