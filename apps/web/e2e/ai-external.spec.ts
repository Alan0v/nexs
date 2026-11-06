import { expect, test, type Page } from '@playwright/test';

// External mode: the shopper copies a prompt into an AI chat of their own and pastes the reply
// back. Nothing here calls an AI or the server; the playwright config runs this file against a
// server started with NEXS_AI_PATTERNS=external.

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

const prompt = (page: Page) => page.getByTestId('ai-prompt');
const reply = (page: Page) => page.getByTestId('ai-ext-reply');

const HEARTS = {
  name: 'Little hearts',
  rows: ['.AA.AA.', 'AAAAAAA', '.AAAAA.', '..AAA..'],
  legend: [{ symbol: 'A', yarn: 'rose', stitch: 'sc' }],
  tile: 'row',
};
/** What a chat typically sends: friendly text around a fenced JSON block. */
const chatReply = (motif: object) => `Sure, here is your pattern!\n\n\`\`\`json\n${JSON.stringify(motif, null, 2)}\n\`\`\`\n\nI hope you like it.`;

async function createPrompt(page: Page, description: string) {
  await prompt(page).fill(description);
  await page.getByTestId('ai-ext-create').click();
}

async function paste(page: Page, text: string) {
  await reply(page).fill(text);
  await page.getByTestId('ai-ext-read').click();
}

test('a prompt is made, copied, and a pasted reply is read, previewed and stamped onto the garment', async ({ page }) => {
  const errors = collectErrors(page);
  const serverCalls: string[] = [];
  page.on('request', (request) => request.headers()['next-action'] && serverCalls.push(request.url()));
  await openSweaterEditor(page);

  const panel = page.getByTestId('ai-panel');
  await expect(panel).toHaveAttribute('data-mode', 'external');
  await expect(panel.getByRole('heading', { level: 3, name: 'Describe' })).toBeVisible();
  await expect(page.getByTestId('ai-ext-prompt')).toHaveCount(0);

  // Step 1: the example chip and a yarn feed the prompt.
  await page.getByTestId('ai-example-hearts').click();
  await expect(prompt(page)).toHaveValue('Small hearts in a row');
  await page.getByTestId('ai-yarn-rose').click();
  await page.getByTestId('ai-ext-create').click();

  // Step 2: the prompt carries the shopper's words and the reply format; focus moves to its first control.
  await expect(panel.getByRole('heading', { level: 3, name: 'Copy the prompt' })).toBeVisible();
  await expect(page.getByTestId('ai-ext-copy')).toBeFocused();
  const promptBox = page.getByTestId('ai-ext-prompt');
  await expect(promptBox).toHaveValue(/Small hearts in a row/);
  await expect(promptBox).toHaveValue(/Reply with only one JSON object/);
  await expect(promptBox).toHaveValue(/Use these yarns: rose/);
  await expect(promptBox).toHaveAttribute('readonly', '');
  await expect(page.getByTestId('ai-ext-copy-help')).toHaveText('Paste it into any AI chat you use, such as Claude, ChatGPT or Gemini.');
  await expect(panel.getByRole('link')).toHaveCount(0);

  await page.getByTestId('ai-ext-copy').click();
  await expect(page.getByTestId('ai-ext-copy-status')).toHaveText('Prompt copied.');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  // Windows clipboards turn line feeds into CRLF.
  expect(copied.replace(/\r\n/g, '\n')).toBe(await promptBox.inputValue());

  // Step 3: a reply with chat text around a fenced block is read.
  await expect(panel.getByRole('heading', { level: 3, name: 'Paste the reply' })).toBeVisible();
  await paste(page, chatReply(HEARTS));
  await expect(page.getByTestId('ai-result-name')).toHaveText('Little hearts');
  await expect(page.getByTestId('ai-result-name')).toBeFocused();
  await expect(page.getByTestId('ai-live')).toHaveText('Reply read: Little hearts.');
  await expect(page.getByTestId('ai-preview').first()).toBeVisible();
  await expect(page.getByTestId('ai-result')).toContainText('Suggested repeat: Along the row');
  await expect(page.getByTestId('ai-try-again')).toHaveCount(0);
  // The flow is finished, so the copy and paste steps are gone.
  await expect(page.getByTestId('ai-ext-prompt')).toHaveCount(0);
  await expect(page.getByTestId('ai-recent-item')).toHaveCount(1);

  const disclosure = page.getByTestId('ai-disclosure');
  await expect(disclosure).toContainText('Designed by the AI you chose, from your description.');
  await expect(disclosure).toContainText('The shop checks every design before making it.');
  await expect(disclosure).not.toContainText('Nexş');

  await expect(page.getByTestId('yarn-stat-rose')).toHaveCount(0);
  await page.getByTestId('ai-use-stamp').click();
  await expect(page.getByTestId('tool-stamp')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('tile-row')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('ai-live')).toContainText('Little hearts is ready');

  const canvas = page.getByTestId('stitch-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId('yarn-stat-rose')).toBeVisible();

  // Reading and checking happen in the browser: the server is never asked.
  expect(serverCalls).toEqual([]);
  expect(errors).toEqual([]);
});

test('a reply with ragged rows is explained, a correction can be copied, and the reply survives a reload', async ({ page }) => {
  const errors = collectErrors(page);
  await openSweaterEditor(page);
  await createPrompt(page, 'A band of hearts');

  const ragged = chatReply({ ...HEARTS, rows: ['.AA.AA.', 'AAAAAA', '.AAAAA.', '..AAA..'] });
  await paste(page, ragged);

  const error = page.getByTestId('ai-ext-error');
  await expect(error).toContainText("We couldn't use that reply.");
  await expect(error).toContainText('The rows are not all the same length');
  // The explanation is ours, in plain language; the English detail is for the AI only.
  await expect(error).not.toContainText('row 2 has');
  await expect(page.getByTestId('ai-result')).toHaveCount(0);
  await expect(reply(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(reply(page)).toBeEditable();
  await expect(page.getByTestId('ai-ext-problem').locator('[role="status"][aria-live="polite"]')).toContainText('same length');

  await page.getByTestId('ai-ext-copy-fix').click();
  await expect(page.getByTestId('ai-ext-fix-status')).toHaveText('Correction copied.');
  const correction = await page.evaluate(() => navigator.clipboard.readText());
  expect(correction).toContain('same length');
  expect(correction).toContain('row 2 has 6 characters');

  // The draft is saved a moment after the last change; both the prompt and the reply come back.
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByTestId('studio')).toHaveAttribute('data-step', 'design');
  await expect(page.getByTestId('ai-ext-prompt')).toHaveValue(/A band of hearts/);
  await expect(reply(page)).toHaveValue(ragged);
  await expect(prompt(page)).toHaveValue('A band of hearts');

  // Fixing the reply and reading it again works from the restored state.
  await paste(page, chatReply(HEARTS));
  await expect(page.getByTestId('ai-result-name')).toHaveText('Little hearts');
  expect(errors).toEqual([]);
});

test('each kind of problem has its own plain explanation, and an empty reply is refused', async ({ page }) => {
  await openSweaterEditor(page);
  await createPrompt(page, 'Zig-zag border');
  const error = page.getByTestId('ai-ext-error');

  await page.getByTestId('ai-ext-read').click();
  await expect(error).toHaveText('Paste the AI\'s reply first.');
  await expect(page.getByTestId('ai-ext-copy-fix')).toHaveCount(0);

  await paste(page, 'Sorry, I cannot draw that.');
  await expect(error).toContainText('We couldn\'t find a pattern in that reply');

  await paste(page, chatReply({ ...HEARTS, legend: [{ symbol: 'A', yarn: 'neon-pink', stitch: 'sc' }] }));
  await expect(error).toContainText('uses a yarn we don\'t have');

  await paste(page, chatReply({ ...HEARTS, rows: ['.AB.AA.', 'AAAAAAA', '.AAAAA.', '..AAA..'] }));
  await expect(error).toContainText('isn\'t explained in the key');
});

test('when the browser refuses the clipboard the prompt is selected and the shopper is told to press Ctrl+C', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });
  });
  await openSweaterEditor(page);
  await createPrompt(page, 'Small hearts in a row');

  await page.getByTestId('ai-ext-copy').click();
  await expect(page.getByTestId('ai-ext-copy-status')).toContainText('press Ctrl+C');
  const promptBox = page.getByTestId('ai-ext-prompt');
  await expect(promptBox).toBeFocused();
  const selectedAll = await promptBox.evaluate((el: HTMLTextAreaElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length);
  expect(selectedAll).toBe(true);
});

test('a short description is refused, and starting again clears the copy and paste steps', async ({ page }) => {
  await openSweaterEditor(page);

  await createPrompt(page, 'ab');
  await expect(page.getByTestId('ai-panel').getByText('Describe your pattern in 3 to 300 characters.')).toBeVisible();
  await expect(prompt(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(prompt(page)).toBeFocused();
  await expect(page.getByTestId('ai-ext-prompt')).toHaveCount(0);

  await createPrompt(page, 'Scattered bobble dots');
  await expect(page.getByTestId('ai-ext-prompt')).toBeVisible();
  await reply(page).fill('half a reply');
  await page.getByTestId('ai-ext-restart').click();
  await expect(page.getByTestId('ai-ext-prompt')).toHaveCount(0);
  await expect(reply(page)).toHaveCount(0);
  await expect(prompt(page)).toBeFocused();
  // The description stays for another go.
  await expect(prompt(page)).toHaveValue('Scattered bobble dots');
});

test('the flow is right to left in Sorani and the page has no errors', async ({ page }) => {
  const errors = collectErrors(page);
  await openSweaterEditor(page, 'ckb');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  const panel = page.getByTestId('ai-panel');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('نەخشەی ژیریی دەستکرد');
  await expect(page.getByTestId('ai-ext-create')).toHaveText('ڕێنماییەکە دروست بکە');
  await expect(prompt(page)).toHaveCSS('direction', 'rtl');

  await page.getByTestId('ai-example-hearts').click();
  await page.getByTestId('ai-ext-create').click();
  await expect(page.getByTestId('ai-ext-copy')).toHaveText('ڕێنماییەکە کۆپی بکە');
  // The prompt is for an English-speaking AI and keeps its own direction.
  await expect(page.getByTestId('ai-ext-prompt')).toHaveCSS('direction', 'ltr');

  await paste(page, chatReply({ ...HEARTS, rows: ['.AA.AA.', 'AAAAAA', '.AAAAA.', '..AAA..'] }));
  await expect(page.getByTestId('ai-ext-error')).toContainText('نەمانتوانی ئەم وەڵامە بەکاربهێنین.');
  await expect(page.getByTestId('ai-ext-copy-fix')).toHaveText('ڕاستکردنەوە بۆ ژیریی دەستکرد کۆپی بکە');

  // The panel fits its column: nothing pushes the page sideways.
  const fits = await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(fits).toBe(true);
  expect(errors).toEqual([]);
});
