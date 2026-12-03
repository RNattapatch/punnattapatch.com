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

  assert.match(
    html,
    /<h1\b[^>]*>[\s\S]*บริษัทซื้อ CRM มาแล้ว[\s\S]*แต่หัวหน้ายังต้องไล่ถาม[\s\S]*เซลล์ทีละคนว่าดีลไหนต้องตาม[\s\S]*<\/h1>/,
  );
  assert.match(
    html,
    /<\/h1>[\s\S]{0,1200}ปั้นทีมขาย × AI : สร้างระบบบริหารฝ่ายขายที่ทีมใช้จริง/,
  );
  assert.match(text, /30 ถึง 31 มกราคม 2027 เวลา 09:00 ถึง 17:00/);
  assert.match(text, /28,470/);
  assert.match(html, /<meta\s+name="robots"\s+content="noindex,\s*nofollow"/i);
  assert.match(html, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1"/i);
});

test('credit-card payment is visible in the upper half of the page', () => {
  const text = visibleText(pageHtml());
  const cardIndex = text.indexOf('รูดบัตรเครดิตได้ หรือโอนเข้าบัญชีบริษัท');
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

test('P1 follows the approved round-two section order and workflow signature', () => {
  const html = pageHtml();
  const sections = [
    'hero',
    'two-teams',
    'one-work-cycle',
    'testimonials',
    'crm-ready',
    'winning-zone',
    'outcomes',
    'modules',
    'instructor',
    'fit',
    'bonuses',
    'pricing',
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
  assert.match(html, /วันที่หนึ่ง ออกแบบระบบจาก data และ workflow ของบริษัท/);
  assert.match(html, /วันที่สอง ให้ AI ปรับระบบตามแบบ แล้วทดลองกับข้อมูล/);
  assert.match(html, /<details\b[^>]*\bopen\b/);
});

test('P1 uses the approved real imagery and full-color eager logo wall', () => {
  const html = pageHtml();

  assert.match(html, /src="\/lp\/inhouse\/hero-pointing\.jpg"/);
  assert.match(html, /src="\/lp\/inhouse\/pun-ceo-profile\.jpg"/);
  assert.match(html, /src="\/lp\/inhouse\/class-full\.jpg"/);
  assert.doesNotMatch(html, /team-selfie\.jpg|receipt-3\.webp/);

  const logoImages = [...html.matchAll(/<img\b[^>]*data-client-logo[^>]*>/gi)].map((match) => match[0]);
  assert.equal(logoImages.length, 8);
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
  assert.match(text, /25 ถึง 35 ท่าน/);
  assert.match(text, /ค่าใช้จ่ายต่อเนื่อง/);
  assert.match(text, /คุณกลับไปพร้อมชิ้นงาน 5 ชิ้นที่ทดลองในห้องแล้ว/);
  assert.match(text, /เล่าโจทย์ทีมขายของคุณมาใน LINE ได้เลยครับ/);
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
