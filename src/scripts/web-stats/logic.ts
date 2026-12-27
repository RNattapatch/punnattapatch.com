// Pure grouping for Web Stats (tested in logic.test.ts).
export interface DailyRow {
  day: string; host: string; path: string;
  utm_source: string; utm_content: string; utm_campaign: string; referrer: string;
  views: number; visitors: number;
}
export interface Line { label: string; views: number; visitors: number }

export const sourceLabel = (r: Pick<DailyRow, 'utm_source' | 'utm_content' | 'referrer'>) =>
  r.utm_source ? [r.utm_source, r.utm_content].filter(Boolean).join(' · ') : r.referrer || 'เข้าตรง';

// Button presses on /link are stored as '/link/#<data-link-event>' (Worker web-hits)
const BUTTONS: Record<string, string> = {
  'p1-class': 'คลาส P1', line: 'LINE', 'futureskill-course': 'คลาสบน FutureSkill', calculator: 'เครื่องคำนวณค่าคอม', services: 'บริการทั้งหมด',
  sponsor: 'ชวนไปร่วมงาน', 'intro-video': 'เล่นคลิปแนะนำตัว', 'video-tiktok': 'เปิดคลิปใน TikTok', tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp',
};
const buttonLabel = (r: DailyRow) => { const name = r.path.split('#')[1]; return BUTTONS[name] ?? name; };

// visitors are unique per day per row group, so sums are "people per day, added up" (labelled that way in the UI)
function sum(rows: DailyRow[], key: (r: DailyRow) => string): Line[] {
  const m = new Map<string, Line>();
  for (const r of rows) {
    const k = key(r);
    const cur = m.get(k) ?? { label: k, views: 0, visitors: 0 };
    cur.views += r.views; cur.visitors += r.visitors; m.set(k, cur);
  }
  return [...m.values()];
}

export function groupRows(rows: DailyRow[], path: string | null) {
  const own = path ? rows.filter((r) => r.path.split('#')[0] === path) : rows;
  const sel = own.filter((r) => !r.path.includes('#'));
  const byViews = (a: Line, b: Line) => b.views - a.views || a.label.localeCompare(b.label);
  return {
    views: sel.reduce((n, r) => n + r.views, 0),
    visitors: sel.reduce((n, r) => n + r.visitors, 0),
    line: sel.filter((r) => r.utm_source.toLowerCase() === 'line').reduce((n, r) => n + r.views, 0),
    pages: sum(sel, (r) => r.path).sort(byViews),
    sources: sum(sel, sourceLabel).sort(byViews),
    buttons: sum(own.filter((r) => r.path.includes('#')), buttonLabel).sort(byViews),
    days: sum(sel, (r) => r.day).sort((a, b) => b.label.localeCompare(a.label)),
  };
}
