import { defineConfig } from '@playwright/test';

// End-to-end tests load the built extension (dist/) into Chromium.
// Run with `npm run test:e2e`, which builds first.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  use: { trace: 'retain-on-failure' },
});
