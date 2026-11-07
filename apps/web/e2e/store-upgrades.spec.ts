import { expect, test, type Page } from '@playwright/test';

const GOLD = ['Shell Top', 'Granny Tote', 'Loop Cardigan', 'Popcorn Top'];
const visibleCards = (page: Page) => page.locator('[data-testid="product-card"]:not([hidden])');
const onScreen = (page: Page, testId: string) =>
  page.getByTestId(testId).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
});

test('colour filter narrows the shop, shows in the URL, clears, and preselects from a link', async ({ page }) => {
  await page.goto('/en/shop');
  await page.locator('[data-colour="gold"]').click();
  await expect(visibleCards(page)).toHaveCount(GOLD.length);
  for (const name of GOLD) await expect(visibleCards(page).filter({ hasText: name })).toHaveCount(1);
  await expect(page).toHaveURL(/colour=gold/);
  await page.getByTestId('clear-filters').click();
  await expect(visibleCards(page)).toHaveCount(8);

  await page.goto('/en/shop?colour=gold');
  await expect(page.locator('[data-colour="gold"]')).toHaveAttribute('aria-pressed', 'true');
});

test('a category and colour with no match show the empty state', async ({ page }) => {
  await page.goto('/en/shop');
  await page.locator('[data-filter="hats"]').click();
  await page.locator('[data-colour="midnight"]').click();
  await expect(page.getByTestId('no-results')).toBeVisible();
});

test('a card swatch becomes pressed when chosen', async ({ page }) => {
  await page.goto('/en/shop');
  const swatch = page.getByTestId('product-card').first().locator('[data-swatch]').last();
  await swatch.click();
  await expect(swatch).toHaveAttribute('aria-pressed', 'true');
});

test('saved pieces count, list, persist across reload, and show an empty state', async ({ page }) => {
  await page.goto('/en/saved');
  await expect(page.getByTestId('saved-empty')).toBeVisible();

  await page.goto('/en/shop');
  await page.waitForLoadState('networkidle');
  await page.getByTestId('product-card').first().getByRole('button', { name: /^Save:/ }).click();
  await expect(page.getByTestId('saved-count')).toHaveText('1');
  await page.reload();
  await expect(page.getByTestId('saved-count')).toHaveText('1');
  await page.getByTestId('saved-link').click();
  await expect(page).toHaveURL(/\/en\/saved$/);
  await expect(page.getByTestId('saved-grid').getByTestId('product-card')).toHaveCount(1);
});

test('product page: lead time, size guide, related, save, and recently viewed', async ({ page }) => {
  await page.goto('/en/shop/bobble-cardigan');
  await expect(page.getByTestId('lead-time')).toBeVisible();
  await page.getByTestId('size-guide-open').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByTestId('size-table')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('related').getByTestId('product-card')).toHaveCount(4);
  const save = page.getByTestId('save-piece');
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/en/shop/granny-tote');
  await expect(page.getByTestId('recent')).toContainText('Bobble Cardigan');
});

test('phone: the sticky buy bar appears after the Add to bag button and adds to the bag', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/shop/bobble-cardigan');
  expect(await onScreen(page, 'sticky-buy')).toBe(false);
  await page.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'M', exact: true }).click();
  await page.getByTestId('add-to-bag').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 900);
  await expect.poll(() => onScreen(page, 'sticky-buy')).toBe(true);
  await page.getByTestId('sticky-buy').getByRole('button').click();
  await expect(page.getByTestId('bag-count')).toHaveText('1');
});

test('Arabic product page is RTL without horizontal overflow', async ({ page }) => {
  await page.goto('/ar/shop/bobble-cardigan');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('a home yarn leads to the shop filtered by that colour', async ({ page }) => {
  await page.goto('/en');
  await page.locator('[data-yarn="rose"]').first().click();
  await expect(page).toHaveURL(/\/en\/shop\?colour=rose/);
});

test('the prototype page shows all six videos and is linked from the footer', async ({ page }) => {
  await page.goto('/en');
  // A shopper reaches the footer after scrolling, by which time the page has finished starting up.
  await page.waitForTimeout(2000);
  await page.getByTestId('prototype-link').click();
  await expect(page.getByTestId('prototype')).toBeVisible();
  await expect(page.locator('video[data-loop]')).toHaveCount(6);
});

test('an unknown address shows the not-found video', async ({ page }) => {
  await page.goto('/en/this-page-does-not-exist');
  await expect(page.locator('video[data-loop="not-found"]')).toBeVisible();
});
