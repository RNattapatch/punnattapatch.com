// Pure grouping for Web Stats (tested in logic.test.ts).
export interface DailyRow {
  day: string; host: string; path: string;
  utm_source: string; utm_content: string; utm_campaign: string; referrer: string;
  views: number; visitors: number;
}
export interface Line { label: string; views: number; visitors: number }

export const sourceLabel = (r: Pick<DailyRow, 'utm_source' | 'utm_content' | 'referrer'>) =>
  r.utm_source ? [r.utm_source, r.utm_content].filter(Boolean).join(' · ') : r.referrer || 'เข้าตรง';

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
  const sel = path ? rows.filter((r) => r.path === path) : rows;
  const byViews = (a: Line, b: Line) => b.views - a.views || a.label.localeCompare(b.label);
  return {
    views: sel.reduce((n, r) => n + r.views, 0),
    visitors: sel.reduce((n, r) => n + r.visitors, 0),
    line: sel.filter((r) => r.utm_source.toLowerCase() === 'line').reduce((n, r) => n + r.views, 0),
    pages: sum(sel, (r) => r.path).sort(byViews),
    sources: sum(sel, sourceLabel).sort(byViews),
    days: sum(sel, (r) => r.day).sort((a, b) => b.label.localeCompare(a.label)),
  };
}
