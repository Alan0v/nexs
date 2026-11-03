import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Production build + start, so e2e tests exercise what ships.
    command: `pnpm build && pnpm exec next start --port ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    // The AI designer runs on a canned generator, so e2e never calls the real API. An already
    // running server (reuseExistingServer) must have been started with the same setting.
    env: { NEXS_AI_PATTERNS: 'fake' },
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
