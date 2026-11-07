import { expect, test, type Page } from '@playwright/test';

const LOCALES = ['en', 'tr', 'ar', 'ckb', 'kmr'] as const;
const cover = (page: Page) => page.getByTestId('cover');
const caption = (page: Page) => cover(page).locator('.nx-line').first();
const stand = (page: Page) => page.locator('[data-stand-button]');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
});

for (const code of LOCALES) {
  for (const size of [
    { width: 1360, height: 860 },
    { width: 390, height: 844 },
  ]) {
    test(`/${code} at ${size.width}x${size.height}: heading, both calls to action, no horizontal overflow`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto(`/${code}`);
      await page.waitForLoadState('networkidle');
      await expect(cover(page)).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(cover(page).locator('h1')).toBeVisible();
      await expect(cover(page).getByRole('link')).toHaveCount(2);
      for (const link of await cover(page).getByRole('link').all()) await expect(link).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test('the English cover has both named calls to action', async ({ page }) => {
  await page.goto('/en');
  await expect(page.getByRole('link', { name: 'Shop the drop' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Design your own' })).toBeVisible();
});

test('the first cover picture loads', async ({ page }) => {
  await page.goto('/en');
  await page.waitForLoadState('networkidle');
  const bg = await page.locator('[data-issue] > span').first().evaluate((el) => getComputedStyle(el).backgroundImage);
  const url = /url\(["']?(.*?)["']?\)/.exec(bg)?.[1];
  expect(url, `background-image was ${bg}`).toBeTruthy();
  const res = await page.request.get(new URL(url!, page.url()).toString());
  expect(res.status()).toBe(200);
});

test('the heading does not overlap the first piece at desktop width', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 860 });
  await page.goto('/en');
  await page.waitForLoadState('networkidle');
  const h1 = await cover(page).locator('h1').boundingBox();
  // The stand button is wider than the picture, so measure the first piece's own box.
  const piece = await page.locator('[data-issue]').first().boundingBox();
  expect(h1).not.toBeNull();
  expect(piece).not.toBeNull();
  const overlaps = piece!.x < h1!.x + h1!.width && piece!.x + piece!.width > h1!.x && piece!.y < h1!.y + h1!.height && piece!.y + piece!.height > h1!.y;
  expect(overlaps, `piece ${JSON.stringify(piece)} overlaps h1 ${JSON.stringify(h1)}`).toBe(false);
});

test('"Next piece" turns the cover from Loop Cardigan to Shell Top', async ({ page }) => {
  await page.goto('/en');
  await page.waitForLoadState('networkidle');
  await expect(caption(page)).toHaveText('Loop Cardigan');
  await page.getByRole('button', { name: 'Next piece' }).click();
  await expect(caption(page)).toHaveText('Shell Top', { timeout: 4000 });
});

test('the cover moves on by itself and wraps from 04 / 04 to 01 / 04 without page errors', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/en');
  await page.waitForLoadState('networkidle');
  await page.mouse.move(2, 2);
  const counter = cover(page).getByText(/^\d\d \/ \d\d$/);
  await expect(counter).toHaveText('01 / 04');
  await expect(counter).toHaveText('02 / 04', { timeout: 16_000 });
  await expect(counter).toHaveText('03 / 04', { timeout: 16_000 });
  await expect(counter).toHaveText('04 / 04', { timeout: 16_000 });
  await expect(counter).toHaveText('01 / 04', { timeout: 16_000 });
  expect(errors).toEqual([]);
});

test('the cover waits while the mouse rests on the lower part of the piece', async ({ page }) => {
  test.setTimeout(30_000);
  await page.setViewportSize({ width: 1360, height: 860 });
  await page.goto('/en');
  await page.waitForLoadState('networkidle');
  const counter = cover(page).getByText(/^\d\d \/ \d\d$/);
  await expect(counter).toHaveText('01 / 04');
  const box = await page.locator('[data-issue][data-active]').boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height * 0.93;
  await page.mouse.move(x - 20, y - 20);
  await page.mouse.move(x, y, { steps: 5 });
  await page.waitForTimeout(8000);
  await expect(counter).toHaveText('01 / 04');
});

test('the stand button opens the quick view', async ({ page }) => {
  await page.goto('/en');
  await page.waitForLoadState('networkidle');
  await stand(page).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Loop Cardigan' })).toBeVisible();
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('"Next piece" changes the caption at once and nothing moves on by itself', async ({ page }) => {
    await page.goto('/en');
    await page.waitForLoadState('networkidle');
    await expect(caption(page)).toHaveText('Loop Cardigan');
    await page.getByRole('button', { name: 'Next piece' }).click();
    await expect(caption(page)).toHaveText('Shell Top', { timeout: 500 });
    await page.waitForTimeout(7000);
    await expect(caption(page)).toHaveText('Shell Top');
  });
});
