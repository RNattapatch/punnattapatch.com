// Web Stats data: reads the owner-only view public.web_hits_daily and groups it in the browser.
import { supabase } from '../dashboard/supabase';
import { onAuthed } from '../dashboard/on-authed';
import { groupRows, type DailyRow } from './logic';

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const fmt = (n: number) => n.toLocaleString('th-TH');
let rows: DailyRow[] = [];
let mobileShare: number | null = null;

function fill(tbody: HTMLElement, list: { label: string; views: number; visitors: number }[], empty: string) {
  tbody.replaceChildren();
  if (!list.length) {
    const tr = tbody.insertRow(); const td = tr.insertCell(); td.colSpan = 3; td.className = 'opacity-60'; td.textContent = empty;
    return;
  }
  for (const r of list) {
    const tr = tbody.insertRow();
    const a = tr.insertCell(); a.textContent = r.label; a.className = 'max-w-[22rem] break-all';
    const b = tr.insertCell(); b.textContent = fmt(r.views); b.className = 'text-right tabular-nums';
    const c = tr.insertCell(); c.textContent = fmt(r.visitors); c.className = 'text-right tabular-nums';
  }
}

function render() {
  const path = $<HTMLSelectElement>('#ws-path').value;
  const g = groupRows(rows, path || null);
  $('#ws-views').textContent = fmt(g.views);
  $('#ws-visitors').textContent = fmt(g.visitors);
  $('#ws-line').textContent = fmt(g.line);
  $('#ws-mobile').textContent = mobileShare === null ? '–' : `${Math.round(mobileShare * 100)}%`;
  fill($('#ws-pages'), g.pages, 'ยังไม่มีคนเข้า');
  fill($('#ws-sources'), g.sources, 'ยังไม่มีข้อมูล');
  fill($('#ws-buttons'), g.buttons, 'ยังไม่มีคนกด');
  fill($('#ws-daily'), g.days, 'ยังไม่มีข้อมูล');
}

async function load() {
  const days = Number($<HTMLSelectElement>('#ws-days').value) || 7;
  const from = new Date(Date.now() + 7 * 3600e3 - (days - 1) * 86400e3).toISOString().slice(0, 10);
  $('#ws-status').textContent = 'กำลังโหลด…';
  const [daily, devices] = await Promise.all([
    supabase.from('web_hits_daily').select('*').gte('day', from).limit(10000),
    supabase.from('web_hits').select('device').not('path', 'like', '%#%').gte('created_at', `${from}T00:00:00+07:00`).limit(10000),
  ]);
  if (daily.error) { $('#ws-status').textContent = `โหลดไม่ได้: ${daily.error.message}`; return; }
  rows = (daily.data ?? []) as DailyRow[];
  const dev = devices.data ?? [];
  mobileShare = dev.length ? dev.filter((d) => d.device === 'mobile').length / dev.length : null;
  const pathSel = $<HTMLSelectElement>('#ws-path');
  const keep = pathSel.value;
  const paths = [...new Set(rows.map((r) => r.path.split('#')[0]))].sort();
  pathSel.replaceChildren(new Option('ทุกหน้า', ''), ...paths.map((p) => new Option(p, p)));
  pathSel.value = paths.includes(keep) ? keep : '';
  $('#ws-status').textContent = `ข้อมูลตั้งแต่ ${from} · อัปเดต ${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`;
  render();
}

function boot() {
  $('#ws-days').addEventListener('change', () => void load());
  $('#ws-path').addEventListener('change', render);
  $('#ws-refresh').addEventListener('click', () => void load());
  void load();
}

onAuthed('ws-app', 'ws:authed', boot);
