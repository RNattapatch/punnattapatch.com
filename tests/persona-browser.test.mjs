import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { extname, normalize, resolve } from 'node:path';
import test, { after, before } from 'node:test';
import { chromium, webkit } from 'playwright';
import sharp from 'sharp';

const root = resolve(import.meta.dirname, '..');
const publicRoot = resolve(root, 'public');
const shotRoot = process.env.PERSONA_SHOT_DIR || resolve(root, 'test-results/persona');
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

let baseUrl;
let server;

before(async () => {
  mkdirSync(shotRoot, { recursive: true });
  server = createServer((request, response) => {
    const requestUrl = new URL(request.url, 'http://127.0.0.1');
    let pathname = decodeURIComponent(requestUrl.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const relativePath = normalize(pathname).replace(/^[/\\]+/, '');
    const filePath = resolve(publicRoot, relativePath);

    if (!filePath.startsWith(publicRoot)) {
      response.writeHead(403).end();
      return;
    }

    try {
      const body = readFileSync(filePath);
      response.writeHead(200, {
        'content-type': mimeTypes[extname(filePath)] || 'application/octet-stream',
        'content-length': body.length,
      });
      if (request.method === 'HEAD') response.end();
      else response.end(body);
    } catch {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
    }
  });

  await new Promise((resolveReady) => server.listen(0, '127.0.0.1', resolveReady));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolveClosed) => server.close(resolveClosed));
});

const projects = [
  { name: 'chromium', browserType: chromium },
  { name: 'webkit', browserType: webkit },
];
const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];

for (const project of projects) {
  for (const viewport of viewports) {
    test(`${project.name} ${viewport.name} persists Denla data and downloads a 1080 by 1350 image`, { timeout: 90_000 }, async () => {
      const browser = await project.browserType.launch({ headless: true });
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      const uniqueName = `ครอบครัวทดสอบ ${project.name} ${viewport.name}`;

      await page.goto(`${baseUrl}/tools/persona/?class=denla`, { waitUntil: 'networkidle' });
      await assert.doesNotReject(() => page.locator('#page-title').waitFor());
      assert.equal(await page.locator('#page-title').textContent(), 'คลาส ทีม Admission อนุบาลเด่นหล้า');
      await assert.doesNotReject(() => page.locator('#context-label').waitFor());
      assert.equal(await page.locator('#context-label').textContent(), 'บริบทของครอบครัว');

      await page.locator('[data-example-card]').first().click();
      await page.getByRole('button', { name: 'ใช้ตัวอย่างนี้เป็นจุดเริ่ม' }).click();
      await page.locator('#persona-name').fill(uniqueName);
      await page.locator('#business').fill('โรงเรียนอนุบาลเด่นหล้า');
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.locator('#persona-name').inputValue(), uniqueName);
      assert.equal(await page.locator('#business').inputValue(), 'โรงเรียนอนุบาลเด่นหล้า');

      await page.evaluate(() => {
        window.__personaPrintCalled = false;
        window.print = () => { window.__personaPrintCalled = true; };
      });
      await page.getByRole('button', { name: 'เซฟเป็น PDF' }).click();
      assert.equal(await page.evaluate(() => window.__personaPrintCalled), true);
      await page.emulateMedia({ media: 'print' });
      assert.equal(await page.locator('#print-sheet').evaluate((element) => getComputedStyle(element).display), 'flex');
      assert.equal(await page.locator('main').evaluate((element) => getComputedStyle(element).display), 'none');
      await page.emulateMedia({ media: 'screen' });

      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: 'เซฟเป็นรูป' }).click();
      const download = await downloadPromise;
      const imagePath = resolve(shotRoot, `${project.name}-${viewport.name}-persona-export.png`);
      await download.saveAs(imagePath);
      const metadata = await sharp(imagePath).metadata();
      assert.equal(metadata.width, 1080);
      assert.equal(metadata.height, 1350);
      const avatarRegion = await sharp(imagePath)
        .extract({ left: 950, top: 85, width: 44, height: 44 })
        .png()
        .toBuffer();
      const avatarStats = await sharp(avatarRegion).stats();
      assert.ok(
        avatarStats.channels.slice(0, 3).some((channel) => channel.stdev > 10),
        'saved card must contain the Pun avatar instead of an empty circle',
      );

      await page.getByRole('button', { name: 'เพิ่ม Persona' }).click();
      await page.locator('#persona-name').fill(`แบบที่สอง ${project.name}`);
      assert.equal(await page.locator('[data-persona-item]').count(), 3);

      await page.screenshot({
        path: resolve(shotRoot, `${project.name}-${viewport.name}-persona.png`),
        fullPage: true,
      });

      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.locator('[data-persona-item]').count(), 3);
      await page.locator('[data-persona-item]').nth(1).click();
      assert.equal(await page.locator('#persona-name').inputValue(), uniqueName);
      await page.locator('[data-persona-item]').nth(2).click();
      await page.getByRole('button', { name: 'ลบ Persona นี้' }).click();
      await page.getByRole('button', { name: 'ลบ Persona', exact: true }).click();
      assert.equal(await page.locator('[data-persona-item]').count(), 2);
      await page.locator('[data-persona-item]').nth(1).click();
      assert.equal(await page.locator('#persona-name').inputValue(), uniqueName);

      await page.goto(`${baseUrl}/class/denla/`, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => document.querySelector('[data-resource="slides"]')?.getAttribute('aria-disabled') === 'true');
      assert.match(await page.locator('[data-resource="slides"]').textContent(), /จะเปิดให้ดาวน์โหลดหลังคลาส/);
      assert.match(await page.locator('[data-resource="action-plan"]').textContent(), /จะเปิดให้ดาวน์โหลดหลังคลาส/);
      await page.screenshot({
        path: resolve(shotRoot, `${project.name}-${viewport.name}-class.png`),
        fullPage: true,
      });

      await context.close();
      await browser.close();
    });
  }
}

test('default mode lists ten examples and copies the selected example into a new Persona', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/tools/persona/`, { waitUntil: 'networkidle' });
  assert.notEqual(await page.locator('#page-title').textContent(), 'คลาส ทีม Admission อนุบาลเด่นหล้า');
  await assert.doesNotReject(() => page.locator('#context-label').waitFor());
  assert.equal(await page.locator('#context-label').textContent(), 'บริบทของลูกค้า');
  const exampleBusinessWhiteSpace = await page.locator('[data-example-card]').first().locator('span').nth(2).evaluate((element) => getComputedStyle(element).whiteSpace);
  const fieldAccessibility = await page.locator('[data-key]').evaluateAll((fields) => fields.map((field) => ({
    name: field.getAttribute('name'),
    describedBy: field.getAttribute('aria-describedby'),
    hasDescription: Boolean(field.getAttribute('aria-describedby') && document.getElementById(field.getAttribute('aria-describedby'))),
    autocomplete: field.tagName === 'TEXTAREA' ? field.getAttribute('autocomplete') : 'not-a-textarea',
  })));
  assert.ok(fieldAccessibility.every((field) => field.name), 'every Persona field must have a form name');
  assert.ok(fieldAccessibility.every((field) => field.describedBy && field.hasDescription), 'every Persona field must point to its hint');
  assert.ok(fieldAccessibility.every((field) => field.autocomplete !== null), 'textareas must declare autocomplete behavior');
  assert.equal(await page.locator('[data-example-card]').count(), 10);
  await page.locator('[data-example-card]').first().click();
  await page.getByRole('dialog', { name: 'ดูตัวอย่าง Persona' }).waitFor();
  assert.equal(await page.getByRole('dialog').getByText('ตัวอย่างสมมติ', { exact: true }).count(), 1);
  assert.equal(await page.getByRole('dialog').locator('[data-example-field]').count(), 8);
  await page.getByRole('button', { name: 'ใช้ตัวอย่างนี้เป็นจุดเริ่ม' }).click();
  assert.equal(await page.locator('#persona-name').inputValue(), 'เจ้าของตัวแทนจำหน่ายเครื่องจักร');
  assert.equal(await page.locator('[data-persona-item]').count(), 2);
  await page.getByRole('button', { name: 'คัดลอกข้อความ' }).click();
  const copiedText = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(copiedText, /เจ้าของตัวแทนจำหน่ายเครื่องจักร/);
  assert.match(copiedText, /8\. ช่องทางและวิธีคุยที่เขาชอบ/);
  await context.close();
  await browser.close();
  assert.equal(exampleBusinessWhiteSpace, 'nowrap', 'example business must stay on one line in the card strip');
});

test('opening an example preserves a Persona that already has answers', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/tools/persona/?class=denla`, { waitUntil: 'networkidle' });
  await page.locator('#persona-name').fill('ครอบครัวที่ต้องเก็บไว้');
  await page.locator('#context').fill('คำตอบเดิมที่ห้ามหาย');

  assert.equal(await page.locator('[data-example-card]').count(), 16);
  const firstSixNames = await page.locator('[data-example-card] [data-example-name]').evaluateAll((nodes) => nodes.slice(0, 6).map((node) => node.textContent));
  assert.deepEqual(firstSixNames, [
    'แม่นักเทียบ',
    'บ้านที่มีประถมในใจแล้ว',
    'พ่อแม่ที่ห่วงว่าลูกยังเล็ก',
    'บ้านที่ต้องถามที่บ้านก่อน',
    'นักเลือกที่เดินดูหลายรอบ',
    'บ้านสายพัฒนาการรอบด้าน',
  ]);
  await page.locator('[data-example-card]').nth(2).click();
  assert.equal(await page.locator('[data-persona-item]').count(), 1, 'read-only preview must not create a Persona');
  await page.getByRole('button', { name: 'ใช้ตัวอย่างนี้เป็นจุดเริ่ม' }).click();
  assert.equal(await page.locator('[data-persona-item]').count(), 2);
  assert.equal(await page.locator('#persona-name').inputValue(), 'พ่อแม่ที่ห่วงว่าลูกยังเล็ก');
  await page.locator('[data-persona-item]').first().click();
  assert.equal(await page.locator('#persona-name').inputValue(), 'ครอบครัวที่ต้องเก็บไว้');
  assert.equal(await page.locator('#context').inputValue(), 'คำตอบเดิมที่ห้ามหาย');

  await context.close();
  await browser.close();
});

test('editing a sample removes the sample label', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/tools/persona/`, { waitUntil: 'networkidle' });
  await page.locator('[data-example-card]').first().click();
  await page.getByRole('button', { name: 'ใช้ตัวอย่างนี้เป็นจุดเริ่ม' }).click();
  await page.locator('#example-label').waitFor({ state: 'visible' });
  await page.locator('#persona-name').fill('Persona ที่แก้เองแล้ว');
  await page.locator('#example-label').waitFor({ state: 'hidden' });
  assert.equal(await page.locator('[data-output="example"]').textContent(), '');

  await context.close();
  await browser.close();
});

test('export refuses overlong content without discarding the saved answer', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const longAnswer = 'ก'.repeat(500);
  await page.goto(`${baseUrl}/tools/persona/`, { waitUntil: 'networkidle' });
  await page.locator('#context').fill(longAnswer);
  await page.evaluate(() => {
    window.__personaPrintCalled = false;
    window.print = () => { window.__personaPrintCalled = true; };
  });

  await page.getByRole('button', { name: 'เซฟเป็นรูป' }).click();
  assert.match(await page.locator('#action-status').textContent(), /ยาวเกินพื้นที่การ์ด/);
  await page.getByRole('button', { name: 'เซฟเป็น PDF' }).click();
  assert.equal(await page.evaluate(() => window.__personaPrintCalled), false);
  assert.match(await page.locator('#action-status').textContent(), /ข้อมูลเดิมยังเซฟอยู่/);
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('#context').inputValue(), longAnswer);

  await context.close();
  await browser.close();
});

test('content at every export limit fits the image and A4 layouts', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/tools/persona/`, { waitUntil: 'networkidle' });
  const limits = {
    name: 70,
    business: 70,
    quote: 110,
    context: 180,
    decision: 180,
    outcome: 180,
    trigger: 180,
    concern: 180,
    criteria: 180,
    budget: 180,
    channel: 180,
  };
  for (const [key, limit] of Object.entries(limits)) {
    await page.locator(`[data-key="${key}"]`).fill('ก'.repeat(limit));
  }

  const imageOverflow = await page.locator('#export-card').evaluate((card) => {
    const elements = [
      card,
      card.querySelector('.export-head'),
      card.querySelector('.export-quote'),
      ...card.querySelectorAll('.export-field'),
    ];
    return elements.filter((element) => element.scrollHeight > element.clientHeight + 1).map((element) => element.className);
  });
  assert.deepEqual(imageOverflow, [], `image export must not clip: ${imageOverflow.join(', ')}`);

  await page.emulateMedia({ media: 'print' });
  const printOverflow = await page.locator('#print-sheet').evaluate((sheet) => {
    const elements = [
      sheet,
      sheet.querySelector('.print-head'),
      sheet.querySelector('.print-quote'),
      ...sheet.querySelectorAll('.print-field'),
    ];
    return elements.filter((element) => element.scrollHeight > element.clientHeight + 1).map((element) => element.className);
  });
  assert.deepEqual(printOverflow, [], `print export must not clip: ${printOverflow.join(', ')}`);

  await context.close();
  await browser.close();
});

test('invalid and older stored data stays recoverable during startup', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const storageKey = 'pun-persona-generator-v1';
  const backupKey = `${storageKey}-backup`;
  await page.goto(`${baseUrl}/tools/persona/`, { waitUntil: 'networkidle' });

  const invalidRaw = '{not-json';
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: storageKey, value: invalidRaw });
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), storageKey), invalidRaw, 'startup must not overwrite unreadable data');

  const olderRaw = JSON.stringify({
    personas: [null, { id: '', name: 42, context: 'ข้อมูลเดิมที่กู้กลับมาได้' }],
    activeId: '',
  });
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: storageKey, value: olderRaw });
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('#context').inputValue(), 'ข้อมูลเดิมที่กู้กลับมาได้');
  assert.equal(await page.locator('#persona-name').inputValue(), '');
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), backupKey), olderRaw);
  const normalized = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), storageKey));
  assert.equal(normalized.personas.length, 1);
  assert.ok(normalized.personas[0].id);

  await context.close();
  await browser.close();
});

test('LINE in-app browser opens an image page with the long-press instruction', { timeout: 90_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 Line/14.0.0',
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/tools/persona/?class=denla`, { waitUntil: 'networkidle' });
  await page.locator('[data-example-card]').first().click();
  await page.getByRole('button', { name: 'ใช้ตัวอย่างนี้เป็นจุดเริ่ม' }).click();
  await page.getByRole('button', { name: 'เซฟเป็น PDF' }).click();
  await page.getByText('เบราว์เซอร์ในแอปนี้บันทึก PDF ไม่ได้', { exact: false }).waitFor();
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'เซฟเป็นรูป' }).click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await popup.getByText('กดค้างที่รูปเพื่อบันทึก', { exact: true }).waitFor();
  assert.match(await popup.locator('img').getAttribute('src'), /^data:image\/png/);
  await context.close();
  await browser.close();
});
