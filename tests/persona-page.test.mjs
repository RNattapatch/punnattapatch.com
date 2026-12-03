import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const personaHtmlPath = resolve(root, 'public/tools/persona/index.html');
const personaScriptPath = resolve(root, 'public/tools/persona/persona.js');
const denlaHtmlPath = resolve(root, 'public/class/denla/index.html');
const outlinePath = resolve(root, 'public/class/denla/outline.pdf');

test('persona tool ships as an indexable static page with the required stack and metadata', () => {
  assert.equal(existsSync(personaHtmlPath), true, 'persona index must exist');
  assert.equal(existsSync(personaScriptPath), true, 'persona script must exist');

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
