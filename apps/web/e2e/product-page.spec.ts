import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
});

const sizes = (page: Page) => page.getByRole('group', { name: 'Size' });

test('product page: adding with no size asks for one; choosing L adds', async ({ page }) => {
  await page.goto('/en/shop/bobble-cardigan');
  const add = page.getByTestId('add-to-bag');
  await expect(add).toContainText('Choose a size');
  await add.click();
  await expect(page.getByText('Choose a size first')).toBeVisible();
  await expect(page.getByTestId('bag-count')).toBeHidden();
  await sizes(page).getByRole('button', { name: 'L', exact: true }).click();
  await expect(add).toContainText('Add to bag · L');
  await add.click();
  await expect(page.getByTestId('bag-count')).toHaveText('1');
});

test('a one-size piece starts chosen and has no size guide', async ({ page }) => {
  await page.goto('/en/shop/granny-tote');
  await expect(page.getByTestId('add-to-bag')).toHaveText(/^\s*Add to bag\s*$/);
  await expect(page.getByTestId('size-guide-open')).toHaveCount(0);
});

test('gallery on a PC: arrows, counter, keys, and colourway label', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 860 });
  await page.goto('/en/shop/bobble-cardigan');
  await expect(page.getByText('1 / 3')).toBeVisible();
  await page.getByRole('button', { name: 'Next picture' }).click();
  await expect(page.getByText('2 / 3')).toBeVisible();
  await page.getByRole('button', { name: 'Next picture' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('3 / 3')).toBeVisible();
});

test('the worn picture of another colourway is labelled', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 860 });
  await page.goto('/en/shop/bobble-cardigan');
  await page.getByRole('button', { name: 'Coal', exact: true }).click();
  await expect(page.getByText('Shown in Rose').first()).toBeAttached({ timeout: 5000 });
  const next = page.getByRole('button', { name: 'Next picture' });
  for (let i = 0; i < 2 && !(await page.getByText('Shown in Rose').first().isVisible()); i++) await next.click();
  await expect(page.getByText('Shown in Rose').first()).toBeVisible();
});

test('quick view on a PC has the gallery and asks for a size', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 860 });
  await page.goto('/en/shop');
  await page.waitForLoadState('networkidle');
  await page.locator('[data-testid="product-card"]:not([hidden])').first().locator('[data-card-photo]').click();
  const dlg = page.locator('dialog[open]');
  await expect(dlg).toBeVisible();
  const counter = dlg.getByText(/^\d+ \/ \d+$/);
  const before = await counter.textContent();
  await dlg.getByRole('button', { name: 'Next picture' }).click();
  await expect(counter).not.toHaveText(before!);
  await expect(dlg.getByRole('button', { name: /Choose a size/ })).toBeVisible();
});

test('card hover slides depend on the chosen colour', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 860 });
  await page.goto('/en/shop');
  await page.waitForLoadState('networkidle');
  const card = page.getByTestId('product-card').filter({ hasText: 'Bobble Cardigan' }).first();
  const slides = card.locator('[data-media-inner] > div').first().locator('> span');
  await card.locator('[data-swatch="coal"]').click();
  await expect(slides).toHaveCount(1);
  await card.locator('[data-swatch="rose"]').click();
  await expect(slides).toHaveCount(2);
});

test('lead time shows a delivery estimate', async ({ page }) => {
  await page.goto('/en/shop/bobble-cardigan');
  await expect(page.getByTestId('lead-time')).toContainText(/At your door/, { timeout: 3000 });
});
