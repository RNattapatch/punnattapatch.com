import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const personaHtmlPath = resolve(root, 'public/tools/persona/index.html');
const personaScriptPath = resolve(root, 'public/tools/persona/persona.js');
const personaExamplesPath = resolve(root, 'public/tools/persona/examples.json');
const denlaHtmlPath = resolve(root, 'public/class/denla/index.html');
const outlinePath = resolve(root, 'public/class/denla/outline.pdf');

test('persona tool ships as an indexable static page with the required stack and metadata', () => {
  assert.equal(existsSync(personaHtmlPath), true, 'persona index must exist');
  assert.equal(existsSync(personaScriptPath), true, 'persona script must exist');
  assert.equal(existsSync(personaExamplesPath), true, 'persona examples must exist as standalone data');

  const html = readFileSync(personaHtmlPath, 'utf8');
  const daisyPosition = html.indexOf('daisyui@5');
  const tailwindPosition = html.indexOf('@tailwindcss/browser@4');

  assert.ok(daisyPosition >= 0, 'DaisyUI 5 must be loaded');
  assert.ok(tailwindPosition > daisyPosition, 'DaisyUI must load before Tailwind');
  assert.match(html, /family=Prompt/);
  assert.match(html, /family=Sarabun/);
  assert.match(html, /html-to-image/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="description"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/punnattapatch\.com\/tools\/persona\/"/);
  assert.match(html, /<meta property="og:image" content="https:\/\/punnattapatch\.com\/og-image\.jpg"/);
  assert.match(html, /<link rel="icon"/);
  assert.doesNotMatch(html, /name="robots"[^>]*noindex/i);
});

test('persona examples contain ten general and six Denla records with every field complete', () => {
  const examples = JSON.parse(readFileSync(personaExamplesPath, 'utf8'));
  const requiredKeys = ['name', 'business', 'quote', 'context', 'decision', 'outcome', 'trigger', 'concern', 'criteria', 'budget', 'channel'];
  const generalIds = [
    'buy-b2b-distributor-founder',
    'buy-manufacturer-agent-network',
    'buy-online-brand-founder',
    'buy-retail-shop-owner',
    'buy-clinic-content-owner',
    'buy-small-dealer-owner',
    'near-owner-top-seller',
    'near-factory-exec-quotes',
    'near-education-owner',
    'warm-sme-sales-team-owner',
  ];
  const denlaNames = [
    'แม่นักเทียบ',
    'บ้านที่มีประถมในใจแล้ว',
    'พ่อแม่ที่ห่วงว่าลูกยังเล็ก',
    'บ้านที่ต้องถามที่บ้านก่อน',
    'นักเลือกที่เดินดูหลายรอบ',
    'บ้านสายพัฒนาการรอบด้าน',
  ];

  assert.deepEqual(examples.general.map((example) => example.id), generalIds);
  assert.deepEqual(examples.denla.map((example) => example.name), denlaNames);
  assert.equal(examples.general.length, 10);
  assert.equal(examples.denla.length, 6);

  for (const example of [...examples.general, ...examples.denla]) {
    assert.equal(example.label, 'ตัวอย่างสมมติ', `${example.id} must show the privacy label`);
    for (const key of requiredKeys) {
      assert.equal(typeof example[key], 'string', `${example.id}.${key} must be text`);
      assert.ok(example[key].trim(), `${example.id}.${key} must not be blank`);
      assert.doesNotMatch(example[key], /[·•—–]/u, `${example.id}.${key} must not contain banned marks`);
      assert.doesNotMatch(example[key], /(^|\s)[*-]\s/u, `${example.id}.${key} must not contain bullets`);
    }
    const visibleText = requiredKeys.map((key) => example[key]).join(' ');
    assert.doesNotMatch(visibleText, /\bSME\b/i, `${example.id} must use เจ้าของกิจการ instead of SME`);
    assert.doesNotMatch(visibleText, /\bลีด\b/i, `${example.id} must use ลูกค้า instead of ลีด`);
    assert.doesNotMatch(visibleText, /คอร์ส/u, `${example.id} must use คลาส instead of คอร์ส`);
  }
});

test('persona tool contains every brief field and all save actions', () => {
  const html = readFileSync(personaHtmlPath, 'utf8');
  const visibleRequirements = [
    'ชื่อเรียก Persona',
    'ธุรกิจของคุณ',
    'คำพูดที่ลูกค้าแบบนี้พูดบ่อย 1 ประโยค',
    'คนที่มีส่วนตัดสินใจ',
    'ผลที่อยากเห็น',
    'เหตุที่เริ่มหาและกำหนดเวลา',
    'สิ่งที่กังวลและประสบการณ์เดิม',
    'เกณฑ์เลือกและหลักฐานที่ต้องเห็น',
    'งบและข้อจำกัด',
    'ช่องทางและวิธีคุยที่เขาชอบ',
    'ดูตัวอย่าง',
    'ใช้ตัวอย่างนี้เป็นจุดเริ่ม',
    'เซฟเป็นรูป',
    'เซฟเป็น PDF',
    'คัดลอกข้อความ',
    'อยากให้ช่วยดู Persona ทักมาเล่าโจทย์ได้เลยครับ',
    '@pun_nattapatch',
    'ปั้นทีมขาย × AI',
  ];

  for (const text of visibleRequirements) {
    assert.ok(html.includes(text), `persona page must contain: ${text}`);
  }
});

test('persona behavior persists data, supports multiple records, and handles in-app saves', () => {
  const script = readFileSync(personaScriptPath, 'utf8');
  assert.match(script, /localStorage\.setItem/);
  assert.match(script, /localStorage\.getItem/);
  assert.match(script, /htmlToImage\.toPng/);
  assert.match(script, /1080/);
  assert.match(script, /1350/);
  assert.match(script, /Line\\\//i);
  assert.match(script, /FBAN/);
  assert.match(script, /window\.open/);
  assert.match(script, /กดค้างที่รูปเพื่อบันทึก/);
  assert.match(script, /window\.print/);
  assert.match(script, /navigator\.clipboard/);
  assert.match(script, /className === ['"]denla['"]/);
});

test('Denla class page is noindex and keeps all four destinations usable', () => {
  assert.equal(existsSync(denlaHtmlPath), true, 'Denla class page must exist');
  assert.equal(existsSync(outlinePath), true, 'existing outline.pdf must remain');

  const html = readFileSync(denlaHtmlPath, 'utf8');
  assert.match(html, /name="robots" content="noindex/);
  assert.match(html, /จิตวิทยาการขายเชิงที่ปรึกษา สำหรับทีม Admission โรงเรียนอนุบาลเด่นหล้า เพชรเกษม/);
  assert.match(html, /4 ธันวาคม 2569/);
  assert.match(html, /href="\/class\/denla\/slides\.pdf"/);
  assert.match(html, /href="\/class\/denla\/action-plan\.pdf"/);
  assert.match(html, /data-resource="slides"[^>]+aria-disabled="true"/);
  assert.match(html, /data-resource="action-plan"[^>]+aria-disabled="true"/);
  assert.match(html, /href="\/tools\/persona\/\?class=denla"/);
  assert.match(html, /href="https:\/\/lin\.ee\/ioSnSUG"/);
  assert.match(html, /method:\s*['"]HEAD['"]/);
  assert.match(html, /จะเปิดให้ดาวน์โหลดหลังคลาส/);
});
