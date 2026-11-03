import { defineConfig, devices } from '@playwright/test';

// One production build serves two servers that differ only in how the AI pattern designer is
// offered: the API designer on a canned generator, and the copy-and-paste flow with no server work.
const API_PORT = 3100;
const EXTERNAL_PORT = 3101;
const EXTERNAL_SPEC = /ai-external\.spec\.ts/;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', testIgnore: EXTERNAL_SPEC, use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${API_PORT}` } },
    {
      name: 'chromium-external',
      testMatch: EXTERNAL_SPEC,
      // Reading the clipboard back in a test needs these; the page itself asks for nothing.
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${EXTERNAL_PORT}`, permissions: ['clipboard-read', 'clipboard-write'] },
    },
  ],
  webServer: [
    {
      // Production build + start, so e2e tests exercise what ships.
      command: `pnpm build && pnpm exec next start --port ${API_PORT}`,
      url: `http://localhost:${API_PORT}/en`,
      // The AI designer runs on a canned generator, so e2e never calls the real API. An already
      // running server (reuseExistingServer) must have been started with the same setting.
      env: { NEXS_AI_PATTERNS: 'fake' },
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
    {
      // Playwright starts these in order and waits for each, so the build above has finished and
      // this only has to start. It reads the same `.next` output.
      command: `pnpm exec next start --port ${EXTERNAL_PORT}`,
      url: `http://localhost:${EXTERNAL_PORT}/en`,
      env: { NEXS_AI_PATTERNS: 'external' },
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
