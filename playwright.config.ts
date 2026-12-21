// Browser tests against the built site (dist/). Run `npm run build` first,
// then `npm run test:e2e`. CI does both on every pull request.
//
// Service workers are blocked so every test sees the freshly built files, not
// a cached copy. The production smoke test (scripts/smoke-prod.mjs) is the one
// that checks the service worker, against the live site.
import { defineConfig, devices } from '@playwright/test'

const PORT = 4321
// Only for sandboxes whose Chromium doesn't match this Playwright; scripts/check.sh sets it.
const executablePath = process.env.PW_CHROMIUM_EXECUTABLE

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
    },
    {
      name: 'desktop',
      testMatch: /smoke\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    // --ignore-lock keeps the server in the foreground. Since Astro 7,
    // `astro preview` run by a coding agent detaches into the background, and
    // Playwright then reports the server as having exited.
    command: `npx astro preview --host 127.0.0.1 --port ${PORT} --ignore-lock`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
