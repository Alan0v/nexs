import { expect, test, type Page } from '@playwright/test';

const ONE_CARDIGAN = { lines: [{ productId: 'bobble-cardigan', colorwayId: 'rose', size: 'M', quantity: 1 }] };
const GONE = { lines: [{ productId: 'gone-forever', colorwayId: 'rose', size: 'M', quantity: 1 }] };

// The shop limits orders per address (5 per 10 minutes) and every test shares one server, so this
// file places at most three orders in total. Keep it that way when adding tests.

/** Tests start as returning visitors: no intro curtain. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
});

/** Puts a saved bag in place once per tab, so a bag that is later emptied is not put back by a navigation. */
async function seedBag(page: Page, bag: unknown) {
  await page.addInitScript((data) => {
    if (sessionStorage.getItem('test-seeded')) return;
    localStorage.setItem('nexs-cart', JSON.stringify(data));
    sessionStorage.setItem('test-seeded', '1');
  }, bag);
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

async function fillDetails(page: Page, phone: string) {
  await page.locator('#checkout-name').fill('Layla Hassan');
  await page.locator('#checkout-phone').fill(phone);
  await page.locator('#checkout-city').fill('Erbil');
  await page.locator('#checkout-address').fill('100 Meter Road, building 4');
}

test('add a piece, check out with cash on delivery and land on the order page', async ({ page }) => {
  const errors = collectErrors(page);

  await page.goto('/en/shop/bobble-cardigan');
  await page.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'M', exact: true }).click();
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(page.getByTestId('bag-count')).toHaveText('1');

  await page.getByRole('button', { name: 'Bag', exact: true }).click();
  await page.getByTestId('cart-drawer').getByRole('link', { name: 'Checkout' }).click();
  await expect(page).toHaveURL(/\/en\/checkout$/);
  // The drawer finishes sliding out before the page underneath can be typed into.
  await expect(page.getByTestId('cart-drawer')).toBeHidden();

  const total = page.getByTestId('summary-total');
  await expect(total).toContainText('IQD');
  const price = (await total.textContent())!;

  await page.getByLabel('Full name').fill('Layla Hassan');
  await page.getByLabel('Phone number').fill('0750 123 4567');
  await page.getByLabel('Phone number').blur();
  // The local number is shown the way it will be saved.
  await expect(page.getByTestId('phone-normalized')).toContainText('+9647501234567');
  await page.getByLabel('City').fill('Erbil');
  await page.getByLabel('Address', { exact: true }).fill('100 Meter Road, building 4');
  await page.getByRole('radio', { name: 'Cash on delivery' }).check();

  await page.getByTestId('place-order').click();
  await expect(page).toHaveURL(/\/en\/order\/NX-\d{6}\?t=[\w-]+$/);

  await expect(page.getByTestId('order-number')).toHaveText(/^NX-\d{6}$/);
  await expect(page.locator('video[data-loop="order-placed"]')).toBeVisible();
  await expect(page.locator('[data-step="pending"]')).toHaveAttribute('data-state', 'current');
  await expect(page.locator('[data-step="pending"]')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('[data-step="confirmed"]')).toHaveAttribute('data-state', 'todo');
  await expect(page.getByTestId('order-total')).toHaveText(price);
  await expect(page.getByText(`Pay ${price} in cash when it arrives.`)).toBeVisible();
  await expect(page.getByText('Delivering to Erbil.')).toBeVisible();
  await expect(page.getByTestId('bag-count')).toBeHidden();

  // Checked before the 404 below, which the browser itself reports as a failed resource.
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);

  // The link needs both halves: the same number with a wrong token is a 404.
  const number = new URL(page.url()).pathname.split('/').pop();
  const wrong = await page.goto(`/en/order/${number}?t=not-the-token-not-the-token`);
  expect(wrong?.status()).toBe(404);
});

test('switching the region changes currency and payment options, and a WhatsApp order links to wa.me', async ({ page }) => {
  await seedBag(page, ONE_CARDIGAN);
  await page.goto('/en/checkout');
  await expect(page.getByTestId('summary-total')).toContainText('IQD');

  await page.locator('#checkout-region').selectOption('turkey');
  await expect(page.getByTestId('summary-total')).toContainText('TRY');
  await expect(page.getByTestId('region-menu')).toContainText('TRY');

  // International shipping has no cash on delivery.
  await page.locator('#checkout-region').selectOption('international');
  await expect(page.getByTestId('summary-total')).toContainText('USD');
  await expect(page.getByRole('radio', { name: 'WhatsApp' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Cash on delivery' })).toHaveCount(0);

  await page.locator('#checkout-region').selectOption('turkey');
  await expect(page.getByTestId('summary-total')).toContainText('TRY');
  await fillDetails(page, '0532 123 45 67');
  await page.getByRole('radio', { name: 'WhatsApp' }).check();
  await page.getByTestId('place-order').click();

  await expect(page).toHaveURL(/\/en\/order\/NX-\d{6}\?t=/);
  const link = page.getByRole('link', { name: 'Open WhatsApp' });
  await expect(link).toHaveAttribute('href', /^https:\/\/wa\.me\//);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
  await expect(page.getByTestId('order-total')).toContainText('TRY');
});

test('an order page needs the right number and token', async ({ page }) => {
  const unknown = await page.goto('/en/order/NX-999999?t=nothing-to-see-here-at-all');
  expect(unknown?.status()).toBe(404);
  const noToken = await page.goto('/en/order/NX-000001');
  expect(noToken?.status()).toBe(404);
});

test('submitting an empty form shows field errors, focuses the first and does not navigate', async ({ page }) => {
  await seedBag(page, ONE_CARDIGAN);
  await page.goto('/en/checkout');
  await expect(page.getByTestId('summary-total')).toBeVisible();

  await page.getByTestId('place-order').click();

  await expect(page.locator('#checkout-name-error')).toBeVisible();
  await expect(page.locator('#checkout-phone-error')).toBeVisible();
  await expect(page.locator('#checkout-city-error')).toBeVisible();
  await expect(page.locator('#checkout-address-error')).toBeVisible();
  // Optional fields stay quiet.
  await expect(page.locator('#checkout-email-error')).toHaveCount(0);
  await expect(page.locator('#checkout-notes-error')).toHaveCount(0);

  await expect(page.locator('#checkout-name')).toBeFocused();
  await expect(page.locator('#checkout-name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#checkout-name')).toHaveAttribute('aria-describedby', /checkout-name-error/);
  await expect(page.getByTestId('form-summary')).toContainText('Please fix these fields');
  await expect(page).toHaveURL(/\/en\/checkout$/);

  // Typing into a field clears its error; clearing the last error clears the summary banner.
  await page.locator('#checkout-name').fill('Layla Hassan');
  await expect(page.locator('#checkout-name-error')).toHaveCount(0);
  await page.locator('#checkout-phone').fill('0750 123 4567');
  await page.locator('#checkout-city').fill('Erbil');
  await page.locator('#checkout-address').fill('100 Meter Road, building 4');
  await expect(page.getByTestId('form-summary')).toBeEmpty();
});

test('phone normalisation handles country prefix without + and directional marks, and cart caps at 10', async ({ page }) => {
  await seedBag(page, { lines: [{ productId: 'bobble-cardigan', colorwayId: 'rose', size: 'M', quantity: 10 }] });
  await page.goto('/en/checkout');
  await expect(page.getByTestId('summary-total')).toBeVisible();

  const phone = page.getByLabel('Phone number');
  await phone.fill('964 750 123 4567');
  await phone.blur();
  await expect(page.getByTestId('phone-normalized')).toContainText('+9647501234567');

  await phone.fill('\u2066+964 750 123 4567\u2069');
  await expect(page.getByTestId('phone-normalized')).toContainText('+9647501234567');

  await page.getByRole('button', { name: 'Bag', exact: true }).click();
  const drawer = page.getByTestId('cart-drawer');
  await expect(drawer.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
});

test('a phone number that does not fit the region is refused', async ({ page }) => {
  await seedBag(page, ONE_CARDIGAN);
  await page.goto('/en/checkout');
  await expect(page.getByTestId('summary-total')).toBeVisible();
  await fillDetails(page, '123');
  await page.getByTestId('place-order').click();
  await expect(page.locator('#checkout-phone-error')).toBeVisible();
  await expect(page.locator('#checkout-phone')).toBeFocused();
  await expect(page).toHaveURL(/\/en\/checkout$/);
});

test('a stale bag lists what is unavailable and Remove clears it', async ({ page }) => {
  await seedBag(page, GONE);
  await page.goto('/en/checkout');

  const notice = page.getByTestId('unavailable-notice');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('No longer available');
  await expect(page.getByTestId('place-order')).toBeDisabled();

  await notice.getByRole('button', { name: /Remove/ }).click();
  await expect(notice).toHaveCount(0);
  await expect(page.getByTestId('empty-bag')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to the shop' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nexs-cart') ?? '{"lines":[]}').lines)).toEqual([]);
});

test('an empty bag shows the empty state', async ({ page }) => {
  await page.goto('/en/checkout');
  await expect(page.getByTestId('empty-bag')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('/ckb checkout renders RTL, has the form, and an order can be placed', async ({ page }) => {
  const errors = collectErrors(page);
  await seedBag(page, ONE_CARDIGAN);
  await page.goto('/ckb/checkout');

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const form = page.getByTestId('checkout-form');
  await expect(form).toBeVisible();
  await expect(form).toHaveCSS('direction', 'rtl');
  await expect(page.getByTestId('summary-total')).toBeVisible();
  await expect(page.locator('#checkout-region')).toBeVisible();

  await fillDetails(page, '0750 123 4567');
  await page.getByTestId('place-order').click();
  await expect(page).toHaveURL(/\/ckb\/order\/NX-\d{6}\?t=/);
  await expect(page.getByTestId('order-number')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.waitForLoadState('networkidle');

  expect(errors).toEqual([]);
});

test('the header region picker sets the cookie and re-prices the shop', async ({ page }) => {
  await page.goto('/en/shop');
  const first = page.getByTestId('product-card').first();
  await expect(first).toContainText('IQD');

  await page.getByTestId('region-menu').click();
  await page.getByRole('button', { name: /Türkiye/ }).click();
  await expect(first).toContainText('TRY');

  const cookie = (await page.context().cookies()).find((c) => c.name === 'nexs-region');
  expect(cookie?.value).toBe('turkey');
  expect(cookie?.path).toBe('/');
  expect(cookie?.sameSite).toBe('Lax');
});
