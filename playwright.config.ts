import { defineConfig } from '@playwright/test';

// BASE_URL 오버라이드 (GitHub #324 CI e2e 잡): 로컬 기본값은 :8000 (기존 동작 유지)
const baseURL = process.env.BASE_URL || 'http://localhost:8000';

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL,
    headless: true,
    actionTimeout: 8000,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
});
