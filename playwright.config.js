import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests', testMatch: 'e2e.spec.js', timeout: 30000, workers: 1,
  use: { baseURL: 'http://127.0.0.1:4173', viewport: { width: 1280, height: 900 } },
  webServer: { command: 'node scripts/serve-dist.mjs', url: 'http://127.0.0.1:4173/Lexicon/', reuseExistingServer: !process.env.CI, timeout: 30000 }
});
