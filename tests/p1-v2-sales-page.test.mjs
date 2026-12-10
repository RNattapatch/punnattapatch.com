import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { CATALOG, fmtPrice } from '../src/data/pricing.mjs';

const root = resolve(import.meta.dirname, '..');
const htmlPath = resolve(root, 'dist/p1/v2.html');

function pageHtml() {
  assert.ok(existsSync(htmlPath), 'pnpm build must create the /p1/v2 route');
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
    .replace(/\s+/g, ' ')
    .trim();
}

test('v2 keeps the locked facts and takes the price from pricing.mjs', () => {
  const text = visibleText(pageHtml());
  assert.equal(CATALOG['public-p1-bootcamp'].amount, 28470);
  assert.ok(text.includes(fmtPrice('public-p1-bootcamp')), 'price label from pricing.mjs');
  for (const fact of ['เสาร์ 30 ถึง อาทิตย์ 31 ม.ค. 2570', 'โรงแรมแกรนด์ เซ็นเตอร์ พอยต์ เทอร์มินอล 21', '242,100', 'รับแค่ 20 ท่าน', 'ผู้สอน FutureSkill ปี 2026']) {
    assert.ok(text.includes(fact), `missing fact: ${fact}`);
  }
});

test('v2 visible text follows the house copy rules', () => {
  const text = visibleText(pageHtml());
  assert.doesNotMatch(text, /[·•—–]/, 'no AI marks in visible text');
  assert.doesNotMatch(text, / - /, 'no spaced hyphen');
  assert.doesNotMatch(text, /คอร์ส/, 'คลาส, never คอร์ส');
  assert.doesNotMatch(text, /เล่าโจทย์/, 'LINE CTA is สอบถามรายละเอียด');
  assert.doesNotMatch(text, /@011xgvap/, 'Premium LINE ID only');
  assert.doesNotMatch(text, /รับประกัน|คืนเงิน|ด่วน|เหลือเพียง|นับถอยหลัง/, 'no guarantees or urgency');
  assert.match(text, /บัญชี AI แบบเสียเงิน/, 'paid AI account is stated');
});

test('v2 shows card payment as a friction reducer, first in the list', () => {
  const html = pageHtml();
  const friction = html.slice(html.indexOf('data-friction'));
  assert.ok(friction.indexOf('data-friction-item="card"') < friction.indexOf('data-friction-item="bank"'));
  assert.match(visibleText(html), /จ่ายด้วยบัตรเครดิต/);
});

test('every LINE block shows @pun_nattapatch with the official QR', () => {
  const html = pageHtml();
  const qrBlocks = html.match(/data-line-qr[\s\S]*?<\/div>\s*<\/div>/g) ?? [];
  assert.ok(qrBlocks.length >= 2, 'free kit and closing blocks carry the QR');
  for (const block of qrBlocks) {
    assert.match(block, /\/p1\/line-qr\.png/);
    assert.match(block, /@pun_nattapatch/);
  }
});

test('Book Now sits next to every LINE decision button, each tracked by location', () => {
  const html = pageHtml();
  for (const location of ['header', 'hero', 'cost', 'pricing', 'closing', 'sticky']) {
    const tags = html.match(new RegExp(`<a[^>]*data-cta-location="${location}"[^>]*>`, 'g')) ?? [];
    assert.ok(tags.some((t) => t.includes('href="#book"')), `${location}: Book Now`);
    assert.ok(tags.some((t) => t.includes('line.me')), `${location}: LINE`);
  }
});

test('free clips are marked as being filmed, never as available', () => {
  const html = pageHtml();
  const clips = html.slice(html.indexOf('data-free-clips'), html.indexOf('</ol>', html.indexOf('data-free-clips')));
  assert.equal((clips.match(/<li/g) ?? []).length, 5);
  assert.equal((clips.match(/กำลังถ่ายทำ/g) ?? []).length, 5);
  assert.doesNotMatch(clips, /<video|youtube|href=/i);
});

test('v2 stays out of search and keeps the booking form wired', () => {
  const html = pageHtml();
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
  assert.match(html, /id="p1-book-form"[^>]*data-payment-link(="")?[ >]/);
  for (const name of ['honeypot-name', 'name', 'company', 'phone', 'email', 'consent']) {
    assert.match(html, new RegExp(`name="${name}"`), `form field ${name}`);
  }
  assert.doesNotMatch(html, /\/p1\/group\/IMG_60(19|2[0-46-7])/i, 'banned group photos stay out');
  const logos = html.slice(html.indexOf('data-logos'), html.indexOf('</ul>', html.indexOf('data-logos')));
  assert.doesNotMatch(logos, /denla/i, 'no school logo on the wall');
});

test('top of the page runs class name, what you learn, fit, proof, instructor (Pun 2026-12-10)', () => {
  const html = pageHtml();
  const at = (name) => html.indexOf(`data-section="${name}"`);
  const order = ['hero', 'outcomes', 'fit', 'proof', 'story'].map(at);
  assert.ok(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])), `section order ${order}`);
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1];
  assert.equal(visibleText(h1), 'Sales System Design with AI Agents');
  assert.match(html, /\/p1\/pun-stage-cutout\.webp/, 'R2-4 stage photo is the hero image');
  const stats = visibleText(html.slice(at('proof'), html.indexOf('data-logos')));
  assert.match(stats, /1,000\+ ผู้เรียน/);
  assert.match(stats, /30\+ องค์กร/);
});

test('curriculum shows a 2-day timeline above the 12-module list (Pun 2026-12-10)', () => {
  const html = pageHtml();
  const tl = html.indexOf('data-timeline'), list = html.indexOf('<details', tl);
  assert.ok(tl > html.indexOf('data-section="modules"') && list > tl, 'timeline sits above the module list');
  const text = visibleText(html.slice(tl, list));
  for (const s of ['วันที่ 1', 'วันที่ 2', 'โมดูล 01 ถึง 03', 'โมดูล 06', 'โมดูล 12']) assert.ok(text.includes(s), s);
  const modules = html.slice(html.indexOf('data-section="modules"'), html.indexOf('data-section="free"'));
  assert.equal((modules.match(/<details/g) ?? []).length, 12, 'all 12 modules stay');
});
