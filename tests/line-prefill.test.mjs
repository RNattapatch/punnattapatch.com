import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// ปุ่ม LINE เปิดแชตพร้อมข้อความ + แท็ก [รหัส/angle] — ปันสั่ง 2026-09-06 เพราะลูกค้าไม่พิมพ์คีย์เวิร์ดเอง
// ทดสอบ logic ล้วนผ่านการอ่าน source (ไฟล์เป็น TS · ไม่มี ts loader ใน node --test)
const src = await readFile(new URL('../src/scripts/line-prefill.ts', import.meta.url), 'utf8');
const site = await readFile(new URL('../src/data/site.ts', import.meta.url), 'utf8');
const layout = await readFile(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');

test('LINE prefill builds an oaMessage link with the course tag and angle', () => {
  assert.match(site, /lineOaId: '@011xgvap'/, 'site must carry the real LINE OA basic id');
  assert.match(src, /line\.me\/R\/oaMessage\//, 'links must use the oaMessage scheme so the message is prefilled');
  assert.match(src, /\[\$\{code\}\/\$\{safeAngle\}\]/, 'tag must be [CODE/angle] — the bot parses this exact shape');
  assert.match(src, /ANGLE_PATTERN = \/\^\[a-z0-9-\]\{1,40\}\$\//, 'angle must be sanitised before it is put in a message');
  assert.match(src, /lineOriginalHref/, 'original lin.ee href must be kept for fallback/debugging');
});

test('BaseLayout mounts LinePrefill next to ContactTracking so every page rewrites its LINE buttons', () => {
  assert.match(layout, /<ContactTracking \/>\s*<LinePrefill \/>/);
});

// 2026-09-12 — หน้าปิดผ่าน LINE (P1) + สลับลิงก์ตามอุปกรณ์ (ปันเทสต์ iPhone ผ่าน · desktop oaMessage เป็นทางตัน)
const p1page = await readFile(new URL('../src/pages/services/ai-sales-agent-bootcamp.astro', import.meta.url), 'utf8');
const tracking = await readFile(new URL('../src/components/ContactTracking.astro', import.meta.url), 'utf8');

test('prefill only replaces lin.ee on mobile; desktop keeps lin.ee (QR page)', () => {
  assert.match(src, /MOBILE_UA = \/Android\|iPhone\|iPad\|iPod\/i/);
  assert.match(src, /if \(mobile\) a\.href = buildLineHref/, 'lin.ee buttons must only be rewritten on mobile');
});

test('P1 closes via LINE: page declares keyword + per-button events, booking buttons become LINE links, no on-page form', () => {
  assert.match(p1page, /data-line-close data-line-keyword=\{P1_PRODUCT_DETAIL\.cta\.keyword\}/);
  assert.match(p1page, /data-cta-event-booking="P1 จองที่นั่ง"/);
  assert.match(p1page, /data-cta-event-line="P1 ถามก่อน"/);
  assert.doesNotMatch(p1page, /ProductLeadForm/, 'P1 must not render the consult form');
  assert.match(src, /PRODUCT_CODE_PATTERN = \/\^\(T\[1-4\]\|C1\|I1\|P1\)\$\//, 'P1 must be a valid tag code');
  assert.match(src, /BOOKING_LINK_SELECTOR = 'a\[data-booking-cta\]'/);
  assert.match(src, /if \(keyword\) return `\$\{keyword\} \$\{buildTag/, 'keyword pages must send "<keyword> [code/angle]" so the bot card fires');
});

test('ContactTracking fires the per-button custom event next to Contact', () => {
  assert.match(tracking, /trackCustom', cta\.dataset\.ctaEvent/);
});

// 2026-12-23: /p1 LINE buttons carry the ad name, only for visitors who came from an ad
const { paidAdTag } = await import('../src/scripts/line-prefill.ts');

test('paidAdTag tags ad visitors with a name the bot can parse, and nobody else', () => {
  const BOT_TAG = /\[(T[1-4]|C1|I1|P1|WEB)(?:\/([a-z0-9-]{1,40}))?\]/i; // AD_TAG_RE in line-relay core-lead.mjs
  const paid = (name) => paidAdTag(`?utm_source=fb&utm_medium=paid&utm_content=${encodeURIComponent(name)}`);
  assert.equal(paid('p1-ops-a-red-ai-for-sales-operation'), '[P1/p1-ops-a-red-ai-for-sales-operation]');
  assert.equal(paid('p1-ig-carousel-1 – Copy'), '[P1/p1-ig-carousel-1-copy]');
  assert.match(paid('x'.repeat(39) + ' long name'), BOT_TAG);
  assert.equal(paid(''), '[P1/ad]');
  for (const search of ['', '?fbclid=abc', '?utm_source=line&utm_medium=keyword&utm_content=p1']) assert.equal(paidAdTag(search), '');
});

// 2026-12-24: LINE's in-between page only auto-opens on iPhone, so Android in-app browsers get the app link directly
const { androidLineIntent } = await import('../src/scripts/line-prefill.ts');

test('androidLineIntent opens the LINE app from the FB/IG browser on Android only, message kept', () => {
  const href = `https://line.me/R/oaMessage/@011xgvap/?${encodeURIComponent('สนใจคลาสสดรุ่นแรก [P1/ad]')}`;
  const fb = 'Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) Chrome/131.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/493.0.0.50;]';
  const intent = androidLineIntent(href, fb);
  assert.ok(intent.startsWith(`intent://oaMessage/@011xgvap/${encodeURIComponent('สนใจคลาสสดรุ่นแรก [P1/ad]')}#Intent;scheme=line;`));
  assert.ok(intent.includes(`S.browser_fallback_url=${encodeURIComponent(href)};end`), 'no LINE app: falls back to the normal page');
  assert.ok(androidLineIntent(href, 'Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile Safari/537.36 Instagram 360.0 Android'));
  assert.equal(androidLineIntent(href, 'Mozilla/5.0 (Linux; Android 14; SM-A546E) Chrome/131.0 Mobile Safari/537.36'), null, 'Chrome already opens the app');
  assert.equal(androidLineIntent(href, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1) [FBAN/FBIOS;FBAV/490.0]'), null);
  assert.equal(androidLineIntent('https://lin.ee/ioSnSUG', fb), null);
  for (const app of ['Line/14.20.0/IAB', 'BytedanceWebview/d8a21c6 trill_380000']) assert.equal(androidLineIntent(href, `Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) Chrome/131.0 Mobile Safari/537.36 ${app}`), null, app);
});
