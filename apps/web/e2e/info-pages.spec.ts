import { expect, test } from '@playwright/test';

const LOCALES = [
  { code: 'en', dir: 'ltr' },
  { code: 'tr', dir: 'ltr' },
  { code: 'ar', dir: 'rtl' },
  { code: 'ckb', dir: 'rtl' },
  { code: 'kmr', dir: 'ltr' },
] as const;

const PAGES = ['about', 'size-guide', 'care', 'delivery', 'faq', 'contact', 'privacy', 'terms'] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
});

for (const { code, dir } of LOCALES) {
  test(`every help and legal page renders in /${code} without page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    for (const name of PAGES) {
      const response = await page.goto(`/${code}/${name}`);
      expect(response?.status(), name).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('dir', dir);
      await expect(page.getByTestId('info-page')).toHaveAttribute('data-page', name);
      await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty();
    }
    expect(errors).toEqual([]);
  });
}

test('the footer leads to the help pages, which show config-backed tables', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Delivery' }).click();
  await expect(page).toHaveURL(/\/en\/delivery$/);
  // One row per delivery region, priced in its own currency.
  const rates = page.getByTestId('delivery-rates');
  await expect(rates.locator('tbody tr')).toHaveCount(3);
  await expect(rates).toContainText('IQD');
  await expect(page.getByTestId('info-draft')).toBeVisible();

  await page.getByRole('link', { name: 'Size guide' }).first().click();
  await expect(page.getByTestId('size-table').locator('tbody tr')).toHaveCount(5);
  await expect(page.getByTestId('size-table')).toContainText('96');

  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
  await expect(page).toHaveURL(/\/en\/privacy$/);
});

test('questions open one at a time on click', async ({ page }) => {
  await page.goto('/en/faq');
  const first = page.getByTestId('faq-item').first();
  await expect(first).not.toHaveAttribute('open');
  await first.locator('summary').click();
  await expect(first).toHaveAttribute('open');
  await expect(first.locator('p')).toBeVisible();
});

test('an unknown address answers 404 with the site around it, in the page language', async ({ page }) => {
  const response = await page.goto('/en/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.getByTestId('not-found')).toBeVisible();
  await expect(page.getByRole('banner')).toBeVisible();
  await page.getByRole('link', { name: 'Browse the shop' }).click();
  await expect(page).toHaveURL(/\/en\/shop$/);

  const deep = await page.goto('/ckb/about/more');
  expect(deep?.status()).toBe(404);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('not-found')).toBeVisible();
});
