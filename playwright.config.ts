import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE_PATH = '/uno-q-explorer-web-cl/';
// BASE_URL=https://artyf360.github.io/uno-q-explorer-web-cl/ → testi tečejo proti objavljeni strani (brez lokalnega strežnika).
const REMOTE = process.env.BASE_URL;

/**
 * E2E testi tečejo proti produkcijskemu buildu (vite preview), da preverijo tudi pot `base`.
 * - functional: delovanje, dostopnost, postavitev pri vseh ciljnih ločljivostih
 * - visual: primerjava posnetkov zaslona pri 1280×720, 1920×1080, 2560×1440, 3840×2160
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}-{platform}{ext}',
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled', caret: 'hide' },
  },
  use: {
    baseURL: REMOTE ?? `http://localhost:${PORT}${BASE_PATH}`,
    trace: 'off',
  },
  projects: [
    {
      name: 'functional',
      testIgnore: /visual\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
    },
    {
      name: 'visual',
      testMatch: /visual\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], deviceScaleFactor: 1 },
    },
  ],
  webServer: REMOTE
    ? undefined
    : {
        command: `npx vite preview --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}${BASE_PATH}`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
