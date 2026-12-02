import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const fileFormatPath = resolve(root, 'dist/p1.html');
const gateCompatibilityPath = resolve(root, 'dist/p1/index.html');

// astro.config.mjs uses build.format=file, while the packet's language gate reads
// the directory-format path. Mirror the same built page for that gate after build.
if (existsSync(fileFormatPath) && !existsSync(gateCompatibilityPath)) {
  mkdirSync(resolve(root, 'dist/p1'), { recursive: true });
  copyFileSync(fileFormatPath, gateCompatibilityPath);
}

const htmlPaths = [fileFormatPath, gateCompatibilityPath];

function pageHtml() {
  const htmlPath = htmlPaths.find((path) => existsSync(path));
  assert.ok(htmlPath, 'pnpm build must create the /p1 route');
  return readFileSync(htmlPath, 'utf8');
}

function visibleText(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

test('P1 publishes the approved identity, date, price and noindex directive', () => {
  const html = pageHtml();
  const text = visibleText(html);

  assert.match(html, /<h1\b[^>]*>[^<]*ปั้นทีมขาย × AI : สร้างระบบบริหารฝ่ายขายที่ทีมใช้จริง[^<]*<\/h1>/);
  assert.match(text, /วันเสาร์ที่ 30 ถึงอาทิตย์ที่ 31 มกราคม 2027/);
  assert.match(text, /28,470/);
  assert.match(html, /<meta\s+name="robots"\s+content="noindex,\s*nofollow"/i);
});

test('credit-card payment is visible in the upper half of the page', () => {
  const text = visibleText(pageHtml());
  const cardIndex = text.indexOf('ชำระผ่านบัตรเครดิตได้');
  assert.ok(cardIndex >= 0, 'the page must say that credit-card payment is available');
  assert.ok(cardIndex < text.length / 2, 'credit-card payment must appear before the page midpoint');
});

test('every P1 booking action opens LINE with the first-cohort prompt', () => {
  const html = pageHtml();
  const tags = [...html.matchAll(/<span\b[^>]*data-p1-booking[^>]*>\s*(<a\b[^>]*>)/gi)].map((match) => match[1]);

  assert.ok(tags.length >= 4, 'P1 needs booking actions at the main decision points');
  for (const tag of tags) {
    assert.match(tag, /href="https:\/\/line\.me\/R\/oaMessage\/@011xgvap\/\?[^\"]+"/i);
    const href = tag.match(/href="([^"]+)"/i)?.[1]?.replaceAll('&amp;', '&') ?? '';
    assert.match(decodeURIComponent(href), /รุ่นแรก/);
    assert.match(decodeURIComponent(href), /มากี่ท่าน/);
    assert.match(decodeURIComponent(href), /ธุรกิจชื่ออะไร ทำเกี่ยวกับด้านไหน/);
  }
});

test('P1 customer copy respects the approved language constraints', () => {
  const text = visibleText(pageHtml());

  assert.doesNotMatch(text, /คอร์ส/);
  assert.doesNotMatch(text, /Refund|refund|คืนเงิน|รับประกัน/);
  assert.doesNotMatch(text, /[·•—–]/);
  assert.doesNotMatch(text, /(?:^|\s)[*-](?=\s)/);
  assert.doesNotMatch(text, /Daruma|SME/i);
});

test('P1 states the bounded outcome and paid-AI requirement', () => {
  const text = visibleText(pageHtml());

  assert.match(text, /ระบบพื้นฐานที่ปรับกับข้อมูลของบริษัทและทดลองในห้องแล้ว พร้อมแผนนำร่องกับทีม 30 วัน/);
  assert.match(text, /AI แบบเสียเงิน/);
  assert.match(text, /25 ถึง 35 ท่าน/);
  assert.match(text, /ค่าใช้จ่ายต่อเนื่อง/);
});
