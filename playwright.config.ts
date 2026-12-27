import { defineConfig } from '@playwright/test';

const previewUrl = process.env.PREVIEW_URL;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: previewUrl ?? 'http://127.0.0.1:4321',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: previewUrl
    ? undefined
    : {
        command:
          'npm run preview -- --ignore-lock --host 127.0.0.1 --port 4321',
        url: 'http://127.0.0.1:4321/',
        reuseExistingServer: !process.env.CI,
      },
  projects: [
    {
      name: 'desktop',
      use: { viewport: { width: 1280, height: 900 } },
    },
    {
      name: 'mobile-320',
      use: {
        viewport: { width: 320, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
