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

test('P1 publishes the round-two hero, approved identity, date, price and noindex directive', () => {
  const html = pageHtml();
  const text = visibleText(html);

  // Poster-style hero (Pun 2026-12-08): the class name is the H1, the pain hook moves to the intro H2.
  assert.match(html, /<h1\b[^>]*>[\s\S]*Sales System[\s\S]*Design with[\s\S]*AI Agents[\s\S]*<\/h1>/);
  assert.match(text, /Sales System Design with AI Agents/);
  assert.match(html, /<\/h1>[\s\S]{0,600}สอนออกแบบและสร้างระบบ<\/span>\s*<span[^>]*>บริหารฝ่ายขายด้วย AI Agent/);
  assert.match(html, /data-section="hero"[\s\S]*src="\/p1\/hero\/pun-ceo-seated\.webp"[\s\S]*data-section="intro"/);
  assert.match(
    html,
    /data-section="intro"[\s\S]*<h2\b[^>]*>[\s\S]*บริษัทซื้อ CRM มาแล้ว[\s\S]*แต่หัวหน้ายังต้องไล่ถาม[\s\S]*เซลล์ทีละคนว่าดีลไหนต้องตาม[\s\S]*<\/h2>/,
  );
  assert.match(text, /Public รุ่นแรก/);
  assert.match(text, /เสาร์ 30 ถึง อาทิตย์ 31 ม\.ค\. 2570/);
  assert.match(text, /คลาสสด 2 วัน เวลา 09:00 ถึง 17:00/);
  assert.match(text, /โรงแรมแกรนด์ เซ็นเตอร์ พอยต์ เทอร์มินอล 21/);
  assert.match(text, /BTS อโศก และ MRT สุขุมวิท/);
  assert.doesNotMatch(text, /ปั้นทีมขาย × AI : |ชื่อโรงแรมกำลังยืนยัน|โรงแรมติดรถไฟฟ้า|2027/);
  assert.match(text, /28,470/);
  assert.match(html, /<meta\s+name="robots"\s+content="noindex,\s*nofollow"/i);
  assert.match(html, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1"/i);
});

test('credit-card payment is visible in the upper half of the page', () => {
  const text = visibleText(pageHtml());
  const cardIndex = text.indexOf('รับชำระด้วยบัตรเครดิตผ่าน Stripe หรือโอนเข้าบัญชีบริษัท');
  assert.ok(cardIndex >= 0, 'the page must say that credit-card payment is available');
  assert.ok(cardIndex < text.length / 2, 'credit-card payment must appear before the page midpoint');
});

test('every P1 booking action opens LINE with the first-cohort prompt', () => {
  const html = pageHtml();
  const tags = [...html.matchAll(/<span\b[^>]*data-p1-booking[^>]*>\s*(<a\b[^>]*>)/gi)].map((match) => match[1]);

  assert.ok(tags.length >= 5, 'P1 needs booking actions at the main decision points');
  for (const tag of tags) {
    assert.match(tag, /href="https:\/\/line\.me\/R\/oaMessage\/@011xgvap\/\?[^\"]+"/i);
    const href = tag.match(/href="([^"]+)"/i)?.[1]?.replaceAll('&amp;', '&') ?? '';
    assert.match(decodeURIComponent(href), /รุ่นแรก/);
    assert.match(decodeURIComponent(href), /มากี่ท่าน/);
    assert.match(decodeURIComponent(href), /ธุรกิจชื่ออะไร ทำเกี่ยวกับด้านไหน/);
  }
});

test('every P1 LINE action is a green LINE button and the page never prints the LINE ID', () => {
  const html = pageHtml();
  const tags = [...html.matchAll(/<span\b[^>]*data-p1-booking[^>]*>\s*(<a\b[^>]*>[\s\S]*?<\/a>)/gi)].map((match) => match[1]);
  assert.ok(tags.length >= 5);
  for (const tag of tags) {
    assert.match(tag, /class="[^"]*\bv-line\b/);
    assert.match(tag, /src="\/p1\/line-logo-96\.png"/);
  }
  // Pun 2026-12-08: no LINE ID on screen, the button opens the chat with รุ่นแรก typed in.
  assert.doesNotMatch(visibleText(html), /@011xgvap|แอดไลน์/);
});

test('P1 follows the approved round-two section order and workflow signature', () => {
  const html = pageHtml();
  const sections = [
    'hero',
    // Pun 2026-12-09: what you learn and take back first, then who it fits, so a reader gets the class at once.
    'outcomes',
    'fit',
    // Pun 2026-12-08: proof (logos, counts, chats) comes right after the first pain point.
    'intro',
    'testimonials',
    'two-teams',
    'one-work-cycle',
    'crm-ready',
    'winning-zone',
    'modules',
    'instructor',
    'speaking',
    'bonuses',
    'cost',
    'pricing',
    'book',
    'faq',
    'closing',
  ];
  const positions = sections.map((name) => html.indexOf(`data-section="${name}"`));

  positions.forEach((position, index) => {
    assert.ok(position >= 0, `missing round-two section: ${sections[index]}`);
  });
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);

  const text = visibleText(html);
  assert.match(text, /เยี่ยม ครัวบ้านสวน สนใจหมูสามชั้น 20 กก\/สัปดาห์ ส่งใบเสนอราคา 5\/2/);
  assert.match(text, /วันนี้ต้องตาม 1 ดีล/);
  assert.match(text, /ตัวอย่างจากชุดฝึกในคลาส ใช้บริษัทวัตถุดิบอาหารสมมติ/);
  assert.match(html, /data-sticky-booking/);
  assert.match(html, /IntersectionObserver/);
});

test('P1 renders one module source for desktop and expandable mobile layouts', () => {
  const html = pageHtml();

  assert.match(html, /class="[^"]*hidden md:block[^"]*"[^>]*data-module-desktop/);
  assert.match(html, /class="[^"]*md:hidden[^"]*"[^>]*data-module-mobile/);
  assert.match(html, /วันที่ 1 ปูพื้นฐานฝ่ายขาย และออกแบบงานขายจากปัญหาของทีม/);
  assert.match(html, /วันที่ 2 ออกแบบระบบก่อน แล้วค่อยให้ AI ลงมือสร้าง/);
  const mobile = html.slice(html.indexOf('data-module-mobile'), html.indexOf('data-section="instructor"'));
  assert.equal([...mobile.matchAll(/<details\b/g)].length, 12, 'mobile list shows all 12 v10 modules');
  assert.match(html, /การตั้ง AI Agent Office ให้ช่วยทำเอกสารฝ่ายขาย/);
  assert.match(html, /การมองงานขายเป็นระบบและออกแบบระบบก่อนสร้าง/);
  assert.match(html, /<details\b[^>]*\bopen\b/);
});

test('P1 uses the approved real imagery and full-color eager logo wall', () => {
  const html = pageHtml();

  assert.match(html, /src="\/lp\/inhouse\/hero-pointing\.jpg"/);
  // Pun 2026-12-08: show him speaking at several real events.
  const speaking = html.slice(html.indexOf('data-speaking-gallery'), html.indexOf('data-section="bonuses"'));
  assert.equal((speaking.match(/src="\/p1\/speaking\/[a-z-]+\.webp"/g) || []).length, 12);
  const groups = html.slice(html.indexOf('data-group-photos'), html.indexOf('data-org-chart'));
  assert.equal((groups.match(/src="\/p1\/group\/[a-z-]+\.webp"/g) || []).length, 4);
  assert.match(html, /src="\/lp\/inhouse\/pun-ceo-profile\.jpg"/);
  assert.match(html, /src="\/lp\/inhouse\/class-full\.jpg"/);
  assert.doesNotMatch(html, /team-selfie\.jpg|receipt-3\.webp/);

  const logoImages = [...html.matchAll(/<img\b[^>]*data-client-logo[^>]*>/gi)].map((match) => match[0]);
  // Pun 2026-12-08: every organization he has served, minus the kindergarten (no school logos on P1).
  assert.equal(logoImages.length, 26);
  // The kindergarten logo stays off the wall; its teacher's praise chat is allowed (Pun 2026-12-09).
  assert.doesNotMatch(logoImages.join(''), /denla/i);
  for (const image of logoImages) {
    assert.match(image, /loading="eager"/);
    assert.match(image, /\bwidth="\d+"/);
    assert.match(image, /\bheight="\d+"/);
    assert.doesNotMatch(image, /grayscale/);
  }
  assert.match(html, /alt="ฮ\.โฮมพลัส"/);
});

test('P1 customer copy respects the approved language constraints', () => {
  const text = visibleText(pageHtml());

  assert.doesNotMatch(text, /คอร์ส/);
  assert.doesNotMatch(text, /Refund|refund|คืนเงิน|รับประกัน/);
  assert.doesNotMatch(text, /[·•—–]/);
  assert.doesNotMatch(text, /(?:^|\s)[*-](?=\s)/);
  assert.doesNotMatch(text, /Daruma|SME/i);
  assert.doesNotMatch(text, /Instructor 2026|10 วินาที/);
  assert.doesNotMatch(text, /บัญชี AI,/);
});

test('P1 states the bounded outcome and paid-AI requirement', () => {
  const text = visibleText(pageHtml());

  assert.match(text, /ระบบพื้นฐานที่ปรับกับข้อมูลของบริษัทและทดลองในห้องแล้ว พร้อมแผนนำร่องกับทีม 30 วัน/);
  assert.match(text, /AI แบบเสียเงิน/);
  assert.match(text, /รับแค่ 20 ท่านเท่านั้น/);
  assert.match(text, /ค่าใช้จ่ายต่อเนื่อง/);
  assert.match(text, /คุณกลับไปพร้อมหลักคิด System Design ผู้ช่วย AI Agent Office และระบบ AI ฝ่ายขายที่ทดลองในห้องแล้ว/);
  // Pun 2026-12-09: LINE is for questions (สอบถามรายละเอียด), never เล่าโจทย์.
  assert.match(text, /สอบถามรายละเอียด/);
  assert.doesNotMatch(text, /เล่าโจทย์/);
});

test('P1 shows real corporate testimonials with the approved learner and organization counts', () => {
  const html = pageHtml();
  const text = visibleText(html);

  assert.match(text, /ผู้เรียน 1,000\+ คน/);
  assert.match(text, /30\+ องค์กร/);
  // The learner count must stay separate from the 1,000 interviewed applicants claim.
  assert.doesNotMatch(text, /ผู้เรียน 1,000\+ คน[^.]{0,40}สัมภาษณ์/);

  const figures = [...html.matchAll(/<figure\b[^>]*data-testimonial[^>]*>[\s\S]*?<\/figure>/gi)].map((match) => match[0]);
  assert.ok(figures.length >= 3, 'P1 needs at least three real testimonials');
  for (const figure of figures) {
    const src = figure.match(/src="([^"]+)"/)?.[1] ?? '';
    assert.ok(existsSync(resolve(root, 'public', src.replace(/^\//, ''))), `testimonial image missing: ${src}`);
    assert.match(figure, /alt="[^"]{10,}"/);
    assert.match(figure, /<figcaption\b/);
  }
  assert.doesNotMatch(html, /class-selfie\.jpg|review-01\.jpg|Singha/i);
  assert.ok([...html.matchAll(/data-organization-case/g)].length >= 3);
});

test('mobile sticky booking stays hidden until the hero button has scrolled above the screen', () => {
  const html = pageHtml();
  assert.match(html, /getBoundingClientRect\(\)\.bottom < 0/);
  assert.match(html, /addEventListener\('scroll'/);
});

test('P1 says the same things as the locked mobile poster', () => {
  const html = pageHtml();
  const text = visibleText(html);

  for (const line of [
    'สิ่งที่คุณได้กลับไป',
    'หลักคิด System Design',
    'สำหรับออกแบบระบบงานในฝ่ายขาย',
    'AI Agent Office',
    'ผู้ช่วย AI ที่คุณสั่งงานผ่าน Telegram',
    'ระบบ AI ฝ่ายขายที่ใช้งานได้จริง',
    'CRM บอท LINE และระบบเอกสาร',
    'งานแอดมินที่ดูแลเซลล์ 2 คน',
    'ใช้เงินมากกว่า AI ราว 30 เท่าต่อปี',
    'แอดมิน 1 คน ดูแลเซลล์ 2 คน',
    '250,500 บาท',
    'AI Agent ทำงานบันทึกและเอกสาร',
    '8,400 บาท',
    'ส่วนต่างราว 242,100 บาท',
    '28,470 บาท จ่ายครั้งเดียว',
    'ตัวอย่างคำนวณ แอดมินเงินเดือน 20,000 บาท รวมประกันสังคม กับบัญชี AI 20 USD ต่อเดือน',
    'ผู้สอน FutureSkill ปี 2026',
    'ใช้ AI Agent ในบริษัทตัวเองทุกวัน',
  ]) {
    assert.ok(text.includes(line), `poster line missing on page: ${line}`);
  }
  assert.equal([...html.matchAll(/data-takeaway/g)].length, 3);
  // AI bar length is true to scale against the admin bar (8,400 of 250,500).
  assert.match(html, /style="width:3\.35%"/);
  assert.doesNotMatch(text, /ที่นั่งเหลือ|ขึ้นราคา|ด่วน|หมดเขต/);
});

test('old P1 URL redirects to /p1 and the old cohort shows no taken seats', () => {
  const redirects = readFileSync(resolve(root, 'public/_redirects'), 'utf8');
  assert.match(redirects, /^\/services\/ai-sales-agent-bootcamp \/p1 301$/m);
  const oldData = readFileSync(resolve(root, 'src/data/product-details/p1.ts'), 'utf8');
  assert.match(oldData, /seatsTaken: 0,/);
});

test('P1 opens with what the class teaches beside a real class photo, and never shows the BIS photo', () => {
  const html = pageHtml();
  const outcomes = html.slice(html.indexOf('data-section="outcomes"'), html.indexOf('data-section="fit"'));
  assert.match(outcomes, /src="\/p1\/learn\/class-group\.webp"/);
  assert.match(outcomes, /data-p1-booking/);
  // Pun 2026-12-09: workshop-seated (Footage f105) is Pun attending Dr. Saengsuk's BIS class, not one he ran.
  assert.doesNotMatch(html, /workshop-seated/);
  const testimonials = html.slice(html.indexOf('data-section="testimonials"'));
  assert.ok(testimonials.indexOf('denla-repeat-workshop') < testimonials.indexOf('ving-thanks'), 'teacher praise chat comes first');
});

test('P1 shows 20 seats in the hero and pairs every LINE button with Book Now', () => {
  const html = pageHtml();
  const hero = visibleText(html.slice(html.indexOf('data-section="hero"'), html.indexOf('data-section="outcomes"')));
  assert.match(hero, /รับแค่ 20 ท่านเท่านั้น/);
  const groups = [...html.matchAll(/<div\b[^>]*data-p1-actions[^>]*>([\s\S]*?)<\/div>/gi)].map((m) => m[1]);
  assert.ok(groups.length >= 4, 'header, learn, pricing and closing need a Book Now + LINE pair');
  for (const group of groups) {
    assert.match(group, /data-p1-book[\s\S]*href="#book"/);
    assert.match(group, /data-p1-booking[\s\S]*v-line/);
  }
  const sticky = html.slice(html.indexOf('data-sticky-booking'));
  assert.match(sticky, /href="#book"/);
  assert.match(sticky, /v-line/);
});

test('P1 Book Now form collects the contact fields and hands over to Stripe', () => {
  const html = pageHtml();
  const book = html.slice(html.indexOf('data-section="book"'), html.indexOf('data-section="faq"'));
  assert.match(book, /<form\b[^>]*id="p1-book-form"/);
  for (const name of ['name', 'company', 'phone', 'email', 'consent', 'honeypot-name']) {
    assert.match(book, new RegExp(`name="${name}"`), `missing field ${name}`);
  }
  assert.match(book, /type="email"[^>]*autocomplete="email"|autocomplete="email"[^>]*type="email"|type="email"/);
  assert.match(book, /role="alert"/);
  assert.match(visibleText(book), /Stripe/);
  assert.match(book, /data-p1-booking/);
});
