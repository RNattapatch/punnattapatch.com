import assert from 'node:assert/strict';
import { groupRows, sourceLabel } from '../src/scripts/web-stats/logic.ts';

const row = (o) => ({ day: '2026-12-15', host: 'punnattapatch.com', path: '/p1', utm_source: '', utm_content: '', utm_campaign: '', referrer: '', views: 1, visitors: 1, ...o });
const rows = [
  row({ utm_source: 'line', utm_content: 's01', views: 5, visitors: 3 }),
  row({ utm_source: 'LINE', views: 2, visitors: 2 }),
  row({ referrer: 'l.facebook.com', views: 4, visitors: 4 }),
  row({ path: '/', views: 10, visitors: 6, day: '2026-12-14' }),
];
const all = groupRows(rows, null);
assert.equal(all.views, 21); assert.equal(all.visitors, 15); assert.equal(all.line, 7);
assert.deepEqual(all.pages.map((p) => p.label), ['/p1', '/']);
assert.equal(all.days[0].label, '2026-12-15');
const p1 = groupRows(rows, '/p1');
assert.equal(p1.views, 11);
assert.deepEqual(p1.sources.map((s) => s.label), ['line · s01', 'l.facebook.com', 'LINE']);
assert.equal(sourceLabel({ utm_source: '', utm_content: '', referrer: '' }), 'เข้าตรง');
// button presses never count as page views
const link = [row({ path: '/link/', views: 9, visitors: 7 }), row({ path: '/link/#line', views: 3, visitors: 2 }), row({ path: '/link/#new-one' })];
for (const path of [null, '/link/']) {
  const g = groupRows(link, path);
  assert.equal(g.views, 9); assert.equal(g.visitors, 7); assert.deepEqual(g.pages.map((p) => p.label), ['/link/']);
  assert.deepEqual(g.buttons, [{ label: 'LINE', views: 3, visitors: 2 }, { label: 'new-one', views: 1, visitors: 1 }]);
}
assert.deepEqual(p1.buttons, []);
console.log('web-stats logic ok');
