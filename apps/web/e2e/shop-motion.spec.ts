import { expect, test, type Page } from '@playwright/test';

const cards = (page: Page) => page.locator('[data-testid="product-card"]:not([hidden])');
const ghosts = (page: Page) => page.locator('[data-ghost]');
const sortBy = (page: Page, value: 'featured' | 'low' | 'high') => page.locator('#shop select').selectOption(value);

const prices = (page: Page) =>
  cards(page).evaluateAll((els) => els.map((el) => parseFloat((el.querySelector('.font-bold.tabular-nums')?.textContent ?? '').replace(/[^\d.]/g, ''))));

async function settled(page: Page) {
  await expect.poll(() => ghosts(page).count(), { timeout: 2500 }).toBe(0);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
  await page.goto('/en/shop');
  await page.waitForLoadState('networkidle');
});

test('sorting by price puts the cheapest first, and reverses', async ({ page }) => {
  await sortBy(page, 'low');
  await settled(page);
  const low = await prices(page);
  expect(low.length).toBeGreaterThan(2);
  expect(low).toEqual([...low].sort((a, b) => a - b));
  await sortBy(page, 'high');
  await settled(page);
  const high = await prices(page);
  expect(high).toEqual([...high].sort((a, b) => b - a));
  expect(high[0]).toBe(Math.max(...low));
  expect(high.at(-1)).toBe(Math.min(...low));
});

test('the page does not collapse during a sort', async ({ page }) => {
  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.locator('#shop select').scrollIntoViewIfNeeded();
  const start = await page.evaluate(() => document.querySelector('footer')!.getBoundingClientRect().top + window.scrollY);
  const select = sortBy(page, 'low');
  const samples = await page.evaluate(
    (from) =>
      new Promise<number[]>((resolve) => {
        const out: number[] = [];
        const begin = performance.now();
        const tick = () => {
          out.push(document.querySelector('footer')!.getBoundingClientRect().top + window.scrollY - from);
          if (performance.now() - begin < 600) setTimeout(tick, 16);
          else resolve(out);
        };
        tick();
      }),
    start,
  );
  await select;
  const lowest = Math.min(...samples);
  console.log(`footer top, lowest offset over ${samples.length} samples: ${lowest}px`);
  expect(lowest).toBeGreaterThanOrEqual(-40);
});

for (const change of ['sort', 'filter'] as const) {
  test(`after a ${change} settles nothing is left behind`, async ({ page }) => {
    if (change === 'sort') await sortBy(page, 'high');
    else await page.locator('[data-filter="hats"]').click();
    await page.waitForTimeout(2500);
    await expect(ghosts(page)).toHaveCount(0);
    const dirty = await cards(page).evaluateAll((els) => els.filter((el) => (el as HTMLElement).style.clipPath || (el as HTMLElement).style.transform).length);
    expect(dirty).toBe(0);
  });
}

test('rapid changes do not break it', async ({ page }) => {
  const filters = page.locator('[data-filter]');
  await filters.nth(1).click();
  await filters.nth(2).click();
  await filters.nth(3).click();
  await sortBy(page, 'low');
  await page.waitForTimeout(2500);
  await expect(ghosts(page)).toHaveCount(0);
  const shown = await cards(page).count();
  await expect(page.getByTestId('result-count')).toHaveText(new RegExp(`^${shown}\\b`));
  await expect(filters.nth(3)).toHaveAttribute('aria-pressed', 'true');
  await expect(filters.nth(1)).toHaveAttribute('aria-pressed', 'false');
});

test('filtering to nothing shows the empty state and settles', async ({ page }) => {
  await page.locator('[data-filter="hats"]').click();
  await page.locator('[data-colour="midnight"]').click();
  await expect(page.getByTestId('no-results')).toBeVisible();
  await page.waitForTimeout(2500);
  await expect(ghosts(page)).toHaveCount(0);
  await expect(page.getByTestId('no-results')).toBeVisible();
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('sorting never adds a stand-in', async ({ page }) => {
    await sortBy(page, 'low');
    const seen = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let max = 0;
          const begin = performance.now();
          const tick = () => {
            max = Math.max(max, document.querySelectorAll('[data-ghost]').length);
            if (performance.now() - begin < 500) setTimeout(tick, 16);
            else resolve(max);
          };
          tick();
        }),
    );
    expect(seen).toBe(0);
  });
});

test.describe('the Shop link in the header', () => {
  test('goes to the shop without a category', async ({ page }) => {
    await page.goto('/en');
    await page.waitForLoadState('networkidle');
    await page.getByTestId('shop-link').click();
    await expect(page).toHaveURL(/\/en\/shop$/);
    expect(new URL(page.url()).searchParams.has('category')).toBe(false);
  });

  test('hovering opens the categories and the arrow toggles them', async ({ page }) => {
    await page.goto('/en');
    await page.waitForLoadState('networkidle');
    const arrow = page.locator('header').getByRole('button', { name: 'Shop', exact: true });
    await page.getByTestId('shop-link').hover();
    await expect(page.locator('#mega-menu')).toBeVisible();
    await page.mouse.move(600, 600);
    await expect(page.locator('#mega-menu')).toBeHidden();
    await expect(arrow).toHaveAttribute('aria-expanded', 'false');
    // With the mouse resting on the arrow it is already open by hover, so toggle by keyboard.
    await arrow.focus();
    await page.keyboard.press('Enter');
    await expect(arrow).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Enter');
    await expect(arrow).toHaveAttribute('aria-expanded', 'false');
  });

  test('from a product page it goes to the shop', async ({ page }) => {
    await page.goto('/en/shop/bobble-cardigan');
    await page.waitForLoadState('networkidle');
    await page.getByTestId('shop-link').click();
    await expect(page).toHaveURL(/\/en\/shop$/);
  });
});
