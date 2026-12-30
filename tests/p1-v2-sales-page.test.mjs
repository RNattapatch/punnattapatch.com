import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { CATALOG, fmtPrice } from '../src/data/pricing.mjs';

const root = resolve(import.meta.dirname, '..');
const htmlPath = resolve(root, 'dist/p1.html');

function pageHtml() {
  assert.ok(existsSync(htmlPath), 'pnpm build must create the /p1 route');
  return readFileSync(htmlPath, 'utf8');
}

function visibleText(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<\/?span\b[^>]*>/gi, '') // inline spans (phrase and nowrap wrappers) add no space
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

test('sharing the /p1 link shows the square proof-wall image (Pun 2026-12-29)', () => {
  assert.match(pageHtml(), /<meta property="og:image" content="https:\/\/punnattapatch\.com\/p1\/og-proof-wall\.jpg"/);
  assert.ok(existsSync(resolve(root, 'dist/p1/og-proof-wall.jpg')));
});

test('v2 visible text follows the house copy rules', () => {
  const text = visibleText(pageHtml());
  assert.doesNotMatch(text, /[·•—–]/, 'no AI marks in visible text');
  assert.doesNotMatch(text, / - /, 'no spaced hyphen');
  assert.doesNotMatch(text, /คอร์ส/, 'คลาส, never คอร์ส');
  assert.doesNotMatch(text, /เล่าโจทย์/, 'LINE CTA is สอบถามรายละเอียด');
  assert.doesNotMatch(text, /@011xgvap/, 'Premium LINE ID only');
  // Countdown to class day is allowed since V2.1 (Pun 2026-12-11); guarantees and fake urgency are not.
  assert.doesNotMatch(text, /รับประกัน|คืนเงิน|ด่วน|เหลือเพียง/, 'no guarantees or urgency');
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

test('free clips stay off until they are filmed (V2.1, Pun 2026-12-11)', () => {
  const html = pageHtml();
  assert.equal(html.indexOf('data-free-clips'), -1, 'no free clip list before the clips exist');
  assert.doesNotMatch(html, /<video|youtube\.com\/embed/i);
});

test('v2 stays out of search and keeps the booking form wired', () => {
  const html = pageHtml();
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
  // card checkout = Pun's own Stripe Payment Link (2026-12-14: 1 seat per payment, 13 payments, redirect /p1/paid)
  assert.match(html, /id="p1-book-form"[^>]*data-payment-link="https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+"/);
  for (const name of ['honeypot-name', 'name', 'company', 'phone', 'email', 'consent']) {
    assert.match(html, new RegExp(`name="${name}"`), `form field ${name}`);
  }
  assert.doesNotMatch(html, /\/p1\/group\/IMG_60(19|2[0-46-7])/i, 'banned group photos stay out');
  const logos = html.slice(html.indexOf('data-logos'), html.indexOf('</ul>', html.indexOf('data-logos')));
  assert.doesNotMatch(logos, /denla/i, 'no school logo on the wall');
});

test('top of the page runs what you learn, reviews, price, cost chart, class photos, logos, instructor (Pun 2026-12-29)', () => {
  const html = pageHtml();
  const at = (name) => html.indexOf(`data-section="${name}"`);
  const order = ['hero', 'learn', 'reviews', 'offer', 'cost', 'trust', 'story', 'statement', 'outcomes', 'fit', 'proof'].map(at);
  assert.ok(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])), `section order ${order}`);
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1];
  assert.equal(visibleText(h1), 'Sales System Design with AI Agents');
  assert.match(html, /\/p1\/pun-stage-cutout\.webp/, 'R2-4 stage photo is the hero image');
  const stats = visibleText(html.slice(at('proof'), html.indexOf('data-logos')));
  assert.match(stats, /1,000\+ ผู้เรียน/);
  assert.match(stats, /30\+ องค์กร/);
  // Tight tracking is for Latin and digits only; em inherits as px, so a tightened element must hold no Thai.
  for (const [, inner] of html.matchAll(/<(?:span|p)[^>]*class="[^"]*\b(?:stat-num|lat)\b[^"]*"[^>]*>([\s\S]*?)<\/(?:span|p)>/g)) assert.doesNotMatch(inner, /[\u0E01-\u0E3A\u0E40-\u0E5B]/, inner);
});

test('curriculum shows a 2-day timeline above the 13-module list (V2.1)', () => {
  const html = pageHtml();
  const tl = html.indexOf('data-timeline'), list = html.indexOf('data-outline-card', tl);
  assert.ok(tl > html.indexOf('data-section="modules"') && list > tl, 'timeline sits above the module list');
  const text = visibleText(html.slice(tl, list));
  for (const s of ['วันที่ 1', 'วันที่ 2', 'โมดูล 01', 'โมดูล 07', 'โมดูล 13']) assert.ok(text.includes(s), s);
  const modules = html.slice(html.indexOf('data-section="modules"'), html.indexOf('data-section="free"'));
  assert.equal((modules.match(/data-module/g) ?? []).length, 13, 'all 13 modules stay');
});

test('round 4: one-line timeline, class gallery after reviews, venue after pricing (Pun 2026-12-10)', () => {
  const html = pageHtml();
  const at = (name) => html.indexOf(`data-section="${name}"`);
  const tl = html.slice(html.indexOf('data-timeline'), html.indexOf('data-outline-card', html.indexOf('data-timeline')));
  assert.equal((tl.match(/data-timeline-step/g) ?? []).length, 7, 'seven stops on one line (V2.1)');
  assert.ok(visibleText(tl).includes('หลังเรียน'), 'line ends after class');
  assert.ok(at('proof') < at('gallery') && at('gallery') < at('why'), 'gallery right after reviews');
  const gallery = html.slice(at('gallery'), at('why'));
  assert.ok((gallery.match(/<img/g) ?? []).length >= 20, 'many class photos');
  assert.doesNotMatch(gallery, /bis-stage|IMG_1391|IMG_4630/, 'no BIS (Pun was a learner) or swapped selfies');
  assert.ok(at('pricing') < at('venue') && at('venue') < at('book'), 'venue right after pricing');
  const venue = html.slice(at('venue'), at('book'));
  assert.match(venue, /google\.com\/maps\?q=[^"]+output=embed/, 'Google Map embed');
  assert.match(venue, /loading="lazy"/);
  for (const s of ['ติดรถไฟฟ้า 2 สาย', 'จอดรถฟรี', 'อาหารกลางวันทั้ง 2 วัน', 'กาแฟและของว่าง', 'Wi-Fi และปลั๊กไฟทุกที่นั่ง', 'แล็ปท็อป']) assert.ok(visibleText(venue).includes(s), s);
  assert.ok(visibleText(venue).includes('ส่วนลดราคาพิเศษ สำหรับการจองห้องพัก'), 'room discount back (hotel confirmed, Pun 2026-12-17)');
});

test('Book Now offers 3 choices; the form opens only for transfer or card (Pun 2026-12-10)', () => {
  const html = pageHtml();
  const book = html.slice(html.indexOf('data-section="book"'), html.indexOf('data-section="faq"'));
  const choices = book.slice(book.indexOf('data-book-choices'), book.indexOf('id="p1-book-form"'));
  assert.match(choices, /data-method="transfer"/);
  assert.match(choices, /data-method="card"/);
  // V2.1: the choices are transfer and card only; สอบถามรายละเอียด stays as its own LINE button outside the choices.
  assert.match(book, /สอบถามรายละเอียด|@pun_nattapatch/);
  assert.match(book, /id="p1-book-form" class="[^"]*\bhidden\b/, 'form hidden until a choice');
  assert.match(book, /name="payment_method"/);
  const transfer = visibleText(book.slice(book.indexOf('data-transfer-panel')));
  // No PromptPay QR yet (Pun 2026-12-11), so the panel shows the KBank account only.
  for (const s of ['กสิกรไทย', '192-3-46057-4', '@pun_nattapatch', 'สลิป']) assert.ok(transfer.includes(s), s);
  assert.match(book.slice(book.indexOf('data-transfer-panel')), /\/p1\/line-qr\.png/, 'official LINE QR next to the ID');
});

test('after-payment page shows next steps and stays out of search', () => {
  const html = readFileSync(resolve(root, 'dist/p1/paid.html'), 'utf8');
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
  // 2026-12-14: the poster image promised a pre-class video that is not recorded yet, so the page is HTML steps now.
  assert.doesNotMatch(html, /next-step-7-p1-confirmed\.png/);
  assert.match(html, /@pun_nattapatch/);
  assert.match(html, /\/p1\/line-qr\.png/);
});

test('evergreen band: principles over model version, before the 2027 update (Pun 2026-12-14)', () => {
  const html = pageHtml();
  const ev = html.indexOf('data-section="evergreen"');
  assert.ok(ev > 0 && ev < html.indexOf('data-section="update2027"'), 'evergreen band sits right before the 2027 update');
  const band = visibleText(html.slice(ev, html.indexOf('data-section="update2027"')));
  for (const s of ['หลักคิดในการสร้างระบบ', 'สำคัญกว่ารุ่น AI', 'ใช้ได้กับทุกยุค', 'Evergreen ใช้ได้ระยะยาว']) assert.ok(band.replace(/\s+/g, '').includes(s.replace(/\s+/g, '')), s);
});

test('round 5: CRM problems, 2027 update, FutureSkill, why, differs, outline, bonus (Pun 2026-12-10)', () => {
  const html = pageHtml();
  const at = (name) => html.indexOf(`data-section="${name}"`);
  const order = ['hero', 'problems', 'outcomes', 'proof', 'update2027', 'gallery', 'why-class', 'differs', 'modules', 'bonus', 'pricing'].map(at);
  assert.ok(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])), `section order ${order}`);
  const problems = html.slice(at('problems'), at('outcomes'));
  assert.ok((problems.match(/<li/g) ?? []).length >= 9, 'problem boxes');
  const update = visibleText(html.slice(at('update2027'), at('gallery')));
  for (const s of ['2027', 'ChatGPT Dots', 'Claude Opus 5.6', 'GPT 6.3 Astra', 'Gemini 4', '30 องค์กร']) assert.ok(update.includes(s), s);
  const fs = html.slice(html.indexOf('data-futureskill'), at('statement'));
  assert.match(fs, /futureskill-logo\.png/);
  assert.match(fs, /futureskill-instructor\.webp/);
  const fsText = visibleText(fs);
  for (const s of ['ผู้สอน FutureSkill ปี 2026', 'AI Academy', 'Digital Business Academy', 'Sales & Customer Academy', 'ทุกวัน', '1,000']) assert.ok(fsText.includes(s), s);
  assert.doesNotMatch(fsText, /รับรอง|แต่งตั้ง|อันดับ 1|บนแพลตฟอร์ม|ยอดขาย/, 'FutureSkill wording rules');
  const modules = html.slice(at('modules'), at('free'));
  const bonus = visibleText(html.slice(at('bonus'), at('pricing')));
  for (const s of ['คลาสหลัก', 'ตลอดชีพ', 'Use Case', 'Playbook', 'ใบประกาศนียบัตร', 'คู่มือตั้งค่า AI Agent']) assert.ok(bonus.includes(s), s);
  // Bonus values and total were set by Pun on 2026-12-11 (V2.1).
});


test('V2.1 is the /p1 page and the comparison drafts are gone (Pun 2026-12-14)', () => {
  for (const old of ['v2', 'v2-light', 'v2-1', 'v2-1-light']) {
    assert.ok(!existsSync(resolve(root, `dist/p1/${old}.html`)) && !existsSync(resolve(root, `dist/p1/${old}/index.html`)), `/p1/${old} must not build`);
  }
  const redirects = readFileSync(resolve(root, 'public/_redirects'), 'utf8');
  assert.match(redirects, /^\/services\/ai-sales-agent-bootcamp \/p1 301$/m);
  assert.match(redirects, /^\/p1\/v2-1 \/p1 301$/m);
});

test('/p1 follows the device theme: white on Light, black on Dark (Pun 2026-12-14)', () => {
  const html = pageHtml();
  assert.match(html, /<meta name="theme-color" content="#FFFFFF" media="\(prefers-color-scheme: light\)"/);
  assert.match(html, /<meta name="theme-color" content="#000000" media="\(prefers-color-scheme: dark\)"/);
  const body = html.indexOf('<body'), sync = html.indexOf('data-theme-sync');
  assert.ok(sync > body && sync < html.indexOf('data-section="hero"'), 'theme script runs before the first section paints');
  assert.match(html, /prefers-color-scheme: light[\s\S]{0,400}classList\.toggle\('p1light'/);
  const cssFiles = [...html.matchAll(/href="(\/_astro\/[^"]+\.css)"/g)].map((m) => readFileSync(resolve(root, 'dist' + m[1]), 'utf8')).join('');
  assert.match(cssFiles, /body\.p1v2\.p1light\{background:#fff/, 'light styles ship with the page');
});

test('/terms holds Pun\'s purchase rules (2026-12-14) and /p1 links it from the booking form and footer', () => {
  const terms = readFileSync(resolve(root, 'dist', 'terms.html'), 'utf8');
  for (const rule of ['ชำระค่าเรียนเต็มจำนวนก่อนวันเรียนเท่านั้น', 'เลื่อนไปเรียนวันอื่นหรือรุ่นอื่นไม่ได้', 'โอนที่นั่งให้ผู้อื่น', 'ล่วงหน้าอย่างน้อย 7 วัน', 'No Show', '@pun_nattapatch', '/p1/line-qr.png'])
    assert.ok(terms.includes(rule), `terms missing: ${rule}`);
  const p1 = readFileSync(resolve(root, 'dist', 'p1.html'), 'utf8');
  assert.ok((p1.match(/href="\/terms"/g) || []).length >= 2, '/p1 links /terms in the consent line and the footer');
});

test('/p1 shows a card and a transfer how-to with real screenshots (Pun 2026-12-14)', () => {
  const html = readFileSync(resolve(root, 'dist', 'p1.html'), 'utf8');
  for (const m of ['card', 'transfer']) assert.match(html, new RegExp(`data-howto="${m}"`), `how-to ${m}`);
  for (const img of ['card-1-contact', 'card-2-pay', 'transfer-steps']) {
    assert.ok(html.includes(`/p1/howto/${img}.webp`), `${img} in page`);
    assert.ok(existsSync(resolve(root, 'public', 'p1', 'howto', `${img}.webp`)), `${img} file`);
  }
});

test('/p1/paid leads to the class LINE group, the LINE OA, prep, time and place', () => {
  const html = readFileSync(resolve(root, 'dist', 'p1', 'paid.html'), 'utf8');
  for (const s of ['เข้ากลุ่ม LINE ของรุ่น', '@pun_nattapatch', 'ลงทะเบียน 08:00', '2 ซอยสุขุมวิท 19', 'calendar.google.com', 'href="/terms"', 'ชำระค่าคลาส P1 ด้วยบัตรแล้ว', 'https://line.me/ti/g2/', '30312027', '/p1/openchat-qr.png'])
    assert.ok(html.includes(s) || decodeURIComponent(html).includes(s) || visibleText(html).includes(s), `paid page missing: ${s}`);
  assert.doesNotMatch(html, /คลาสปรับพื้นฐาน|คลิป/, 'no promise of videos that are not recorded yet');
});

test('/link P1 card reads seats and countdown from /p1/status.json, the same numbers as /p1', () => {
  const status = JSON.parse(readFileSync(resolve(root, 'dist/p1/status.json'), 'utf8'));
  assert.equal(status.left, status.seats - status.booked);
  assert.equal(status.date, 'เสาร์ 30 ถึง อาทิตย์ 31 ม.ค. 2570');
  const html = pageHtml();
  assert.match(html, new RegExp(`data-seats-booked="${status.booked}"`), '/p1 shows the same booked count');
  const link = readFileSync(resolve(root, 'public/link/index.html'), 'utf8');
  const card = link.indexOf('data-p1-cta'), fs = link.indexOf('data-fs-banner');
  assert.ok(card > 0 && card < fs, 'P1 card sits above the FutureSkill banner');
  assert.ok(link.includes(status.date), '/link date text matches p1.ts DATE');
  assert.match(link, /fetch\('\/p1\/status\.json'/);
  assert.match(link, /href="https:\/\/punnattapatch\.com\/p1\?utm_source=link/);
  assert.doesNotMatch(link.slice(card, fs), /data-primary-route/, 'link hub keeps its four primary routes');
});

test('/p1 fit section ends with the before / after company diagram (Pun 2026-12-24)', () => {
  const html = pageHtml();
  const ba = html.indexOf('data-before-after');
  assert.ok(ba > html.indexOf('data-not-fit') && ba < html.indexOf('data-section="proof"'), 'diagram sits between fit and proof');
  const block = html.slice(ba, html.indexOf('data-section="proof"'));
  assert.ok(block.indexOf('data-ba="before"') < block.indexOf('data-ba="after"'), 'before comes first');
  assert.equal((block.match(/<svg[^>]*role="img"[^>]*aria-label="[^"]+/g) ?? []).length, 4, 'wide and narrow drawing per state, each with a text alternative');
  assert.doesNotMatch(block, /[·•—–]|คอร์ส/, 'house copy rules apply inside the drawings too');
  assert.match(visibleText(block.slice(block.indexOf('data-ba-note'))), /ใน 2 วันนี้คุณจะได้สร้างส่วนของฝ่ายขายก่อน/, 'the note keeps the claim to what the class builds');
});

test('credit card shows large in the hero and the calculator sits next to the free kit (Pun 2026-12-24)', () => {
  const html = pageHtml();
  const hero = html.slice(html.indexOf('data-section="hero"'), html.indexOf('data-section="offer"'));
  assert.equal((hero.match(/data-card-pay/g) ?? []).length, 2, 'one for phones, one for desktop');
  assert.match(visibleText(hero), /ชำระด้วยบัตรเครดิตได้/);
  assert.equal((html.match(/data-card-brands/g) ?? []).length, 3, 'both hero boxes and the card choice at booking');
  assert.doesNotMatch(html, /American Express|Amex|JCB|UnionPay/i, 'Stripe Thailand takes Visa and Mastercard only');
  const free = html.slice(html.indexOf('data-section="free"'), html.indexOf('data-section="bonus"'));
  assert.ok(free.indexOf('data-free-kit') > 0 && free.indexOf('data-free-kit') < free.indexOf('data-free-calculator'));
  assert.match(free, /href="\/free\/commission-calculator"/);
  assert.ok(existsSync(resolve(root, 'public/p1/commission-calculator.webp')));
});

test('company quote card sits right under every Book Now + LINE pair (Pun 2026-12-25)', () => {
  const html = pageHtml();
  const pairs = html.split('data-p1-actions').slice(1).filter((x) => x.match(/data-cta-location="([^"]+)"/)[1] !== 'header'); // the header row has no room for the card
  const spots = ['hero', 'new-year', 'offer', 'instructor', 'agent-ways', 'cost', 'pricing', 'closing'];
  assert.equal(pairs.length, spots.length, 'a new button pair needs the quote card too');
  for (const spot of [...spots, 'book-choices', 'sticky']) assert.equal(html.split(`data-cta-location="${spot}-quote"`).length - 1, 1, spot);
  for (const block of pairs) {
    const quote = block.indexOf('data-p1-quote');
    const kit = block.indexOf('data-p1-kit-row');
    assert.ok(quote > block.indexOf('data-p1-booking') && (kit === -1 || quote < kit));
  }
});

test('cost chart uses Pun\'s heading and shows the class fee next to the yearly costs (Pun 2026-12-28)', () => {
  const html = pageHtml();
  const cost = html.slice(html.indexOf('data-section="cost"'), html.indexOf('data-section="trust"'));
  const heading = visibleText(cost.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1]).replace(/\s+/g, ' ');
  assert.equal(heading, 'งาน Sales Operation จัดทำเอกสารงานขาย และรายงานบันทึกข้อมูล ในฝ่ายขายใช้ AI ถูกกว่าจ้างคนเพิ่มราว 30 เท่า');
  assert.match(visibleText(cost.slice(cost.indexOf('data-cost-class-fee'))), new RegExp(`จ่ายครั้งเดียว\\s*${fmtPrice('public-p1-bootcamp').replace('฿', '')} บาท`));
});

test('the page uses one card shadow, black at 8 percent (Pun 2026-12-24)', () => {
  const source = readFileSync(resolve(root, 'src/pages/p1/index.astro'), 'utf8');
  assert.match(source, /--p1-shadow: 2px 4px 12px rgb\(0 0 0 \/ \.08\)/);
  assert.doesNotMatch(source, /rgba\(191, 90, 242, 0\.45\)/, 'no coloured glow behind the vault card');
});

test('what you learn comes before any price, then the whole offer: price, bonuses, date, venue (Pun 2026-12-29)', () => {
  const html = pageHtml();
  const at = (name) => html.indexOf(`data-section="${name}"`);
  assert.ok(at('hero') < at('offer') && at('offer') < at('statement'), 'offer between hero and statement');
  assert.ok(!visibleText(html.slice(at('hero'), at('offer'))).includes(fmtPrice('public-p1-bootcamp').replace('฿', '')), 'no price before the offer');
  const learn = html.slice(at('learn'), at('reviews'));
  const reviews = html.slice(at('reviews'), at('offer'));
  assert.equal((reviews.match(/<figure/g) ?? []).length, 5, 'all 5 reviews sit above the price');
  assert.equal(html.split('/p1/testimonials/ving-thanks.jpg').length - 1, 1, 'reviews moved, not copied');
  assert.equal((learn.match(/data-learn-card/g) ?? []).length, 4);
  assert.match(learn, /href="#modules"/);
  const offer = visibleText(html.slice(at('offer'), at('statement')));
  for (const s of [fmtPrice('public-p1-bootcamp'), 'เสาร์ 30 ถึง อาทิตย์ 31 ม.ค. 2570', 'โรงแรมแกรนด์ เซ็นเตอร์ พอยต์ เทอร์มินอล 21', 'Community Support ตลอดชีพ', 'Playbook บริหารฝ่ายขาย', 'ใบประกาศนียบัตร', 'รวมมูลค่าทั้งหมด']) assert.ok(offer.includes(s), s);
  assert.equal((offer.match(/โบนัส \d(?! ชิ้น)/g) ?? []).length, 6);
  assert.match(offer, new RegExp(`แต่คุณจ่ายเพียง ${fmtPrice('public-p1-bootcamp')}`), 'the struck total is followed by what people pay');
  assert.match(offer, /โบนัส 1\s*วิดีโอย้อนหลังแยกโมดูล ดูได้ 1 ปี\s*รวมให้แล้ว/, 'replay videos are bonus 1 (Pun 2026-12-24)');
  assert.match(offer, /พร้อมโบนัส 6 ชิ้น/);
  assert.match(offer, /คุณดูวิดีโอย้อนหลังได้ 1 ปี/, 'replay videos are named next to the price');
  const mobile = html.indexOf('data-hero-learn-mobile');
  assert.ok(mobile > 0 && mobile < html.indexOf('data-class-facts'), 'phones: the learn link and venue come before the countdown card');
  for (const s of ['bonus', 'pricing', 'venue']) assert.ok(at(s) > 0, `${s} section stays`);
});

test('under the price: 6 real class photos, then 8 big client logos (Pun 2026-12-24)', () => {
  const html = pageHtml();
  const trust = html.slice(html.indexOf('data-section="trust"'), html.indexOf('data-section="story"'));
  const [photos, logos] = trust.split('data-trust-logos');
  assert.equal((photos.match(/<img/g) ?? []).length, 6);
  assert.equal((logos.match(/<img/g) ?? []).length, 8);
  for (const s of ['nissan', 'roojai', 'futureskill']) assert.ok(logos.includes(`/${s}.`), s);
  assert.doesNotMatch(trust, /denla/i);
  for (const [, src] of trust.matchAll(/src="(\/[^"]+)"/g)) assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
  assert.equal((html.match(/data-section="story"/g) ?? []).length, 1, 'instructor section moved, not copied');
  const srcs = [...(trust + html.slice(html.indexOf('data-section="gallery"'), html.indexOf('data-section="why"'))).matchAll(/<img[^>]+src="(\/p1\/(?:trust|group|speaking|class)\/[^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(srcs).size, srcs.length, 'no class photo shows twice');
});

test('instructor section leads with his name and title (Pun 2026-12-24)', () => {
  const html = pageHtml();
  const story = html.slice(html.indexOf('data-section="story"'), html.indexOf('data-futureskill'));
  assert.equal(visibleText(story.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1]), 'ปัน ณัฐพัชร์');
  const title = visibleText(story.slice(story.indexOf('data-instructor-title'), story.indexOf('<h3')));
  for (const s of ['วิทยากร', 'ด้านการปั้นทีมขาย', 'การนำ AI Agent มาใช้ในองค์กร', 'Instructor']) assert.ok(title.includes(s), s);
});
