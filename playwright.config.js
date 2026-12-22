import { defineConfig } from '@playwright/test';

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const launchOptions = {
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
};

if (executablePath) {
  launchOptions.executablePath = executablePath;
  launchOptions.args.push('--no-sandbox');
}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions,
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: 'mobile-chromium',
      use: {
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: {
      VERCEL: '',
      ANALYTICS_STORAGE: 'memory',
      ANALYTICS_ENABLED: 'true',
      ANALYTICS_ALLOW_TEST_HEADERS: 'true',
      ANALYTICS_ALLOW_TEST_RESET: 'true',
      ADMIN_PASSWORD: 'playwright-admin-password',
      ADMIN_SESSION_SECRET: 'playwright-only-session-secret-not-for-production',
      ADMIN_SESSION_HOURS: '1',
    },
  },
});
