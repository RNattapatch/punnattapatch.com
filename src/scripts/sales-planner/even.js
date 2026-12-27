import { teamBooks } from './plan.js';
import { teamPlan } from './territory.js';
import './even.css';

const field = (key, label, unit) => `
  <label class="sp-field" for="e-${key}">
    <span>${label}</span>
    <span class="sp-in"><input id="e-${key}" data-s="${key}" data-n inputmode="${unit === '%' ? 'decimal' : 'numeric'}" autocomplete="off" enterkeyhint="done"><i>${unit}</i></span>
  </label>`;

// Pick readable tick intervals without clipping the farthest point.
function axis(max, count) {
  const power = 10 ** Math.floor(Math.log10(max / count));
  const step = power * [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((v) => v * power * count >= max);
  const n = Math.ceil(max / step);
  return { max: n * step, values: Array.from({ length: n + 1 }, (_, i) => i * step) };
}

export function setupEven({ getState, getPlans, $, fmt, pct, esc, calc, track, books }) {
  let ledger, xAxis, marker, moving = false;
  const resize = new ResizeObserver(draw);
  const baht = (v) => `${fmt(v)} บาท`;
  const selected = () => getState().pp === 'flat' ? getPlans().F : getPlans().T;
  const trial = () => getState().sim ?? ledger.now.x;

  function render() {
    resize.disconnect();
    marker = ledger = null;
    $('view-breakeven').innerHTML = `
      <div class="sp-title"><h1 id="h-breakeven" tabindex="-1">ยอดขายขั้นต่ำ</h1><button type="button" class="sp-btn" data-print>พิมพ์ผล</button></div>
      <p class="sp-say" id="e-answer" data-answer aria-live="polite"></p>
      <p id="e-scope" class="sp-note">ยอดนี้ครอบคลุมเฉพาะต้นทุนทีมขาย เพราะคุณยังไม่ได้รวมค่าเช่า เงินเดือนพนักงานออฟฟิศ และค่าใช้จ่ายอื่นของบริษัท</p>
      <div class="ev-work">
        <div class="sp-card">
          <h2>กำไรและค่าใช้จ่าย</h2>
          ${field('gm', 'กำไรขั้นต้น', '%')}
          ${field('extra', 'ค่าใช้จ่ายคงที่อื่นของบริษัทต่อเดือน', 'บาท')}
          ${field('keep', 'กำไรที่อยากเหลือเทียบกับยอดขาย', '%')}
          <fieldset class="sp-seg"><legend>วิธีจ่ายค่าคอม</legend>
            <label><input type="radio" name="pp3" value="flat"><span data-pp="flat"></span></label>
            <label><input type="radio" name="pp3" value="stair"><span data-pp="stair"></span></label>
          </fieldset>
          <div class="ev-team">
            <h3>ต้นทุนทีมขายต่อเดือน</h3>
            <p id="e-team"></p>
            <a href="#cost">แก้ต้นทุนทีมขาย</a>
          </div>
          <div class="ev-target">
            <h3>เป้าขายต่อเดือน</h3>
            <p id="e-average"></p>
            <p id="e-profit"></p>
          </div>
        </div>
        <div class="sp-card ev-results">
          <h2 id="e-title"></h2>
          <figure>
            <div class="ev-key" aria-hidden="true"><span>กำไรขั้นต้น</span><span>ต้นทุนรวม</span><span id="e-unit"></span></div>
            <svg id="e-chart" role="img" aria-labelledby="e-title e-desc"></svg>
            <figcaption id="e-desc" class="sp-note"></figcaption>
          </figure>
          <div class="ev-trial">
            <label for="e-sim">ลองเปลี่ยนยอดขายของทีม</label>
            <span class="sp-in"><input id="e-sim" inputmode="numeric" autocomplete="off" enterkeyhint="done"><i>บาท</i></span>
          </div>
          <input type="range" id="e-range" min="0" step="1" aria-label="เลื่อนยอดขายของทีมต่อเดือน">
          <dl class="sp-dl ev-ledger">
            <div><dt>กำไรขั้นต้น</dt><dd id="e-gross"></dd></div>
            <div><dt>ต้นทุนรวม</dt><dd id="e-total"></dd></div>
            <div><dt id="e-result"></dt><dd id="e-left"></dd></div>
          </dl>
          <button type="button" class="sp-btn" id="e-reset">กลับไปใช้ยอดขายปัจจุบัน</button>
        </div>
      </div>
      <div class="sp-card ev-study">
        <h2 id="e-margin-title"></h2>
        <div class="ev-bar sp-note"><span>กำไรขั้นต้น</span><span>ยอดขายขั้นต่ำต่อเดือน (บาท)</span></div>
        <div id="e-bars"></div>
      </div>
      <a class="sp-btn sp-primary" href="#activity">ดูว่าแผนกิจกรรมการขายถึงยอดขั้นต่ำไหม</a>`;

    const input = $('e-sim');
    input.addEventListener('input', () => change(Math.min(1e10, Math.max(0, parseFloat(input.value.replaceAll(',', '')) || 0))));
    input.addEventListener('blur', () => { input.value = fmt(trial()); });
    $('e-range').addEventListener('input', (e) => change(+e.target.value));
    $('e-reset').addEventListener('click', () => change(null));
    resize.observe($('e-chart'));
  }

  function change(value) {
    getState().sim = value;
    track();
    // Keep the scale still under a moving thumb. Expand only for a larger typed value.
    moving = value !== null && value <= xAxis.max;
    try { calc(); } finally { moving = false; }
  }

  function showTrial() {
    const x = trial(), { gross, pay, left } = ledger.at(x), range = $('e-range');
    if (document.activeElement !== $('e-sim')) $('e-sim').value = fmt(x);
    range.max = xAxis.max;
    range.value = x;
    range.setAttribute('aria-valuetext', baht(x));
    range.style.setProperty('--at', `${100 * x / xAxis.max}%`);
    $('e-gross').textContent = baht(gross);
    $('e-total').textContent = baht(pay + getState().extra);
    $('e-result').textContent = left < -0.5 ? 'ขาดทุน' : 'กำไรที่เหลือ';
    $('e-left').textContent = baht(Math.abs(left));
    $('e-left').parentElement.classList.toggle('loss', left < -0.5);
    marker?.();
  }

  function refresh() {
    if (moving) return showTrial();
    const s = getState();
    ledger = books();
    const { now, even, heads, goal } = ledger;
    const answer = $('e-answer'), minimum = Math.ceil(even), gap = now.x - minimum;
    if (even === null) {
      answer.textContent = `ตอนนี้บริษัท${now.left < -0.5 ? 'ขาดทุน' : 'เหลือกำไร'}เดือนละ ${baht(Math.abs(now.left))} ${now.left < -0.5 ? 'และถึง' : 'แต่พอ'}ทีมขายได้มากขึ้น ค่าคอมและค่าตอบแทนทีมก็จะกินกำไรขั้นต้นจนหมด บริษัทจึงต้องเพิ่มอัตรากำไรขั้นต้นหรือลดอัตราค่าคอม`;
    } else if (even === 0) {
      answer.textContent = 'คุณยังไม่ได้ใส่ต้นทุนคงที่ บริษัทจึงยังไม่มียอดขายขั้นต่ำที่ต้องทำให้ได้';
    } else {
      answer.innerHTML = `ทีมนี้ต้องขายให้ได้เดือนละ <strong>${esc(baht(minimum))}</strong> บริษัทจึงไม่ขาดทุน`;
    }
    $('e-scope').hidden = s.extra !== 0;
    $('e-team').textContent = `ทีมขาย ${fmt(heads)} คน มีต้นทุน ${baht(now.pay)} ที่ยอดขาย ${baht(now.x)}`;
    $('e-average').hidden = !even;
    $('e-average').textContent = `เซลล์ ${s.team.length} คน ต้องขายให้ได้เฉลี่ยคนละ ${baht(Math.ceil(minimum / s.team.length))} บริษัทจึงคุ้มทุน`;
    $('e-profit').textContent = goal === null
      ? `พอทีมขายได้มากขึ้น บริษัทจะเหลือกำไรไม่ถึง ${pct(s.keep)}% ของยอดขาย เพราะกำไรขั้นต้นหลังหักค่าคอมและค่าตอบแทนทีมไม่พอ`
      : `ถ้าบริษัทอยากเหลือกำไร ${pct(s.keep)}% ของยอดขาย ทีมต้องขายให้ได้ ${baht(Math.ceil(goal))}`;
    $('e-title').textContent = even === null ? (now.left < -0.5 ? 'ค่าคอมและค่าตอบแทนทีมสูงเกินอัตรากำไรขั้นต้น' : 'ยอดขายปัจจุบันยังมีกำไร แต่ถ้าขายเพิ่มมากๆ บริษัทจะขาดทุน')
      : !even ? 'บริษัทไม่มีต้นทุนคงที่ที่ต้องชดเชย'
      : !gap ? 'ยอดขายปัจจุบันถึงจุดคุ้มทุนพอดี'
      : `ยอดขายปัจจุบัน${gap > 0 ? 'สูง' : 'ต่ำ'}กว่าจุดคุ้มทุน ${baht(Math.abs(gap))}`;
    $('e-desc').textContent = now.x
      ? 'กราฟนี้ใช้สัดส่วนยอดขายของเซลล์แต่ละคนตามยอดขายปัจจุบัน'
      : 'ทีมยังไม่มียอดขาย กราฟนี้จึงแบ่งยอดให้เซลล์ทุกคนเท่ากัน';
    xAxis = axis(Math.max(1e4, now.x, minimum) * 1.2, 6);
    if (trial() > xAxis.max) xAxis = axis(trial(), 6);
    margins();
    draw();
    showTrial();
  }

  function margins() {
    const s = getState(), sales = s.team.map((p) => p.sales);
    const values = [-10, -5, 0, 5, 10].map((delta) => {
      const gm = +(s.gm + delta).toFixed(10);
      if (gm <= 0 || gm > 100) return null;
      const even = delta ? teamBooks(selected(), sales, s.crew, { ...s, gm }).even : ledger.even;
      return { gm, delta, need: even === null ? null : Math.ceil(even) };
    }).filter(Boolean);
    const other = values.find((v) => v.delta === -5) ?? values.find((v) => v.delta === 5);
    const now = ledger.even === null ? null : Math.ceil(ledger.even);
    const label = `ถ้ากำไรขั้นต้น${other.delta < 0 ? 'ลด' : 'เพิ่ม'}จาก ${pct(s.gm)}% เป็น ${pct(other.gm)}%`;
    $('e-margin-title').textContent = other.need === null ? `${label} บริษัท${now === null ? 'ก็ยัง' : 'จะ'}ไม่มียอดขายขั้นต่ำที่กันขาดทุนได้`
      : now === null ? `${label} ทีมจะคุ้มทุนที่ยอดขาย ${baht(other.need)}`
      : now === other.need ? `${label} ยอดขายขั้นต่ำก็ยังเท่าเดิม`
      : `${label} ยอดขายขั้นต่ำจะ${other.need > now ? 'เพิ่มขึ้น' : 'ลดลง'} ${baht(Math.abs(other.need - now))}`;
    const max = Math.max(1, ...values.map((v) => v.need));
    $('e-bars').innerHTML = values.map(({ gm, delta, need }) => `
      <div class="ev-bar${delta ? '' : ' ev-present'}">
        <span>${esc(pct(gm))}%${delta ? '' : ' ปัจจุบัน'}</span>
        ${need === null ? '<span>ขายเพิ่มแล้วกลับขาดทุน</span>' : `
          <i aria-hidden="true" style="width:${need / max * 100}%"></i><span>${esc(fmt(need))}</span>`}
      </div>`).join('');
  }

  function draw() {
    const svg = $('e-chart'), w = svg.clientWidth, h = svg.clientHeight;
    if (!w || !ledger) return;
    const s = getState(), { at, even, now } = ledger, end = xAxis.max;
    const shares = s.team.map(({ sales }) => now.x ? sales / now.x : 1 / s.team.length);
    const xs = new Set([now.x, ...Array.from({ length: 81 }, (_, i) => end * (i / 80))]);
    if (even) xs.add(even);
    // Follow each seller's actual threshold. Whole-sales commissions jump at that point.
    for (const { from } of teamPlan(selected(), shares)) {
      if (!from || from > end) continue;
      xs.add(from * (1 - 1e-12));
      xs.add(from);
      xs.add(Math.min(end, from * (1 + 1e-12)));
    }
    const points = [...xs].sort((a, b) => a - b).map(at);
    const cost = (p) => p.pay + s.extra;
    const yAxis = axis(Math.max(1, ...points.map((p) => Math.max(p.gross, cost(p)))), 4);
    const scale = (max) => max >= 1e12 ? [1e12, 'ล้านล้านบาท'] : max >= 1e9 ? [1e9, 'พันล้านบาท'] : max >= 1e6 ? [1e6, 'ล้านบาท'] : [1, 'บาท'];
    const [ux, xUnit] = scale(end), [uy, yUnit] = scale(yAxis.max);
    $('e-unit').textContent = `(${yUnit})`;
    const tick = (v, unit) => v && (unit > 1 || v < 10) ? (+((v / unit).toFixed(3))).toLocaleString('en-US') : fmt(v);
    const L = 12 + 8 * Math.max(...yAxis.values.map((v) => tick(v, uy).length));
    const R = w - 8, bottom = h - 72;
    const X = (v) => L + v / end * (R - L);
    const near = even && (w < 440 || Math.abs(X(now.x) - X(even)) < 188);
    const top = near ? 56 : 36;
    const Y = (v) => bottom - v / yAxis.max * (bottom - top);
    const path = (f) => points.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(2)} ${Y(f(p)).toFixed(2)}`).join('');
    const label = (x, y, str, cls = '', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(str)}</text>`;
    const guide = (x, y1, y2, cls) => `<path class="${cls}" d="M${x} ${y1}V${y2}"/>`;

    // Whole-sales mode may briefly cross back into a loss before the final crossing.
    const spans = [];
    const band = (from, to, sign) => {
      if (from === to) return;
      if (spans.at(-1)?.sign === sign) spans.at(-1).to = to;
      else spans.push({ from, to, sign });
    };
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (a.left * b.left < 0) {
        const split = a.x + (b.x - a.x) * a.left / (a.left - b.left);
        band(a.x, split, Math.sign(a.left));
        band(split, b.x, Math.sign(b.left));
      } else band(a.x, b.x, Math.sign(a.left + b.left));
    }
    let chart = '';
    for (const { from, to, sign } of spans) {
      const width = X(to) - X(from);
      chart += `<rect x="${X(from)}" y="${top}" width="${width}" height="${bottom + 24 - top}" class="${sign < 0 ? 'ev-loss' : 'ev-gain'}"/>`;
      if (width > 44) chart += label(X((from + to) / 2), bottom + 17, sign < 0 ? 'ขาดทุน' : sign ? 'มีกำไร' : 'คุ้มทุน', 'ev-zone');
    }
    for (const v of yAxis.values) {
      chart += `<path class="ev-grid" d="M${L} ${Y(v)}H${R}"/>` + label(L - 8, Y(v) + 4, tick(v, uy), '', 'end');
    }
    const ticks = xAxis.values, gap = (R - L) / (ticks.length - 1);
    const every = Math.ceil((8 * Math.max(...ticks.map((v) => tick(v, ux).length)) + 16) / gap);
    ticks.forEach((v, i) => {
      if (v && v !== end && (i % every || i + every > ticks.length - 1)) return;
      chart += label(X(v), bottom + 42, tick(v, ux), '', v === end ? 'end' : v ? 'middle' : 'start');
    });
    chart += label((L + R) / 2, h - 6, `ยอดขายของทีมต่อเดือน (${xUnit})`);
    chart += `<path class="ev-cost" d="${path(cost)}"/><path class="ev-gross" d="${path((p) => p.gross)}"/>`;
    const pin = (x, y, str, cls) => {
      const half = 4 * str.length;
      return label(Math.max(half, Math.min(w - half, x)), y, str, cls);
    };
    if (even) {
      const x = X(even), y = Y(at(even).gross);
      chart += guide(x, 24, y, 'ev-break') + `<circle cx="${x}" cy="${y}" r="6" class="ev-cross"/>`;
      chart += pin(x, 16, `คุ้มทุน ${baht(Math.ceil(even))}`, 'ev-threshold');
    }
    const x = X(now.x);
    chart += guide(x, near ? 44 : 24, bottom, 'ev-current');
    chart += pin(x, near ? 38 : 16, `ปัจจุบัน ${baht(now.x)}`, 'ev-present-label');
    svg.innerHTML = chart + '<g id="e-marker"></g>';
    marker = () => {
      const p = at(trial()), x = X(p.x);
      $('e-marker').innerHTML = (now.x === p.x ? '' : guide(x, top, bottom, 'ev-sim')) +
        `<circle class="ev-gross-dot" cx="${x}" cy="${Y(p.gross)}" r="5"/>
         <rect class="ev-cost-dot" x="${x - 5}" y="${Y(cost(p)) - 5}" width="10" height="10"/>`;
    };
    marker();
  }

  return { render, refresh, draw };
}
