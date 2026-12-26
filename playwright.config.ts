import { defineConfig, devices } from '@playwright/test'

const port = 3100

/** Runs against a build with invented titles (`pnpm build:test` first), so TMDB is never called. */
export default defineConfig({
  testDir: 'e2e',
  // One worker locally: the development machine also runs live apps.
  workers: process.env.CI ? 2 : 1,
  fullyParallel: true,
  // Checking the accessibility of a whole page takes seconds, and a journey does it several times.
  timeout: 90_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    // While a page change is animated the browser drops clicks.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `pnpm preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/credits`,
    reuseExistingServer: !process.env.CI,
  },
})
