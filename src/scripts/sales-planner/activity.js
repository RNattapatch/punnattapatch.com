import { activityPlan } from './plan.js';
import './activity.css';

const customers = [
  ['ลูกค้าใหม่', 'ยังไม่เคยซื้อ'],
  ['ลูกค้าที่หายไป', 'ไม่ได้ซื้อเกิน 1 ปี'],
  ['ลูกค้าปัจจุบัน', 'ซื้อภายใน 1 ปี'],
];
const total = (values) => values.reduce((sum, value) => sum + value, 0);
const average = (value) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const maxCards = 30, maxActivities = 10;

export function setupActivity({ getState, $, fmt, pct, esc, num, calc, track, books }) {
  const view = $('view-activity');
  const compact = matchMedia('screen and (max-width: 767px)');
  const customerHead = (index) => customers.map(([kind, note], j) =>
    `<span id="act-kind-${index}-${j}">${kind}<small>${note}</small></span>`).join('');

  function render() {
    const { act } = getState();
    const field = (key, label, unit = 'บาท') => {
      const attrs = key === 'days' ? 'data-s="days" data-n' :
        `data-act-value="${key}" value="${esc(key === 'win' ? pct(act.win) : fmt(act[key]))}"`;
      return `<label class="sp-field" for="act-${key}"><span>${label}</span>
        <span class="sp-in"><input id="act-${key}" ${attrs} inputmode="${key === 'win' ? 'decimal' : 'numeric'}" autocomplete="off" enterkeyhint="done"><i>${unit}</i></span>
      </label>`;
    };
    view.innerHTML = `
      <div class="sp-title"><h1 id="h-activity" tabindex="-1">แผนกิจกรรมการขาย</h1><button type="button" class="sp-btn" data-print>พิมพ์ผล</button></div>
      <p id="act-answer" class="sp-say" data-answer aria-live="polite"></p>
      <div class="act-layout">
        <div class="act-work">
          <section class="sp-card">
            <h2>ตัวเลขที่ใช้ร่วมกันทั้งทีม</h2>
            <div class="sp-grid act-fields">
              ${field('win', 'อัตราปิดการขายจากใบเสนอราคา', '%')}
              ${field('days', 'วันทำงานต่อเดือน', 'วัน')}
              ${field('deal', 'ยอดต่อออเดอร์')}
              ${field('repeat', 'ยอดจากลูกค้าที่สั่งซ้ำเองต่อเดือน')}
            </div>
          </section>
          <div class="act-tools">
            <h2>แผนรายคน<span id="act-month">ต่อเดือน</span></h2>
            <details id="act-editor">
              <summary>แก้รายการกิจกรรม</summary>
              <div id="act-names"></div>
              <button type="button" class="sp-btn" id="act-add-row">เพิ่มกิจกรรม</button>
            </details>
          </div>
          <datalist id="act-roles"><option value="เซลล์"></option><option value="หัวหน้าทีมขาย"></option><option value="ประสานงานขาย"></option></datalist>
          <div id="act-people"></div>
          <button type="button" class="sp-btn sp-primary" id="act-add-person">เพิ่มคน</button>
        </div>
        <div class="act-results">
          <section class="sp-card">
            <h2>ยอดขายที่คาดไว้ต่อเดือน</h2>
            <p id="act-sales"></p>
            <figure id="act-plot">
              <figcaption id="act-comparison"></figcaption>
              <div class="act-track" aria-hidden="true"><div></div></div>
              <div class="act-scale"><span>0</span><span id="act-target"></span></div>
            </figure>
            <p id="act-needed"></p>
            <button type="button" class="sp-btn" id="act-least" hidden>เทียบกับยอดขายขั้นต่ำแทน</button>
            <p class="sp-note" id="act-scope" hidden>ยอดขั้นต่ำนี้ครอบคลุมเฉพาะค่าใช้จ่ายของทีมขาย เพราะคุณยังไม่ได้ใส่ค่าใช้จ่ายอื่นของบริษัท</p>
            <dl class="sp-dl" id="act-breakdown"></dl>
            <a href="#breakeven">ดูที่มาของยอดขายขั้นต่ำ</a>
          </section>
          <section class="sp-card">
            <h2>กิจกรรมทั้งทีมต่อเดือน</h2>
            <div id="act-totals"></div>
          </section>
        </div>
      </div>`;
    renderNames();
    renderPeople(0);
  }

  function renderNames() {
    const { names } = getState().act;
    $('act-names').innerHTML = names.map((name, i) => `
      <div>
        <input id="act-label-${i}" data-act-label="${i}" inputmode="text" autocomplete="off" enterkeyhint="done" maxlength="40"
          aria-label="ชื่อกิจกรรมที่ ${i + 1}" value="${esc(name)}">
        ${i < names.length - 1 ? `<button type="button" class="sp-btn" data-act-delete="${i}" aria-label="ลบกิจกรรมที่ ${i + 1}">ลบ</button>` :
          '<span class="sp-note">ใบเสนอราคา</span>'}
      </div>`).join('') +
      '<p class="sp-note">คุณเปลี่ยนชื่อแถวสุดท้ายได้ แต่ลบไม่ได้ เพราะทีมใช้จำนวนใบเสนอราคาในแถวนี้คำนวณยอดขาย</p>';
    $('act-add-row').disabled = names.length >= maxActivities;
  }

  // Rebuild inputs only on structural changes. Live results update next to them.
  function renderPeople(selected) {
    const { cards, names } = getState().act;
    $('act-people').innerHTML = cards.map(({ name, role, k }, i) => `
      <details class="sp-card act-person" data-act-person="${i}" ${i === selected ? 'open' : ''}>
        <summary><b id="act-person-${i}">${esc(name || `คนที่ ${i + 1}`)}</b><span id="act-count-${i}"></span></summary>
        <div class="sp-grid">
          <label class="sp-field"><span>ชื่อ</span><input id="act-name-${i}" data-act-key="name" inputmode="text"
            autocomplete="off" enterkeyhint="next" maxlength="40" value="${esc(name)}"></label>
          <label class="sp-field"><span>ตำแหน่ง</span><input data-act-key="role" list="act-roles" inputmode="text"
            autocomplete="off" enterkeyhint="next" maxlength="40" value="${esc(role)}"></label>
        </div>
        <div class="act-grid">
          <div class="act-row act-head"><span>กิจกรรม</span>${customerHead(i)}<span>ต่อเดือน</span><span>ต่อสัปดาห์</span><span>ต่อวัน</span></div>
          ${k.map((row, j) => `
            <div class="act-row">
              <span id="act-title-${i}-${j}" data-act-title="${j}">${esc(activityName(names, j))}</span>
              ${row.map((value, col) => `<input data-act-row="${j}" data-act-col="${col}" inputmode="numeric"
                autocomplete="off" enterkeyhint="done" value="${esc(fmt(value))}"
                aria-labelledby="act-person-${i} act-title-${i}-${j} act-kind-${i}-${col} act-month">`).join('')}
              <div class="act-averages" id="act-avg-${i}-${j}"></div>
            </div>`).join('')}
        </div>
        <p class="sp-note">ทีมใช้แถวสุดท้ายคำนวณยอดขายจากใบเสนอราคา ส่วนค่าเฉลี่ยต่อสัปดาห์คิดจากเดือนละ 4 สัปดาห์</p>
        <div class="sp-actions">
          <button type="button" class="sp-btn" data-act-copy ${cards.length >= maxCards ? 'disabled' : ''}>คัดลอกแผนให้คนใหม่</button>
          <button type="button" class="sp-btn" data-act-remove ${cards.length === 1 ? 'disabled' : ''}>ลบคนนี้</button>
        </div>
      </details>`).join('');
    $('act-add-person').disabled = cards.length >= maxCards;
  }

  function activityName(names, j) {
    return names[j] || (j === names.length - 1 ? 'ส่งใบเสนอราคา' : `กิจกรรมที่ ${j + 1}`);
  }

  function refresh() {
    const { act, days, extra, aim } = getState();
    const { cards, names, repeat } = act;
    const { rows, orders, sales, quotesFor } = activityPlan(cards, act);
    const { even } = books();
    const least = aim ?? even, goal = least === null ? null : Math.ceil(least), name = aim === null ? 'ยอดขั้นต่ำ' : 'เป้าที่ตั้งไว้';
    const show = aim !== null || goal > 0;
    const gap = Math.round(sales) - goal;
    const difference = gap === 0 ? `เท่ากับ${name}` : `${gap > 0 ? 'สูง' : 'ต่ำ'}กว่า${name} ${fmt(Math.abs(gap))} บาท`;
    const answer = `ทีมนี้น่าจะขายได้เดือนละ <strong>${fmt(sales)} บาท</strong>${show ? ` ซึ่ง${difference}` : ''}`;
    if ($('act-answer').innerHTML !== answer) $('act-answer').innerHTML = answer;
    $('act-sales').innerHTML = `<strong>${fmt(sales)}</strong> บาท`;
    $('act-plot').hidden = !show;
    $('act-least').hidden = aim === null;
    $('act-scope').hidden = !show || aim !== null || extra !== 0;
    if (show) {
      const scale = Math.max(sales, goal, 1);
      $('act-plot').style.setProperty('--sales', `${sales / scale * 100}%`);
      $('act-plot').style.setProperty('--goal', `${goal / scale * 100}%`);
      $('act-comparison').textContent = `ยอดขายตามแผน${difference}`;
      $('act-target').textContent = `${aim === null ? 'ขั้นต่ำ' : 'เป้า'} ${fmt(goal)} บาท`;
      const more = quotesFor(least);
      $('act-needed').textContent = more === null
        ? 'ทีมจะเพิ่มยอดจากใบเสนอราคาไม่ได้ เพราะอัตราปิดการขายหรือยอดต่อออเดอร์ยังเป็นศูนย์'
        : more ? `ทีมต้องส่งใบเสนอราคาเพิ่มอีก ${fmt(more)} ใบต่อเดือน`
        : repeat >= goal ? 'ถ้าลูกค้าสั่งซ้ำเองตามแผน ทีมก็ถึง' + name + 'แล้ว'
        : `ทีมส่งใบเสนอราคาตามแผนก็ถึง${name}แล้ว`;
    } else {
      $('act-needed').textContent = even === null
        ? 'ทีมยังเทียบกับยอดขั้นต่ำไม่ได้ เพราะพอทีมขายได้มากขึ้น ค่าคอมและค่าแรงของทีมจะกินกำไรขั้นต้นจนหมด'
        : 'ทีมยังเทียบกับยอดขั้นต่ำไม่ได้ เพราะคุณยังไม่ได้กรอกต้นทุน';
    }
    $('act-breakdown').innerHTML = [
      ['ใบเสนอราคาทั้งทีม', `${fmt(total(rows.at(-1)))} ใบ`],
      ['ออเดอร์ที่คาดว่าจะปิดได้', `${average(total(orders))} ออเดอร์`],
      ['ยอดจากใบเสนอราคา', `${fmt(sales - repeat)} บาท`],
      ['ยอดสั่งซ้ำเอง', `${fmt(repeat)} บาท`],
    ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    $('act-totals').innerHTML = rows.map((row, j) => `<div>
      <h3>${esc(activityName(names, j))}<span>${fmt(total(row))} ${j === names.length - 1 ? 'ใบ' : 'ครั้ง'}</span></h3>
      <dl>${row.map((v, col) => `<div><dt>${customers[col][0]}</dt><dd>${fmt(v)}</dd></div>`).join('')}</dl>
    </div>`).join('');
    cards.forEach(({ k }, i) => {
      const quotes = total(k.at(-1));
      $('act-count-' + i).textContent = `ใบเสนอราคา ${fmt(quotes)} ใบ`;
      k.forEach((row, j) => {
        const sum = total(row);
        $('act-avg-' + i + '-' + j).innerHTML = `
          <span><small>เดือนละ </small>${fmt(sum)}</span>
          <span><small>สัปดาห์ละ </small>${average(sum / 4)}</span>
          <span><small>วันละ </small>${days > 0 ? average(sum / days) : 'ยังไม่ระบุวัน'}</span>`;
      });
    });
  }

  view.addEventListener('input', ({ target }) => {
    const { actValue, actKey, actLabel, actRow, actCol } = target.dataset;
    const act = getState().act;
    if (actValue) {
      act[actValue] = actValue === 'win' ? +pct(num(target.value, 100)) : Math.round(num(target.value));
    } else if (actLabel !== undefined) {
      act.names[actLabel] = target.value;
      view.querySelectorAll(`[data-act-title="${actLabel}"]`).forEach((span) => {
        span.textContent = activityName(act.names, +actLabel);
      });
    } else {
      const person = target.closest('[data-act-person]');
      if (!person) return; // Shared working days belong to the page controller.
      const i = person.dataset.actPerson;
      const data = act.cards[i];
      if (actKey) {
        data[actKey] = target.value;
        if (actKey === 'name') $('act-person-' + i).textContent = data.name || `คนที่ ${+i + 1}`;
      } else if (actRow !== undefined) {
        data.k[actRow][actCol] = Math.round(num(target.value));
      } else return;
    }
    track();
    calc();
  });

  view.addEventListener('change', ({ target }) => {
    const { actValue, actRow, actCol } = target.dataset;
    const act = getState().act;
    if (actValue) target.value = actValue === 'win' ? pct(act.win) : fmt(act[actValue]);
    if (actRow !== undefined) target.value = fmt(act.cards[target.closest('details').dataset.actPerson].k[actRow][actCol]);
  });

  view.addEventListener('click', ({ target }) => {
    const summary = target.closest('.act-person > summary');
    const button = target.closest('button');
    if (summary && compact.matches && !summary.parentElement.open) {
      view.querySelectorAll('.act-person[open]').forEach((el) => { el.open = false; });
      requestAnimationFrame(() => summary.scrollIntoView({ block: 'nearest' }));
    }
    if (!button || button.disabled || button.hasAttribute('data-print')) return;
    if (button.id === 'act-least') { getState().aim = null; track(); calc(); $('h-activity').focus(); return; }
    const { cards, names } = getState().act;
    const i = +button.closest('[data-act-person]')?.dataset.actPerson;
    const removeRow = button.dataset.actDelete;
    if (button.id === 'act-add-row' || removeRow !== undefined) {
      const j = removeRow === undefined ? names.length - 1 : +removeRow;
      if (removeRow === undefined && names.length < maxActivities) {
        names.splice(j, 0, 'กิจกรรมใหม่');
        cards.forEach(({ k }) => k.splice(j, 0, [0, 0, 0]));
      } else if (removeRow !== undefined && j < names.length - 1) {
        names.splice(j, 1);
        cards.forEach(({ k }) => k.splice(j, 1));
      } else return;
      const selected = +(view.querySelector('.act-person[open]')?.dataset.actPerson ?? 0);
      renderNames();
      renderPeople(selected);
      $('act-label-' + j).focus();
      if (removeRow === undefined) $('act-label-' + j).select();
    } else {
      let next;
      if (button.hasAttribute('data-act-remove') && cards.length > 1) {
        cards.splice(i, 1);
        next = Math.min(i, cards.length - 1);
      } else if ((button.id === 'act-add-person' || button.hasAttribute('data-act-copy')) && cards.length < maxCards) {
        const source = cards[i];
        next = cards.length;
        cards.push({
          name: `คนที่ ${next + 1}`,
          role: source?.role ?? 'เซลล์',
          k: source ? source.k.map((row) => [...row]) : names.map(() => [0, 0, 0]),
        });
      } else return;
      renderPeople(next);
      $('act-name-' + next).focus();
      $('act-name-' + next).select();
    }
    track();
    calc();
  });

  compact.addEventListener('change', () => {
    if (!compact.matches) return;
    const active = document.activeElement.closest('.act-person') || view.querySelector('.act-person[open]');
    view.querySelectorAll('.act-person').forEach((el) => { el.open = el === active; });
  });
  let closed = [];
  window.addEventListener('beforeprint', () => {
    closed = Array.from(view.querySelectorAll('.act-person:not([open])'));
    closed.forEach((el) => { el.open = true; });
  });
  window.addEventListener('afterprint', () => closed.forEach((el) => { el.open = false; }));

  return { render, refresh };
}
