import { costZone, payZone } from './territory.js';
import { REGIONS } from '../../data/sales-planner.js';
import './zones.css';

const HUE = ['#dd4155', '#2675bb', '#178374', '#df8a12', '#9263b6', '#239db3', '#964835', '#546932'];
const AREA = { all: [-12, -16, 566, 1032], bkk: [123, 362, 168, 144], n: [-6, -6, 303, 406], ne: [222, 134, 326, 307], e: [197, 402, 175, 210], s: [26, 528, 290, 478] };
const FLOOR = { days: 1, hours: 4, meet: 10, speed: 20, trip: 1 };
const letter = (i) => String.fromCharCode(65 + i);
const legs = (z, com) => [[z.fixed, 'base'], [z.road, 'navy'], [z.stay, 'hotel'], [com, 'stair']];

export function setupZones({ getState, $, all, fmt, p1, esc, num, dl, seg, cell, minus, calc, track, rows, getPlans }) {
  const page = $('view-territory'), map = $('map'), region = $('z-region-name');
  const sign = (v) => v === 0 ? 'เท่าเดิม' : v < 0 ? `ลด ${p1(-v)}%` : `เพิ่ม ${p1(v)}%`;
  const zoneName = (i) => `เขต ${i + 1} ${esc(getState().zones[i].name)}`;
  const home = () => Math.max(0, P.findIndex((p) => p.name === getState().home));
  let G, P, loading = false, seen = null, handoff;

  async function loadMap() {
    if (loading) return;
    loading = true;
    try {
      G = (await import('../../data/sales-territory.json')).default;
    } catch {
      $('maperr').hidden = false;
      $('tsay').textContent = 'ระบบยังคำนวณค่าเดินทางไม่ได้เพราะไม่มีข้อมูลแผนที่';
      return;
    } finally {
      loading = false;
    }
    $('maperr').hidden = true;
    P = G.provinces.map((p) => ({
      ...p, biz_pct: (p.biz_now / p.biz_prev - 1) * 100, mfg_pct: (p.mfg_now / p.mfg_prev - 1) * 100,
    }));
    $('z-home').innerHTML = P.map((p) => `<option>${p.name}</option>`).join('');
    map.innerHTML = `<g>${P.map((p, i) => `<path d="${p.d}" data-i="${i}"/>`).join('')}</g><g class="tx"></g>`;
    render();
    if (!page.hidden) refresh();
  }

  function render() {
    seen = null;
    $('z-color').value = 'zone';
    $('z-area').value = 'all';
    if (G) $('z-home').value = P[home()].name;
    zoneRows();
    provRows();
  }

  function zoneRows() {
    const S = getState();
    $('zones').innerHTML = S.zones.map((z, i) => {
      const input = (k, label) => `<label class="sp-field"><span>${label}</span>
        <input id="z${i}${k}" data-z="${i}" data-k="${k}" inputmode="${k === 'name' ? 'text' : 'numeric'}"
          autocomplete="off" enterkeyhint="done" maxlength="${k === 'name' ? 40 : 16}" value="${k === 'name' ? esc(z.name) : fmt(z[k])}"></label>`;
      return `<article class="sp-zone" style="--zone:${HUE[i]}">
        <button type="button" class="z-pick" data-pickz="${i}" aria-controls="z-body${i}" aria-expanded="false">
          <span class="z-chip">${i + 1}</span><span class="z-label"></span><span class="z-count"></span>
        </button>
        <div id="z-body${i}" class="z-body" hidden>
          <div class="z-tools">
            ${input('name', 'ชื่อเขต')}
            <button type="button" class="sp-btn z-remove" data-delz="${i}" aria-label="ลบเขต ${i + 1}"${S.zones.length < 2 ? ' disabled' : ''}>ลบเขต</button>
          </div>
          <div class="sp-grid">
            <div class="z-step" role="group" aria-label="จำนวนเซลล์ในเขต ${i + 1}">
              <span>เซลล์ (คน)</span>
              <div>
                <button type="button" class="sp-btn" data-step="-1" aria-label="ลดจำนวนเซลล์">−</button>
                <span class="z-reps"></span>
                <button type="button" class="sp-btn" data-step="1" aria-label="เพิ่มจำนวนเซลล์">+</button>
              </div>
            </div>
            ${input('visits', 'ครั้งที่เข้าพบต่อเดือน')}
            ${input('sell', 'เป้าต่อเดือน (บาท)')}
            <label class="sp-field"><span>เซลล์เริ่มวิ่งจาก</span>
              <select id="z${i}local" data-z="${i}" data-k="local"><option value="">บริษัท</option><option value="1"${z.local ? ' selected' : ''}>บ้านในพื้นที่</option></select>
            </label>
          </div>
          <div class="z-result"></div>
          <details class="sp-more z-routes"><summary>ดูจังหวัดและจำนวนครั้งที่เข้าพบ</summary><div></div></details>
        </div>
      </article>`;
    }).join('');
    const full = S.zones.length >= HUE.length;
    $('addz').disabled = full;
    $('z-region').hidden = full;
    $('z-max').hidden = !full;
    updateRegions();
  }

  function unassigned(name) {
    return REGIONS[name].filter((p) => getState().of[p] === undefined);
  }

  function updateRegions() {
    const selected = region.value;
    region.innerHTML = Object.keys(REGIONS).map((name) => {
      const n = unassigned(name).length;
      return `<option value="${name}"${n ? '' : ' disabled'}>${name} (${n})</option>`;
    }).join('');
    if (selected && unassigned(selected).length) region.value = selected;
    $('z-region-add').disabled = !region.value;
  }

  function assign(name, index) {
    const S = getState();
    if (index === undefined) delete S.of[name];
    else S.of[name] = index;
    seen = P.findIndex((p) => p.name === name);
    // Preserve the keyboard user's position in the province list.
    const select = $(`pz${seen}`);
    if (select) select.value = index ?? '';
    updateRegions();
    calc();
  }

  function provRows() {
    if (!G || !$('provmore').open) return;
    const S = getState(), h = home(), key = $('z-sort').value;
    const val = (i) => key === 'km' ? -G.km[h][i] : key === 'estates' ? P[i].estates.length : P[i][key];
    const change = (v) => cell('เทียบปีก่อน', sign(v), v < 0 ? 'num loss' : 'num');
    $('provs').tBodies[0].innerHTML = P.map((_, i) => i).sort((a, b) => val(b) - val(a)).map((i) => {
      const p = P[i], z = S.of[p.name];
      const options = S.zones.map((x, j) =>
        `<option value="${j}"${j === z ? ' selected' : ''}>${j + 1} ${esc(x.name)}</option>`).join('');
      const select = `<select id="pz${i}" data-prov="${p.name}" aria-label="เขตของ${p.name}">
        <option value="">ไม่มีเขต</option>${options}
      </select>`;
      return `<tr>
        ${cell('จังหวัด', `<b>${p.name}</b>`)}${cell('เขต', select)}
        ${cell('โรงงาน', fmt(p.factories), 'num')}${cell('นิคม', p.estates.length, 'num')}
        ${cell('ธุรกิจ', fmt(p.biz_now), 'num')}${change(p.biz_pct)}
        ${cell('ภาคการผลิต', fmt(p.mfg_now), 'num')}${change(p.mfg_pct)}
        ${cell('ห่างจากบริษัท', `${fmt(G.km[h][i])} กม.`, 'num')}
      </tr>`;
    }).join('');
  }

  function showProv(i) {
    const S = getState(), p = P[i], z = S.of[p.name];
    const by = $('z-color').value, readout = $('z-readout');
    const label = z === undefined ? 'ยังไม่มีเขต' : `เขต ${z + 1}`;
    const value = by.endsWith('_pct') ? sign(p[by]) : by === 'estates' ? `นิคม ${p.estates.length} แห่ง` : by === 'zone' ? label : fmt(p[by]);
    readout.hidden = false;
    readout.innerHTML = `<b>${p.name}</b><span>${value}</span>`;
    $('z-prov-title').textContent = `ข้อมูล${p.name} (${label})`;
    $('prov').innerHTML = `<dl class="sp-dl">${dl([
      ['เขตของเซลล์', z === undefined ? label : zoneName(z)],
      ['โรงงาน', `${fmt(p.factories)} แห่ง`],
      ['ธุรกิจ', `${fmt(p.biz_now)} ราย <small>${sign(p.biz_pct)}</small>`],
      ['ภาคการผลิต', `${fmt(p.mfg_now)} ราย <small>${sign(p.mfg_pct)}</small>`],
      ['ภาคการค้า', `${fmt(p.trade_now)} ราย`],
      ['ห่างจากบริษัท', `${fmt(G.km[home()][i])} กม.`],
    ])}</dl>
    <p class="sp-note">จำนวนธุรกิจและผู้ผลิตในปี 2568 เทียบกับปี 2567</p>
    ${p.estates.length ? `<p><b>นิคม ${p.estates.length} แห่ง</b> ${esc(p.estates.join(', '))}</p>` : '<p>กนอ. ไม่ได้ระบุชื่อนิคมในจังหวัดนี้</p>'}
    ${p.sez ? `<p class="sp-note">บางพื้นที่ของจังหวัดอยู่ใน ${esc(p.sez)}</p>` : ''}`;
  }

  // A single numbered callout per zone keeps tiny adjacent provinces tappable.
  // In regional views there is room for the individual seller letters as well.
  function overviewLabels(scale) {
    const S = getState(), unit = 1 / scale;
    const middle = AREA.all[0] + AREA.all[2] / 2;
    const rightEdge = middle + map.clientWidth / 2 * unit, leftEdge = middle * 2 - rightEdge;
    const compact = map.clientWidth - AREA.all[2] * scale < 128;
    const half = compact ? 13 : 27;
    const anchors = S.zones.flatMap((_, z) => {
      const parts = P.filter(p => S.of[p.name] === z);
      if (!parts.length) return [];
      const x = parts.reduce((s, p) => s + p.x, 0) / parts.length;
      const y = parts.reduce((s, p) => s + p.y, 0) / parts.length;
      const distance = p => Math.hypot(x - p.x, y - p.y);
      const point = parts.reduce((a, b) => distance(a) < distance(b) ? a : b);
      return [{ z, point, right: point.x > 238 && (point.y < 550 || point.y > 780) }];
    }).sort((a, b) => a.point.y - b.point.y);
    const prev = { true: -Infinity, false: -Infinity };
    return anchors.map(({ z, point, right }, i) => {
      const offset = (half + 8) * unit;
      const x = right ? rightEdge - offset : leftEdge + offset;
      const remaining = anchors.slice(i + 1).filter(a => a.right === right).length;
      const y = Math.min(1000 - (remaining * 36 + 8) * unit, Math.max(point.y, prev[right] + 36 * unit));
      prev[right] = y;
      return `<g class="z-flag">
        <line x1="${x}" y1="${y}" x2="${point.x}" y2="${point.y}" stroke="${HUE[z]}" stroke-width="${1.5 * unit}"/>
        <circle cx="${point.x}" cy="${point.y}" r="${3.5 * unit}" fill="${HUE[z]}" stroke="white" stroke-width="${unit}"/>
        <g transform="translate(${x} ${y}) scale(${unit})">
          <rect x="${-half}" y="-14" width="${2 * half}" height="28" rx="6" fill="${z === S.tz ? 'var(--pun-navy)' : 'white'}" stroke="${HUE[z]}" stroke-width="2"/>
          <text y="1" style="font-size:14px;stroke:none;fill:${z === S.tz ? 'white' : 'var(--pun-navy)'}">${compact ? '' : 'เขต '}${z + 1}</text>
        </g>
      </g>`;
    }).join('');
  }

  function drawMap(Z) {
    const S = getState(), by = $('z-color').value, area = $('z-area').value, v = AREA[area];
    const heat = by !== 'zone', val = (p) => by === 'estates' ? p.estates.length : p[by];
    const top = heat ? Math.sqrt(Math.max(...P.map(val))) : 1;
    const who = (i, z) => Z[z]?.team.flatMap((r, k) => r.stops.some((x) => x.i === i) ? [k] : []) || [];
    const mix = (c, k) => `color-mix(in srgb, ${c} ${Math.round(k)}%, #fff)`;
    const color = (p, i, z) => {
      if (by.endsWith('_pct')) return mix(val(p) < 0 ? '#ba3347' : '#126875', 8 + Math.min(1, Math.abs(val(p)) / 6) * 80);
      if (heat) return val(p) ? mix('#1f5fa8', 6 + Math.sqrt(val(p)) / top * 88) : '#fff';
      return z === undefined ? '#fff' : mix(HUE[z], Math.max(36, (z === S.tz ? 100 : 76) - (who(i, z)[0] || 0) * 12));
    };
    map.setAttribute('viewBox', v.join(' '));
    map.classList.toggle('zoomed', area !== 'all');
    map.parentElement.classList.toggle('overview', area === 'all');
    all('path', map).forEach((e, i) => {
      const z = S.of[P[i].name];
      e.style.fill = color(P[i], i, z);
      e.classList.toggle('unassigned', !heat && z === undefined);
      e.classList.toggle('on', !heat && z === S.tz);
    });
    const scale = Math.min(map.clientWidth / v[2], map.clientHeight / v[3]);
    if (!scale) return;
    map.lastElementChild.innerHTML = !heat && area === 'all' ? overviewLabels(scale) : P.map((p, i) => {
      const z = S.of[p.name], n = val(p);
      const t = heat
        ? by.endsWith('_pct') ? `${n > 0 ? '+' : ''}${p1(n)}%` : n ? fmt(n) : ''
        : z === undefined ? '' : `${z + 1}${S.zones[z].reps > 1 ? who(i, z).map(letter).join('') : ''}`;
      if (!t || p.r * scale < 3 + t.length * 3.5) return '';
      return `<text x="${p.x}" y="${p.y}" style="font-size:${14 / scale}px;stroke-width:${3 / scale}">${t}</text>`;
    }).join('');
    $('maphelp').innerHTML = !heat
      ? `<b class="z-chip" style="--zone:${HUE[S.tz]}">${S.tz + 1}</b><span>คุณแตะจังหวัดเพื่อเพิ่มเข้า<b>${zoneName(S.tz)}</b> แล้วแตะซ้ำเพื่อเอาออกได้</span>`
      : by.endsWith('_pct')
        ? 'สีเขียวแสดงจังหวัดที่มีจำนวนเพิ่มขึ้นจากปี 2567 ส่วนสีแดงแสดงจังหวัดที่มีจำนวนลดลง'
        : 'จังหวัดที่มีจำนวนมากกว่าจะแสดงสีเข้มกว่า คุณเปลี่ยนสีกลับเป็นเขตของเซลล์เพื่อแก้เขตได้';
  }

  function drawZone(e, i, list, z, pay, days, h) {
    const S = getState(), selected = i === S.tz, row = S.zones[i];
    e.classList.toggle('on', selected);
    e.querySelector('[data-pickz]').setAttribute('aria-expanded', String(selected));
    e.querySelector('.z-label').textContent = row.name || `เขต ${i + 1}`;
    e.querySelector('.z-count').textContent = `รวม ${list.length} จังหวัด`;
    e.querySelector('.z-body').hidden = !selected;
    if (!selected) return;
    e.querySelector('.z-reps').textContent = row.reps;
    e.querySelector('[data-step="-1"]').disabled = row.reps <= 1;
    e.querySelector('[data-step="1"]').disabled = row.reps >= 6;
    const res = e.querySelector('.z-result'), routes = e.querySelector('.z-routes');
    routes.hidden = !z;
    if (!z) {
      res.textContent = 'เขตนี้ยังไม่มีจังหวัด คุณเพิ่มจังหวัดได้จากแผนที่หรือตาราง';
      return;
    }
    const sum = (k) => list.reduce((s, j) => s + (k === 'estates' ? P[j].estates.length : P[j][k]), 0);
    routes.querySelector('div').innerHTML = z.team.map((r, k) =>
      `<p><b>เซลล์ ${i + 1}${z.reps > 1 ? letter(k) : ''}</b>
        ${r.stops.map((x) => `<span class="nb">${P[x.i].name} ${x.v} ครั้ง</span>`).join(' ')}
        ${r.base !== h ? `<span class="nb">เริ่มจาก${P[r.base].name}</span>` : ''}
        ${r.nights ? `<span class="nb">ออกต่างจังหวัด ${r.trips} รอบ ค้าง ${r.nights} คืน</span>` : ''}
      </p>`).join('') + `<p class="sp-note">เขตนี้มีโรงงาน ${fmt(sum('factories'))} แห่ง นิคม ${sum('estates')} แห่ง และธุรกิจ ${fmt(sum('biz_now'))} ราย</p>`;
    if (!z.reach) {
      res.innerHTML = '<p class="loss">เซลล์เดินทางไปกลับไม่ทัน คุณเพิ่มจำนวนวันที่ค้างได้ หรือให้เซลล์เริ่มจากบ้านในพื้นที่</p>';
      return;
    }
    res.innerHTML = `<dl class="sp-dl">${dl([
      ['วันวิ่งต่อคน', `<span class="${z.fit ? '' : 'loss'}">${fmt(Math.ceil(z.days - 1e-9))} จาก ${fmt(days)} วัน</span>`],
      ['ระยะทางต่อเดือน', `${fmt(z.km)} กม.`],
      ['บริษัทจ่ายต่อเดือน', `${fmt(pay.total)} บาท`],
      ['ยอดที่เริ่มคุ้มค่าจ้าง', pay.even === null ? 'ค่าคอมสูงเกินกำไร' : `${fmt(Math.ceil(pay.even))} บาท`],
    ])}</dl>
    ${z.fit ? '' : '<p class="loss">เซลล์วิ่งไม่ทัน คุณเพิ่มเซลล์ ลดจำนวนครั้ง หรือให้เซลล์เริ่มจากบ้านในพื้นที่ได้</p>'}
    ${row.visits < z.visits ? `<p>ระบบปรับเป็นเดือนละ ${z.visits} ครั้ง เพื่อให้เซลล์ทุกคนได้เข้าพบและไปครบทุกจังหวัด</p>` : ''}`;
  }

  function refresh() {
    if (!G) return loadMap();
    const S = getState(), { F, T } = getPlans();
    const a = { fixed: S.base + S.misc };
    for (const k of ['rate', 'hotel', 'near', 'days', 'hours', 'meet', 'speed', 'trip']) {
      a[k] = Math.max(FLOOR[k] || 0, S[k]);
    }
    const h = home(), weight = (i) => P[i][S.by], plan = S.pp === 'flat' ? F : T;
    const lists = S.zones.map((_, z) => P.flatMap((p, i) => S.of[p.name] === z ? [i] : []));
    const run = (i, more) => costZone({ ...S.zones[i], list: lists[i], ...more }, h, G.km, weight, a);
    const Z = S.zones.map((_, i) => run(i));
    const pay = Z.map((z) => z && payZone(z, plan, S.gm));
    const used = Z.map((_, i) => i).filter((i) => Z[i]);
    const tot = (f) => used.reduce((s, i) => s + f(Z[i], pay[i]), 0);
    const bad = used.filter((i) => !Z[i].reach);
    const slow = used.filter((i) => Z[i].reach && !Z[i].fit);
    all('.sp-zone', page).forEach((e, i) => drawZone(e, i, lists[i], Z[i], pay[i], a.days, h));
    drawMap(Z);
    showProv(seen ?? lists[S.tz][0] ?? h);
    const reps = tot((z) => z.reps), total = tot((_, p) => p.total), com = tot((_, p) => p.com);
    const road = tot((z) => z.road), stay = tot((z) => z.stay), sell = tot((z) => z.sell), left = tot((_, p) => p.left);
    const names = (l) => l.map((i, k) => `${k && k === l.length - 1 ? 'และ' : ''}เขต ${i + 1}`).join(' ');
    $('tsay').innerHTML = !used.length ? 'ระบบจะคำนวณค่าใช้จ่ายเมื่อคุณเลือกจังหวัดให้เขตแรก'
      : bad.length ? `เซลล์ใน${names(bad)} เดินทางไปกลับไม่ทัน ระบบจึงยังคิดค่าใช้จ่ายรวมไม่ได้`
      : `บริษัทจ่ายเดือนละ <strong>${fmt(total)} บาท</strong> ให้เซลล์ ${fmt(reps)} คนที่ดูแลพื้นที่ ${used.length} เขต`;
    const ready = used.length > 0 && !bad.length;
    $('tsay2').textContent = !ready ? 'ระบบยังคำนวณต้นทุนรวมทุกเขตไม่ได้'
      : `${slow.length ? `เซลล์ใน${names(slow)} ยังวิ่งไม่ทันตามแผน แต่` : ''}ถ้าทุกเขตขายได้ตามเป้ารวม ${fmt(sell)} บาท บริษัทจะ${left < 0 ? 'ขาดทุน' : 'เหลือกำไรขั้นต้น'}เดือนละ ${fmt(Math.abs(left))} บาทหลังจ่ายทีมขาย`;
    for (const id of ['tsplit', 'tdl', 'z-pay']) $(id).hidden = !ready;
    $('useteam').disabled = !ready;
    handoff = ready ? { Z, used, oth: S.misc + (road + stay) / reps } : null;
    if (ready) {
      $('tsplit').innerHTML = seg(legs({ fixed: reps * a.fixed, road, stay }, com));
      $('tdl').innerHTML = dl([
        ['<span class="key base">เงินเดือนและค่าใช้จ่ายอื่น</span>', `${fmt(reps * a.fixed)} บาท`],
        ['<span class="key navy">ค่าเดินทาง</span>', `${fmt(road)} บาท`],
        ['<span class="key hotel">ค่าที่พัก</span>', `${fmt(stay)} บาท`],
        ['<span class="key stair">ค่าคอม</span>', `${fmt(com)} บาท`],
        ['ต้นทุนเทียบเป้าขาย', sell ? `${p1((total / sell) * 100)}%` : 'ยังไม่มีเป้า'],
        ['บริษัทจ่ายต่อปี', `${fmt(total * 12)} บาท`],
      ]);
      $('tpay').tBodies[0].innerHTML = used.map((i) => {
        const z = Z[i], c = (pl) => fmt(payZone(z, pl, S.gm).com);
        return `<tr>
          ${cell('เขต', `<div><b>${zoneName(i)}</b> <small class="nb">เซลล์ ${z.reps} คน</small></div>`)}
          ${cell('เป้าขายต่อเดือน', fmt(z.sell), 'num')}
          ${cell('เดินทางและที่พัก', fmt(z.road + z.stay), 'num')}
          ${cell('ค่าคอม Flat rate', c(F), 'num')}
          ${cell('ค่าคอมขั้นบันได', c(T), 'num')}
          ${cell('บริษัทจ่ายรวม', fmt(pay[i].total), 'num')}
          ${cell('กำไรที่เหลือ', minus(pay[i].left), pay[i].left < -0.5 ? 'num loss' : 'num')}
        </tr>`;
      }).join('');
    }

    const options = lists[S.tz].length ? [1, 2, 3].flatMap((n) => [false, true].map((local) => {
      const row = S.zones[S.tz], z = row.reps === n && row.local === local ? Z[S.tz] : run(S.tz, { reps: n, local });
      return { z, n, local, ...payZone(z, plan, S.gm) };
    })) : [];
    compare(options, a.days);
  }

  // Compare the same sales target with one to three sellers and two starting points.
  function compare(options, days) {
    const title = $('cmp-title'), name = zoneName(getState().tz);
    $('z-compare').hidden = !options.length;
    if (!options.length) {
      title.textContent = 'คุณเทียบจำนวนเซลล์ได้เมื่อเขตนี้มีจังหวัดแล้ว';
      return;
    }
    const fit = options.filter((o) => o.z.fit).sort((x, y) => x.total - y.total);
    const best = fit.find((o) => !o.local && o.total <= fit[0].total * 1.03) || fit[0];
    const how = (o) => `เซลล์ ${o.n} คน ${o.local ? 'เริ่มจากบ้านในพื้นที่' : 'เริ่มจากบริษัท'}`;
    const max = Math.max(1, ...options.filter((o) => o.z.reach).map((o) => o.total));
    title.innerHTML = best ? `${name} ใช้${how(best)} ก็วิ่งทัน`
      : `${name} ใช้เซลล์ 3 คนก็ยังวิ่งไม่ทัน คุณอาจแบ่งพื้นที่นี้เป็นหลายเขต`;
    $('cmp').innerHTML = options.map((o) => {
      const note = !o.z.reach ? 'เซลล์ไปกลับไม่ทันในทริปเดียว'
        : `เซลล์ใช้ ${fmt(Math.ceil(o.z.days - 1e-9))} จาก ${fmt(days)} วันต่อคน${o.z.fit ? '' : ' จึงวิ่งไม่ทัน'}`;
      const parts = legs(o.z, o.com).map(([w, c]) => [w / max, c]);
      return `<div class="rw${o === best ? ' on' : ''}">
        <div><b>${how(o)}</b><small class="${o.z.fit ? '' : 'loss'}">${note}</small></div>
        <div class="sp-hbar" aria-hidden="true">${o.z.reach ? seg([...parts, [1 - o.total / max, '']]) : ''}</div>
        <span>${o.z.reach ? `${fmt(o.total)} <small>บาท</small>` : ''}</span>
      </div>`;
    }).join('');
  }

  function addZone(name, provinces = []) {
    const S = getState();
    if (S.zones.length >= HUE.length) return;
    S.tz = S.zones.push({ name, reps: 1, visits: 60, sell: S.cap, local: false }) - 1;
    for (const p of provinces) S.of[p] = S.tz;
    $('z-region').open = false;
    $('z-color').value = 'zone';
    $('z-area').value = 'all';
    seen = null;
    zoneRows();
    provRows();
    calc();
    $(`z${S.tz}name`).focus();
  }

  function deleteZone(index) {
    const S = getState();
    if (S.zones.length < 2) return;
    S.zones.splice(index, 1);
    S.of = Object.fromEntries(Object.entries(S.of)
      .filter(([, z]) => z !== index)
      .map(([p, z]) => [p, z > index ? z - 1 : z]));
    S.tz = Math.max(0, S.tz >= index ? S.tz - 1 : S.tz);
    seen = null;
    zoneRows();
    provRows();
    calc();
    page.querySelector(`[data-pickz="${S.tz}"]`).focus();
  }

  page.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b || b.hasAttribute('data-print')) return;
    const S = getState(), d = b.dataset;
    track();
    if (d.pickz !== undefined) {
      S.tz = +d.pickz;
      seen = null;
      $('z-color').value = 'zone';
      calc();
      b.scrollIntoView({ block: 'nearest' });
    } else if (d.step) {
      const row = S.zones[S.tz];
      row.reps = Math.max(1, Math.min(6, row.reps + Number(d.step)));
      calc();
      if (b.disabled) page.querySelector('.on .z-step button:enabled')?.focus();
    } else if (d.delz !== undefined) deleteZone(+d.delz);
    else if (b.id === 'z-retry') loadMap();
    else if (b.id === 'addz') addZone(`เขตใหม่ ${S.zones.length + 1}`);
    else if (b.id === 'z-region-add' && region.value) addZone(region.value, unassigned(region.value));
    else if (b.id === 'useteam' && handoff) {
      const { Z, used, oth } = handoff;
      S.oth = oth; // exact, like the targets below: rounding up can lift a seller over a commission step
      S.team = used.flatMap((i) => Z[i].team.map((r, k) => ({
        name: `เซลล์ ${i + 1}${Z[i].reps > 1 ? letter(k) : ''} ${S.zones[i].name}`.slice(0, 40),
        sales: r.sales,
      })));
      rows();
      location.hash = 'cost';
    }
  });

  page.addEventListener('input', ({ target: t }) => {
    const S = getState(), d = t.dataset;
    if (d.prov) return assign(d.prov, t.value === '' ? undefined : Number(t.value));
    if (d.z !== undefined) {
      const z = S.zones[d.z];
      if (d.k === 'name') z.name = t.value;
      else if (d.k === 'local') z.local = !!t.value;
      else z[d.k] = Math.round(num(t.value, d.k === 'visits' ? 500 : 1e10));
      calc();
    } else if (t.id === 'z-home') {
      S.home = t.value;
      provRows();
      calc();
    } else if (t.id === 'z-sort') provRows();
    else if (t.id === 'z-by') { getState().by = t.value; calc(); }
    else if (['z-color', 'z-area'].includes(t.id)) calc();
  });

  page.addEventListener('change', ({ target: t }) => {
    const { z, k } = t.dataset;
    if (z === undefined) return;
    if (k === 'name') provRows();
    else if (k !== 'local') t.value = fmt(getState().zones[z][k]);
  });

  map.addEventListener('click', ({ target }) => {
    if (target.dataset.i === undefined) return;
    const S = getState();
    seen = +target.dataset.i;
    const p = P[seen].name;
    track();
    if ($('z-color').value === 'zone') assign(p, S.of[p] === S.tz ? undefined : S.tz);
    else showProv(seen);
  });
  map.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'mouse' && event.target.dataset.i !== undefined) showProv(+event.target.dataset.i);
  });
  $('provmore').addEventListener('toggle', provRows);
  new ResizeObserver(() => { if (G && !page.hidden) refresh(); }).observe(map);
  return { render, refresh };
}
