import { expect, test, type Page } from '@playwright/test';

const LOCALES = [
  { code: 'en', dir: 'ltr' },
  { code: 'tr', dir: 'ltr' },
  { code: 'ar', dir: 'rtl' },
  { code: 'ckb', dir: 'rtl' },
  { code: 'kmr', dir: 'ltr' },
] as const;

/** The intro curtain plays once per session; most tests start as a returning visitor. */
async function skipIntro(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
}

test.beforeEach(async ({ page }) => {
  await skipIntro(page);
});

for (const { code, dir } of LOCALES) {
  test(`/${code} renders with lang="${code}" dir="${dir}" and shows product cards`, async ({ page }) => {
    const response = await page.goto(`/${code}`);
    expect(response?.status()).toBe(200);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', code);
    await expect(html).toHaveAttribute('dir', dir);
    await expect(page.getByTestId('product-card').first()).toBeVisible();
    expect(await page.getByTestId('product-card').count()).toBeGreaterThanOrEqual(8);
  });
}

// Server and browser must render identical text (a mismatch is React error #418), in every locale.
for (const { code } of LOCALES) {
  test(`/${code} home and product page load without page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    for (const path of [`/${code}`, `/${code}/shop/bobble-cardigan`]) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
    }
    expect(errors).toEqual([]);
  });
}

test('/ redirects to the default locale', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/?$/);
});

test('quick add puts a piece in the bag and the bag survives a reload', async ({ page }) => {
  await page.goto('/en');
  const bagCount = page.getByTestId('bag-count');
  await expect(bagCount).toBeHidden();

  const card = page.getByTestId('product-card').first();
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await card.locator('[data-size="M"]').click();
  await expect(bagCount).toHaveText('1');

  await page.reload();
  await expect(page.getByTestId('bag-count')).toHaveText('1');
});

test('the product page adds the chosen size to the bag', async ({ page }) => {
  await page.goto('/en/shop/bobble-cardigan');
  await expect(page.getByRole('heading', { level: 1, name: 'Bobble Cardigan' })).toBeVisible();
  await page.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'L', exact: true }).click();
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(page.getByTestId('bag-count')).toHaveText('1');

  await page.getByRole('button', { name: 'Bag', exact: true }).click();
  const drawer = page.getByTestId('cart-drawer');
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText('Bobble Cardigan');
  await expect(drawer).toContainText('L');
});

test('a category filter shows only that category', async ({ page }) => {
  await page.goto('/en');
  await page.getByTestId('product-card').first().scrollIntoViewIfNeeded();
  await page.locator('[data-filter="tops"]').click();

  const visible = page.locator('[data-testid="product-card"]:not([hidden])');
  await expect(visible).toHaveCount(2);
  for (const card of await visible.all()) await expect(card).toHaveAttribute('data-category', 'tops');
});

test('/shop?category= preselects the category', async ({ page }) => {
  await page.goto('/en/shop?category=bags');
  await expect(page.locator('[data-filter="bags"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-testid="product-card"]:not([hidden])')).toHaveCount(2);
});

test('product pages: known slug is 200, unknown slug is 404', async ({ page }) => {
  const known = await page.goto('/en/shop/bobble-cardigan');
  expect(known?.status()).toBe(200);
  const unknown = await page.goto('/en/shop/does-not-exist');
  expect(unknown?.status()).toBe(404);
});

test('in /ckb the cart drawer opens from the inline-end edge (physical left) and is RTL', async ({ page }) => {
  await page.goto('/ckb');
  await page.locator('[data-bag-button]').click();
  const drawer = page.getByTestId('cart-drawer');
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveCSS('direction', 'rtl');
  await expect(drawer).toHaveAttribute('data-open', 'true');

  const box = await drawer.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(box!.x).toBeLessThanOrEqual(1);
  expect(box!.x + box!.width).toBeLessThan(viewport!.width / 2);
});

test('in /en the cart drawer opens from the inline-end edge (physical right)', async ({ page }) => {
  await page.goto('/en');
  await page.locator('[data-bag-button]').click();
  const drawer = page.getByTestId('cart-drawer');
  await expect(drawer).toHaveAttribute('data-open', 'true');
  const box = await drawer.boundingBox();
  expect(box!.x + box!.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 1);
});

test('the intro curtain always clears itself', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('/en');
  const intro = page.getByTestId('intro');
  await expect(intro).toBeHidden({ timeout: 7000 });
  await expect(page.getByTestId('product-card').first()).toBeVisible();
  await context.close();
});
