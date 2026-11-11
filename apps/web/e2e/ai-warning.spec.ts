import { expect, test, type Page } from '@playwright/test';

// Default mode without ANTHROPIC_API_KEY / NEXS_AI_PATTERNS=fake: external copy-paste prompting is
// gone, the AI pattern panel stays visible with a Claude API warning, and manual tools still work.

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

test('the pattern generator stays visible with a Claude API warning, no external prompting, and working manual tools', async ({ page }) => {
  const errors = collectErrors(page);
  const serverCalls: string[] = [];
  page.on('request', (request) => request.headers()['next-action'] && serverCalls.push(request.url()));

  await openSweaterEditor(page);

  const panel = page.getByTestId('ai-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute('data-mode', 'unavailable');

  const warning = page.getByTestId('ai-warning');
  await expect(warning).toBeVisible();
  await expect(warning).toHaveAttribute('role', 'status');
  await expect(warning).toContainText(/Claude|API/i);

  // External copy-and-paste prompting is completely removed.
  for (const id of ['ai-ext-create', 'ai-ext-prompt', 'ai-ext-copy', 'ai-ext-reply', 'ai-ext-read']) {
    await expect(page.getByTestId(id)).toHaveCount(0);
  }

  // Generation controls are disabled while no API key is configured.
  await expect(page.getByTestId('ai-prompt')).toBeDisabled();
  await expect(page.getByTestId('ai-generate')).toBeDisabled();
  await expect(page.getByTestId('ai-example-hearts')).toBeDisabled();
  await expect(page.getByTestId('ai-yarn-rose')).toBeDisabled();

  // Manual tools and built-in pattern stamps still work normally.
  await page.getByTestId('tool-stamp').click();
  await page.getByTestId('motif-stripes').click();
  const canvas = page.getByTestId('stitch-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId('yarn-stat-rose')).toBeVisible();
  await expect(page.getByTestId('stat-changes')).not.toHaveText('0');

  expect(serverCalls).toEqual([]);
  expect(errors).toEqual([]);
});

test('the unavailable pattern panel renders cleanly right to left in Sorani', async ({ page }) => {
  const errors = collectErrors(page);
  await openSweaterEditor(page, 'ckb');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  const panel = page.getByTestId('ai-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute('data-mode', 'unavailable');
  await expect(page.getByTestId('ai-warning')).toBeVisible();
  await expect(page.getByTestId('ai-generate')).toBeDisabled();

  const fits = await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(fits).toBe(true);
  expect(errors).toEqual([]);
});

test('a legacy draft with old external flow data loads safely and keeps saved motifs usable', async ({ page }) => {
  const errors = collectErrors(page);
  await openSweaterEditor(page);

  // Wait for autosave, leave the studio so `useDraftAutosave` cannot overwrite on unload, then
  // write the legacy `aiExternal` + saved `aiMotifs` draft before returning to `/en/studio`.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('nexs-studio-draft')?.includes('"step":"design"'))).toBe(true);
  await page.goto('/en');
  await page.evaluate(() => {
    const raw = localStorage.getItem('nexs-studio-draft');
    if (!raw) throw new Error('Expected studio draft in localStorage');
    const draft = JSON.parse(raw) as Record<string, unknown>;
    draft.aiExternal = { description: 'old', yarnIds: ['rose'], prompt: 'old prompt', reply: 'old reply' };
    draft.aiMotifs = [
      {
        id: 'saved-1',
        prompt: 'hearts',
        motif: { name: 'Saved hearts', rows: ['.A.A.', 'AAAAA', '.AAA.', '..A..'], legend: [{ symbol: 'A', yarn: 'rose', stitch: 'sc' }], tile: 'row' },
        stamped: false,
      },
    ];
    localStorage.setItem('nexs-studio-draft', JSON.stringify(draft));
  });

  await page.goto('/en/studio');
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'design');
  await expect(page.getByTestId('ai-warning')).toBeVisible();
  await expect(page.getByTestId('ai-ext-prompt')).toHaveCount(0);

  await expect(page.getByTestId('ai-recent-item')).toContainText('Saved hearts');
  await page.getByTestId('ai-recent-item').click();
  await expect(page.getByTestId('ai-result-name')).toHaveText('Saved hearts');
  await expect(page.getByTestId('ai-try-again')).toHaveCount(0);

  await page.getByTestId('ai-use-stamp').click();
  await expect(page.getByTestId('tool-stamp')).toHaveAttribute('aria-pressed', 'true');
  const canvas = page.getByTestId('stitch-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId('yarn-stat-rose')).toBeVisible();
  expect(errors).toEqual([]);
});
