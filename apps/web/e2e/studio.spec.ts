import { deflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';

// The shop limits custom requests per address (3 per 10 minutes) and every test shares one server,
// so this file sends at most two requests in total. Keep it that way when adding tests.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
});

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

// A real 2 x 2 PNG, built here so the test needs no fixture file.
function tinyPng(): Buffer {
  const table = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (bytes: Buffer) => {
    let c = 0xffffffff;
    for (const b of bytes) c = table[(c ^ b) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0);
  header.writeUInt32BE(2, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  const row = Buffer.from([0, 0xf4, 0x3f, 0x5e, 0x4f, 0x46, 0xe5]); // filter byte, then two pixels
  const pixels = deflateSync(Buffer.concat([row, row]));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', pixels), chunk('IEND', Buffer.alloc(0))]);
}

const canvas = (page: Page) => page.getByTestId('stitch-canvas');

/** Blank sweater in size M, on the design step. */
async function openSweaterEditor(page: Page, locale = 'en') {
  await page.goto(`/${locale}/studio`);
  await page.getByTestId('template-sweater').click();
  await page.getByTestId('size-M').click();
  await page.getByTestId('step-next').click();
  await expect(canvas(page)).toBeVisible();
}

/** One drag across the middle of the canvas: mouse down, a few moves, mouse up. */
async function dragAcross(page: Page) {
  await canvas(page).scrollIntoViewIfNeeded();
  const box = (await canvas(page).boundingBox())!;
  const x = box.x + box.width / 2 - 60;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 15, { steps: 6 });
  await page.mouse.move(x + 120, y + 5, { steps: 6 });
  await page.mouse.up();
}

const changes = (page: Page) => page.getByTestId('stat-changes');
const rose = (page: Page) => page.getByTestId('yarn-stat-rose');

/** From the design step to a sent request, with one photo and a note. Returns the request page URL. */
async function sendRequest(page: Page, phone = '0750 123 4567') {
  await dragAcross(page);
  await expect(changes(page)).not.toHaveText('0');
  await page.getByTestId('step-next').click();

  await page.getByTestId('reference-input').setInputFiles({ name: 'inspiration.png', mimeType: 'image/png', buffer: tinyPng() });
  await expect(page.getByTestId('photo-thumb')).toHaveCount(1);
  await page.getByTestId('notes').fill('Please make the sleeves a little longer.');
  await page.getByTestId('step-next').click();

  await page.locator('#studio-name').fill('Layla Hassan');
  await page.locator('#studio-phone').fill(phone);
  await page.locator('#studio-phone').blur();
  await page.getByTestId('send-request').click();
  await expect(page).toHaveURL(/\/request\/CR-\d{6}\?t=[\w-]+$/);
}

test('a drag paints, the counts follow, and undo and redo walk it back and forth', async ({ page }) => {
  await openSweaterEditor(page);
  const stitches = await page.getByTestId('stat-stitches').textContent();
  await expect(changes(page)).toHaveText('0');
  await expect(rose(page)).toHaveCount(0);

  await dragAcross(page);
  await expect(changes(page)).not.toHaveText('0');
  await expect(rose(page)).toBeVisible();
  // Painting recolours stitches; it does not add any.
  await expect(page.getByTestId('stat-stitches')).toHaveText(stitches!);
  const painted = await changes(page).textContent();
  await expect(page.getByTestId('analysis-live')).toContainText(`${painted} colour changes`);

  // A whole drag is one undo step.
  await page.getByTestId('undo').click();
  await expect(changes(page)).toHaveText('0');
  await expect(rose(page)).toHaveCount(0);
  await expect(page.getByTestId('undo')).toBeDisabled();

  await page.getByTestId('redo').click();
  await expect(changes(page)).toHaveText(painted!);
  await expect(rose(page)).toBeVisible();

  await page.keyboard.press('Control+z');
  await expect(changes(page)).toHaveText('0');
  await page.keyboard.press('Control+Shift+z');
  await expect(changes(page)).toHaveText(painted!);
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+y');
  await expect(changes(page)).toHaveText(painted!);
});

test('fill, panel tabs, the chart view and zoom work', async ({ page }) => {
  await openSweaterEditor(page);
  await expect(canvas(page)).toHaveAttribute('aria-label', /Front panel/);

  await page.getByTestId('tool-fill').click();
  await expect(page.getByTestId('tool-fill')).toHaveAttribute('aria-pressed', 'true');
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(rose(page)).toBeVisible();
  // The fill reached the whole front, but the other three panels are still the base yarn.
  await expect(page.getByTestId('yarn-stat-snow')).toBeVisible();
  const roseStitches = Number(await rose(page).getAttribute('data-stitches'));
  expect(roseStitches).toBeGreaterThan(500);

  await page.getByTestId('panel-back').click();
  await expect(page.getByTestId('panel-back')).toHaveAttribute('aria-pressed', 'true');
  await expect(canvas(page)).toHaveAttribute('aria-label', /Back panel/);
  await page.getByTestId('panel-sleeve-left').click();
  await expect(canvas(page)).toHaveAttribute('aria-label', /Left sleeve panel/);

  await expect(page.getByTestId('view-colour')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('view-chart').click();
  await expect(page.getByTestId('view-chart')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('view-colour')).toHaveAttribute('aria-pressed', 'false');

  const scale = async () => Number(await canvas(page).getAttribute('data-scale'));
  await expect.poll(scale).toBeGreaterThan(0);
  const before = await scale();
  await page.getByTestId('zoom-in').click();
  await expect.poll(scale).toBeGreaterThan(before);
  await page.getByTestId('zoom-fit').click();
  await expect.poll(scale).toBeCloseTo(before, 1);
});

test('the canvas can be painted from the keyboard', async ({ page }) => {
  await openSweaterEditor(page);
  await canvas(page).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('cursor-info')).toContainText(/Row \d+, stitch \d+/);
  await page.keyboard.press('Space');
  await expect(rose(page)).toBeVisible();
  await expect(canvas(page)).toHaveAttribute('role', 'application');
  await page.keyboard.press('Control+z');
  await expect(rose(page)).toHaveCount(0);
});

test('stamps, replace colour and a warning that flags its rows', async ({ page }) => {
  await openSweaterEditor(page);
  await page.getByTestId('tool-stamp').click();
  await page.getByTestId('tile-all').click();
  await page.getByTestId('motif-stripes').click();
  await page.getByTestId('yarn-gold').click();
  await canvas(page).scrollIntoViewIfNeeded();
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId('yarn-stat-gold')).toBeVisible();

  // Replace the gold stripes by midnight across all panels, in one undo step.
  await page.getByTestId('replace-from').selectOption('gold');
  await page.getByTestId('replace-to').selectOption('midnight');
  await page.getByTestId('replace-scope').selectOption('all');
  await page.getByTestId('replace-apply').click();
  await expect(page.getByTestId('yarn-stat-midnight')).toBeVisible();
  await expect(page.getByTestId('yarn-stat-gold')).toHaveCount(0);

  // One tall stitch in a row of short ones is flagged in words, with the rows it affects.
  await page.getByTestId('tool-brush').click();
  await page.getByTestId('yarn-coal').click();
  await page.getByTestId('stitch-dc').click();
  await page.mouse.click(box.x + box.width / 2 + 40, box.y + box.height / 2 + 30);
  const warnings = page.getByTestId('warnings');
  await expect(warnings).toContainText('Mixed stitch heights');
  await expect(warnings).toContainText('Single stitches');
  const flag = page.locator('[data-warning="uneven_row"] button');
  await flag.click();
  await expect(flag).toHaveAttribute('aria-pressed', 'true');
  await flag.click();
  await expect(flag).toHaveAttribute('aria-pressed', 'false');
});

test('photos and notes become a request: upload, errors, send, then the request page', async ({ page }) => {
  const errors = collectErrors(page);
  await openSweaterEditor(page);
  await dragAcross(page);
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'photos');

  const input = page.getByTestId('reference-input');
  await input.setInputFiles({ name: 'inspiration.png', mimeType: 'image/png', buffer: tinyPng() });
  await expect(page.getByTestId('photo-thumb')).toHaveCount(1);
  await expect(page.getByTestId('photo-thumb').locator('img')).toBeVisible();

  // A text file is refused in the browser; one pretending to be a PNG is refused by the server.
  await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByTestId('photo-errors')).toContainText('notes.txt is not a JPEG, PNG or WebP image.');
  await input.setInputFiles({ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('this is not a png') });
  await expect(page.getByTestId('photo-errors')).toContainText('Only JPEG, PNG or WebP photos can be added.');
  await expect(page.getByTestId('photo-thumb')).toHaveCount(1);

  await page.getByTestId('notes').fill('Please make the sleeves a little longer.');
  await expect(page.getByTestId('notes-counter')).toContainText('/ 1,000');
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'send');

  // Send step: everything the maker will see, and the reassurance.
  await expect(page.getByTestId('panel-previews').locator('img')).toHaveCount(4);
  await expect(page.getByTestId('reassure')).toContainText('We review every design and confirm with you before making it');
  await expect(page.getByTestId('check-count')).toBeVisible();
  await expect(page.getByTestId('measurement-list')).toContainText('96 cm');

  // Empty contact details are refused before anything is sent.
  await page.getByTestId('send-request').click();
  await expect(page.locator('#studio-name-error')).toBeVisible();
  await expect(page.locator('#studio-phone-error')).toBeVisible();
  await expect(page.locator('#studio-name')).toBeFocused();

  await page.locator('#studio-name').fill('Layla Hassan');
  await page.locator('#studio-phone').fill('0750 123 4567');
  await page.locator('#studio-phone').blur();
  await expect(page.getByTestId('phone-normalized')).toContainText('+9647501234567');
  await page.getByTestId('send-request').click();

  await expect(page).toHaveURL(/\/en\/request\/CR-\d{6}\?t=[\w-]+$/);
  await expect(page.getByTestId('request-number')).toHaveText(/^CR-\d{6}$/);
  await expect(page.locator('[data-step="submitted"]')).toHaveAttribute('data-state', 'current');
  await expect(page.locator('[data-step="submitted"]')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('[data-step="reviewing"]')).toHaveAttribute('data-state', 'todo');
  await expect(page.getByText('We are still working out your price.')).toBeVisible();
  await expect(page.getByText('We send you a price by phone or WhatsApp.')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByText('Please make the sleeves a little longer.')).toBeVisible();

  // Every panel preview and the photo thumbnail really loaded.
  const previews = page.getByTestId('panel-previews').locator('img');
  await expect(previews).toHaveCount(4);
  await page.waitForLoadState('networkidle');
  for (const img of await previews.all()) await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  const photo = page.getByTestId('request-photos').locator('img');
  await expect(photo).toHaveCount(1);
  await expect.poll(() => photo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);

  // The draft is gone from this device.
  expect(await page.evaluate(() => localStorage.getItem('nexs-studio-draft'))).toBeNull();
  expect(errors).toEqual([]);

  // The photo route: the right token gets the image, a wrong one gets a 404.
  const src = (await photo.getAttribute('src'))!;
  const ok = await page.request.get(src);
  expect(ok.status()).toBe(200);
  expect(ok.headers()['content-type']).toBe('image/png');
  expect(ok.headers()['cache-control']).toBe('private, no-store');
  expect(ok.headers()['x-content-type-options']).toBe('nosniff');
  expect(ok.headers()['content-disposition']).toBe('inline');
  expect(ok.headers()['referrer-policy']).toBe('no-referrer');
  const wrong = await page.request.get(src.replace(/t=[\w-]+/, 't=not-the-token-not-the-token'));
  expect(wrong.status()).toBe(404);
  const noToken = await page.request.get(src.split('?')[0]!);
  expect(noToken.status()).toBe(404);

  // The page itself needs both halves of the link too.
  const url = new URL(page.url());
  const bad = await page.goto(`${url.pathname}?t=not-the-token-not-the-token`);
  expect(bad?.status()).toBe(404);
});

test('?from= starts on the piece with its own yarn, and the product page links here', async ({ page }) => {
  await page.goto('/en/studio?from=bobble-cardigan');
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'measurements');
  await expect(page.getByText('Based on Bobble Cardigan')).toBeVisible();
  await page.getByTestId('step-next').click();

  await expect(page.getByTestId('panel-front-left')).toBeVisible();
  await expect(page.getByTestId('panel-front-right')).toBeVisible();
  await expect(page.getByTestId('panel-sleeve-right')).toBeVisible();
  await expect(page.getByTestId('yarn-stat-rose')).toBeVisible();
  await expect(page.getByTestId('yarn-stat-snow')).toHaveCount(0);

  await page.goto('/en/studio?from=chain-beanie&step=measurements');
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'measurements');
  await expect(page.locator('#measure-head')).toBeVisible();
  await expect(page.locator('#measure-chest')).toHaveCount(0);

  // A tote needs no measurements, so the flow skips that step.
  await page.goto('/en/studio?from=granny-tote');
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'design');
  await expect(page.getByTestId('step-header').locator('[data-step="measurements"]')).toHaveCount(0);

  await page.goto('/en/shop/bobble-cardigan');
  await expect(page.getByRole('link', { name: 'Customise this piece' })).toHaveAttribute('href', '/en/studio?from=bobble-cardigan');
  await expect(page.getByRole('link', { name: 'Custom', exact: true })).toHaveAttribute('href', '/en/studio?from=bobble-cardigan&step=measurements');
});

test('measurements are checked, and changing them later asks before rebuilding the grid', async ({ page }) => {
  await page.goto('/en/studio');
  await page.getByTestId('template-sweater').click();
  await page.getByTestId('size-L').click();
  await expect(page.locator('#measure-chest')).toHaveValue('104');
  await expect(page.getByTestId('size-L')).toHaveAttribute('aria-pressed', 'true');

  await page.locator('#measure-chest').fill('300');
  await expect(page.getByTestId('size-L')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('step-next').click();
  await expect(page.locator('#measure-chest-error')).toContainText('between 60 and 160 cm');
  await expect(page.locator('#measure-chest')).toBeFocused();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'measurements');

  await page.getByTestId('size-M').click();
  await expect(page.locator('#measure-chest-error')).toHaveCount(0);
  await page.getByTestId('step-next').click();
  await dragAcross(page);
  await expect(changes(page)).not.toHaveText('0');

  // Back to the measurements: the same numbers go straight through, new ones ask first.
  await page.getByTestId('step-back').click();
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'design');
  await page.getByTestId('step-back').click();
  await page.locator('#measure-length').fill('70');
  await page.getByTestId('step-next').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByTestId('confirm-yes').click();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'design');
  await expect(changes(page)).toHaveText('0');
});

test('the draft survives a reload, and Start over clears it', async ({ page }) => {
  await openSweaterEditor(page);
  await dragAcross(page);
  await expect(changes(page)).not.toHaveText('0');
  const painted = await changes(page).textContent();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('nexs-studio-draft')?.includes('"step":"design"'))).toBe(true);

  await page.reload();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'design');
  await expect(changes(page)).toHaveText(painted!);
  await expect(rose(page)).toBeVisible();

  await page.getByTestId('start-over').click();
  await page.getByRole('dialog').getByTestId('confirm-yes').click();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'start');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('nexs-studio-draft'))).toBeNull();
  await page.reload();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'start');
});

test('/ckb studio renders right to left around a canvas that does not mirror', async ({ page }) => {
  const errors = collectErrors(page);
  await openSweaterEditor(page, 'ckb');

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('studio')).toHaveCSS('direction', 'rtl');
  await expect(canvas(page)).toBeVisible();
  // The garment is a drawing: its box stays left to right.
  await expect(canvas(page).locator('xpath=..')).toHaveCSS('direction', 'ltr');
  await expect(page.getByTestId('panel-front')).toBeVisible();

  await dragAcross(page);
  await expect(changes(page)).not.toHaveText('0');
  await sendRequest(page, '0750 123 4567');

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('request-number')).toHaveText(/^CR-\d{6}$/);
  await expect(page.getByTestId('panel-previews').locator('img')).toHaveCount(4);
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('the studio and the home page entry points load without page errors in /en', async ({ page }) => {
  const errors = collectErrors(page);
  for (const path of ['/en/studio', '/en/studio?from=bobble-cardigan&step=design', '/en']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  await page.getByRole('link', { name: 'Open the studio' }).click();
  await expect(page).toHaveURL(/\/en\/studio$/);
  expect(errors).toEqual([]);
});
