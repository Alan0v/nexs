import { expect, test, type Page } from '@playwright/test';

// The playwright server runs the designer on a canned generator (NEXS_AI_PATTERNS=fake), so no test
// reaches the real API. Designs are limited to 6 per 10 minutes per address and every test shares
// one server, so this file makes at most 3 generations in total. Keep it that way when adding tests.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nexs-intro-seen', '1'));
});

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

/** Blank sweater in size M, on the design step. */
async function openSweaterEditor(page: Page, locale = 'en') {
  await page.goto(`/${locale}/studio`);
  await page.getByTestId('template-sweater').click();
  await page.getByTestId('size-M').click();
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('stitch-canvas')).toBeVisible();
}

const panel = (page: Page) => page.getByTestId('ai-panel');
const prompt = (page: Page) => page.getByTestId('ai-prompt');

async function generate(page: Page, text: string) {
  await prompt(page).fill(text);
  await page.getByTestId('ai-generate').click();
}

test('a described pattern is designed, previewed, stamped onto the garment and survives a reload', async ({ page }) => {
  const errors = collectErrors(page);
  await openSweaterEditor(page);
  await expect(panel(page)).toHaveAttribute('data-mode', 'api');
  await expect(page.getByTestId('ai-warning')).toHaveCount(0);
  await expect(page.getByTestId('yarn-stat-rose')).toHaveCount(0);

  // An example chip fills the box, and the counter follows what is typed.
  await page.getByTestId('ai-example-hearts').click();
  await expect(prompt(page)).toHaveValue('Small hearts in a row');
  await expect(page.getByTestId('ai-counter')).toHaveText('21 / 300');
  await page.getByTestId('ai-yarn-rose').click();
  await expect(page.getByTestId('ai-yarn-rose')).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('ai-generate').click();
  await expect(panel(page)).toHaveAttribute('aria-busy', 'true');
  await expect(page.getByTestId('ai-loading')).toBeVisible();
  await expect(page.getByTestId('ai-live')).toHaveText('Designing your pattern…');
  await expect(prompt(page)).toBeDisabled();

  await expect(page.getByTestId('ai-result-name')).toHaveText('Small hearts');
  await expect(panel(page)).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByTestId('ai-preview').first()).toBeVisible();
  await expect(page.getByTestId('ai-result')).toContainText('Suggested repeat: Along the row');
  await expect(page.getByTestId('ai-disclosure')).toContainText('Designed with AI from your description');
  // Focus lands on the result, since the controls were disabled while it was made.
  await expect(page.getByTestId('ai-result-name')).toBeFocused();

  await page.getByTestId('ai-use-stamp').click();
  await expect(page.getByTestId('tool-stamp')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('tile-row')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('stamp-options').getByRole('button', { name: 'Small hearts' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('ai-live')).toContainText('Small hearts is ready');

  const canvas = page.getByTestId('stitch-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId('yarn-stat-rose')).toBeVisible();
  await expect(page.getByTestId('stat-changes')).not.toHaveText('0');

  // The draft is saved a moment after the last change; the generated motif comes back with it.
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'design');
  await expect(page.getByTestId('ai-recent-item')).toHaveCount(1);
  await expect(page.getByTestId('ai-recent-item')).toContainText('Small hearts');
  await page.getByTestId('ai-recent-item').click();
  await expect(page.getByTestId('ai-result-name')).toHaveText('Small hearts');
  await expect(page.getByTestId('ai-preview').first()).toBeVisible();
  await expect(page.getByTestId('yarn-stat-rose')).toBeVisible();

  expect(errors).toEqual([]);
});

test('a request the designer declines shows the explanation and no preview', async ({ page }) => {
  await openSweaterEditor(page);
  await generate(page, 'Please copy the Acme logo');

  await expect(page.getByTestId('ai-error')).toContainText("We can't design that one");
  await expect(page.getByTestId('ai-error')).toContainText("We don't make logos or brand designs");
  await expect(page.getByTestId('ai-error')).toBeFocused();
  await expect(page.getByTestId('ai-result')).toHaveCount(0);
  await expect(page.getByTestId('ai-preview')).toHaveCount(0);
  await expect(page.getByTestId('ai-recent')).toHaveCount(0);
  await expect(prompt(page)).toBeEnabled();
});

test('a description that is too short is refused before the server is asked', async ({ page }) => {
  await openSweaterEditor(page);
  let serverCalls = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.headers()['next-action']) serverCalls++;
  });

  await generate(page, 'ab');
  const error = panel(page).getByText('Describe your pattern in 3 to 300 characters.');
  await expect(error).toBeVisible();
  await expect(prompt(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(prompt(page)).toHaveAccessibleDescription(/Describe your pattern in 3 to 300 characters/);
  await expect(prompt(page)).toBeFocused();

  // Typing again clears the complaint.
  await prompt(page).fill('abc');
  await expect(error).toHaveCount(0);
  expect(serverCalls).toBe(0);
});

test('the panel is right to left in Sorani and the page has no errors', async ({ page }) => {
  const errors = collectErrors(page);
  await openSweaterEditor(page, 'ckb');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await expect(panel(page)).toBeVisible();
  await expect(panel(page).getByRole('heading', { level: 2 })).toHaveText('نەخشەی ژیریی دەستکرد');
  await expect(prompt(page)).toHaveCSS('direction', 'rtl');
  await expect(page.getByTestId('ai-generate')).toHaveText('نەخشەکە دیزاین بکە');
  // The panel fits its column: nothing pushes the page sideways.
  const fits = await panel(page).evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(fits).toBe(true);

  await page.getByTestId('ai-example-hearts').click();
  await expect(prompt(page)).toHaveValue('دڵی بچووک لە ڕیزێکدا');
  expect(errors).toEqual([]);
});
