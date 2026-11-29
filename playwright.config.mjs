import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir:'./tests/browser',
  reporter:'line',
  forbidOnly:Boolean(process.env.CI),
  retries:process.env.CI ? 1 : 0,
  workers:2,
  use:{
    browserName:'chromium',
    baseURL:'http://127.0.0.1:4173/',
    reducedMotion:'reduce',
    trace:'retain-on-failure',
    launchOptions:{executablePath:process.env.MASTERY_TEST_CHROMIUM},
  },
  webServer:{
    command:'npm run build && python3 -m http.server 4173 --bind 127.0.0.1 --directory dist',
    url:'http://127.0.0.1:4173/',
    reuseExistingServer:false,
    timeout:30_000,
  },
});
