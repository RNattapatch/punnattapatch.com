import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { P1_HERO_BY_AD, heroLinesForAd, isNewYearVisit } = await import('../src/data/p1-hero-by-ad.ts');
const page = await readFile(new URL('../src/pages/p1/index.astro', import.meta.url), 'utf8');

const shown = (search) => heroLinesForAd(search, P1_HERO_BY_AD)?.map((line) => line.replaceAll('|', '')) ?? null;
const paid = (name) => shown(`?utm_source=fb&utm_medium=paid&utm_content=${encodeURIComponent(name)}`);

const OWNER = ['เซลล์ปิดดีลเองได้', 'โดยไม่ต้องรอเจ้าของ'];
const QUIT = ['เซลล์ลาออก', 'แต่ลูกค้าต้องไม่หาย'];
const HIRE = ['เพิ่มยอดขาย', 'โดยไม่ต้องจ้างเซลล์เพิ่ม'];
const M100 = ['ผมปั้นทีมขายจากติดลบ', 'จนทำยอด 100 ล้านได้ใน 1 ปี'];
const TIME = ['เซลล์ควรได้ใช้เวลาไปขาย', 'ส่วนงานหลังบ้านให้ AI ช่วยทำ'];
const OPS = ['คลาส AI ทำคลิปมีเยอะแล้ว', 'แต่คลาสนี้สอน AI ทำงานขาย'];

test('every ad keyword shows its own headline', () => {
  const cases = {
    'p1-no-wait-owner': OWNER, 'p1-sales-quit': QUIT, 'p1-life-quit': QUIT, 'p1-no-new-hire': HIRE, 'p1-100m': M100,
    'p1-life-robot': TIME, 'p1-ops-d-gold': TIME, 'p1-portrait-gold': TIME,
    'p1-ops-a-red-ai-for-sales-operation': OPS, 'p1-ngoi': OPS, 'p1-life-cameras': OPS, 'p1-portrait-blue': OPS,
  };
  for (const [name, lines] of Object.entries(cases)) assert.deepEqual(paid(name), lines, name);
});

test('first rule wins, and retargeting names, capitals, spaces and copies still match', () => {
  assert.deepEqual(paid('p1-ops-a-no-wait-owner'), OWNER);
  assert.deepEqual(paid('p1-rt-sales-quit'), QUIT);
  assert.deepEqual(paid('p1-rt-ops-b'), OPS);
  assert.deepEqual(paid('P1 Sales Quit – Copy'), QUIT);
  assert.deepEqual(shown('?utm_medium=paid&utm_content=P1+No+New+Hire'), HIRE);
});

test('unknown ads and visitors who did not come from a paid ad keep the default hero', () => {
  for (const name of ['p1-ig-carousel-1', 'p1-fb-album', '']) assert.equal(paid(name), null, name);
  for (const search of ['', '?utm_content=p1-sales-quit', '?utm_medium=social&utm_content=p1-sales-quit', '?utm_medium=paid']) assert.equal(shown(search), null, search);
});

test('hostile input only ever picks from the fixed map', () => {
  assert.equal(paid('<img src=x onerror=alert(1)>'), null);
  assert.equal(shown('?utm_medium=paid&utm_content=%E0%A4%A'), null);
  assert.equal(paid('__proto__'), null);
  assert.deepEqual(paid('</script><script>alert(1)</script>sales-quit'), QUIT);
});

test('the page adds the ad headline inline under the class name, which stays the only h1', () => {
  assert.equal(page.match(/<h1[\s>]/g).length, 1);
  assert.match(page, /<\/h1>\s*<!--[^>]*-->\s*<script is:inline data-hero-by-ad/);
});

test('New Year 2027: each hook keeps its own headline with every meat and style', () => {
  const hooks = {
    target: ['ทุกปีใหม่เราตั้งเป้าใหม่', 'แต่วิธีขายเคยเปลี่ยนบ้างไหม'],
    chase: ['ปี 2027 จะเลิกตามบี้เซลล์เอง', 'แต่ปีที่แล้วก็พูดแบบนี้?'],
    speed: ['ถ้าอยากให้ทีมติดสปีด ปี 2027', 'ต้องให้เซลล์เลิกทำอะไรก่อน'],
  };
  for (const [hook, lines] of Object.entries(hooks)) for (const meat of ['why', 'day', 'kick']) for (const style of ['vogue', 'life', 'real', 'ngoi']) {
    assert.deepEqual(paid(`ny27-${hook}-${meat}-${style}`), lines, `${hook} ${meat} ${style}`);
  }
});

test('the New Year block opens only for that campaign and is hidden in the HTML', () => {
  assert.equal(isNewYearVisit('?utm_medium=paid&utm_campaign=p1-ny27'), true);
  assert.equal(isNewYearVisit('?ny27=1'), true);
  for (const search of ['', '?utm_campaign=p1-c1', '?ny27=0', '?utm_content=ny27-target-why']) assert.equal(isNewYearVisit(search), false, search);
  assert.match(page, /<section id="new-year"[^>]* hidden /);
});

test('the ad headline never replaces the class name (Pun 2026-12-31)', async () => {
  const source = await readFile(new URL('../src/data/p1-hero-by-ad.ts', import.meta.url), 'utf8');
  const show = source.slice(source.indexOf('export function showHeroLines'));
  assert.match(show, /getElementById\('hero-title'\)!\.after\(head\)/);
  assert.doesNotMatch(show, /replaceChildren|h1\.className/);
});

test('the New Year banner stays hidden and unloaded for everyone outside the campaign', async () => {
  const page = await readFile(new URL('../src/pages/p1/index.astro', import.meta.url), 'utf8');
  const tag = page.match(/<img src="\/p1\/hero\/new-year-banner-2027\.webp"[^>]+>/)[0];
  assert.match(tag, /loading="lazy" hidden data-new-year-banner/);
  assert.match(page, /isNewYearVisit\}\)\(location\.search\)\)\{const b=document\.querySelector\('\[data-new-year-banner\]'\)/);
});
