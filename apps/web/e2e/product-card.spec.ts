import { expect, test, type Page } from '@playwright/test';

const cards = (page: Page) => page.locator('[data-testid="product-card"]:not([hidden])');
const dialog = (page: Page) => page.locator('dialog[open]');
const colourGroup = (page: Page) => dialog(page).getByRole('group', { name: /colou?r/i });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
});

test('on a desktop with a mouse the card has no "+" and its size buttons are the hover tray', async ({ page }) => {
  await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
  await expect(cards(page).first().locator('[data-card-add]')).toBeHidden();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('a card shows the "+" button and no size buttons', async ({ page }) => {
    await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
    const card = cards(page).first();
    await expect(card.locator('[data-card-add]')).toBeVisible();
    await expect(card.locator('[data-size]:visible')).toHaveCount(0);
  });

  test('tapping the photo opens the quick view without a customise button', async ({ page }) => {
    await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
    await cards(page).first().locator('[data-card-photo]').tap();
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: /Add to bag|Choose a size/ })).toBeVisible();
    await expect(dialog(page).getByTestId('full-details')).toBeVisible();
    await expect(dialog(page)).not.toContainText('Customise this piece');
  });

  test('the colour picked on the card is the one pressed in the quick view', async ({ page }) => {
    await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
    const card = cards(page).first();
    const second = card.locator('[data-swatch]').nth(1);
    const colour = await second.getAttribute('data-swatch');
    await second.tap();
    await expect(second).toHaveAttribute('aria-pressed', 'true');
    await card.locator('[data-card-photo]').tap();
    await expect(dialog(page)).toBeVisible();
    const pressed = colourGroup(page).locator('[aria-pressed=true]');
    await expect(pressed).toHaveCount(1);
    await expect(pressed).toHaveAttribute('aria-label', await card.locator(`[data-swatch="${colour}"]`).getAttribute('aria-label').then((l) => new RegExp(`${(l ?? '').replace(/^.*? in /i, '')}`, 'i')));
  });

  test('"+" on a piece with several sizes opens the quick view; size L then Add to bag fills the bag', async ({ page }) => {
    await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
    const card = cards(page).filter({ hasText: 'Shell Top' }).first();
    await card.locator('[data-card-add]').tap();
    await expect(dialog(page)).toBeVisible();
    await dialog(page).getByRole('group', { name: /size/i }).getByRole('button', { name: 'L', exact: true }).tap();
    await dialog(page).getByRole('button', { name: /Add to bag/ }).tap();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByTestId('bag-count')).toHaveText('1');
  });

  test('"+" on a one-size piece adds straight to the bag', async ({ page }) => {
    await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
    const card = cards(page).filter({ hasText: 'Mesh Bag' }).first();
    await card.locator('[data-card-add]').tap();
    await expect(page.getByTestId('bag-count')).toHaveText('1');
    await expect(dialog(page)).toHaveCount(0);
  });

  test('full details goes to the product page', async ({ page }) => {
    await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
    await cards(page).first().locator('[data-card-photo]').tap();
    await dialog(page).getByTestId('full-details').tap();
    await expect(page).toHaveURL(/\/en\/shop\/[^/?#]+$/);
  });

  test('filtering to a colour shows that colour on the card', async ({ page }) => {
    await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
    await page.locator('[data-colour="snow"]').tap();
    await expect(page).toHaveURL(/colour=snow/);
    await expect(cards(page).first().locator('[data-swatch="snow"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test.describe('on a short screen', () => {
    test.use({ viewport: { width: 390, height: 667 } });
    test('the sheet buttons are inside the viewport', async ({ page }) => {
      await page.goto('/en/shop');
    await page.waitForLoadState('networkidle');
      await cards(page).first().locator('[data-card-photo]').tap();
      const details = dialog(page).getByTestId('full-details');
      await expect(details).toBeVisible();
      await expect.poll(async () => (await details.boundingBox())!.y + (await details.boundingBox())!.height).toBeLessThanOrEqual(667);
    });
  });
});

test('the hero Granny Tote opens its quick view on Gold', async ({ page }) => {
  await page.goto('/en');
  await page.waitForLoadState('networkidle');
  const caption = page.getByTestId('cover').locator('.nx-line').first();
  for (const name of ['Shell Top', 'Picot Vest', 'Granny Tote']) {
    await page.getByRole('button', { name: 'Next piece' }).click();
    await expect(caption).toHaveText(name, { timeout: 5000 });
  }
  await page.locator('[data-stand-button]').click();
  await expect(dialog(page)).toBeVisible();
  const pressed = colourGroup(page).locator('[aria-pressed=true]');
  await expect(pressed).toHaveCount(1);
  await expect(pressed).toHaveAttribute('aria-label', /gold/i);
});
