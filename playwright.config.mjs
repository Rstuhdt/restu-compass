import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 45000,
  expect: { timeout: 8000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4179/restu-compass/',
    channel: process.env.CI ? undefined : 'chrome',
    headless: true,
    viewport: { width: 1366, height: 840 },
    launchOptions: {
      args: ['--no-proxy-server']
    }
  },
  webServer: {
    command: 'node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4179 --strictPort',
    port: 4179,
    reuseExistingServer: false,
    timeout: 30000
  }
});
