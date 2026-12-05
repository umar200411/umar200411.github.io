const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests/depot',
  timeout: 30000,
  // Switching between open depot containers takes ~5.6s by design (return, then pick up).
  expect: { timeout: 10000 },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: { baseURL:'http://127.0.0.1:4173', trace:'retain-on-failure', screenshot:'only-on-failure', video:'retain-on-failure' },
  projects: (process.env.ALL_BROWSERS ? ['chromium','firefox','webkit'] : ['chromium']).map(browserName => ({ name:browserName, use:{browserName} })),
  webServer: { command:'python3 -m http.server 4173 --bind 127.0.0.1', url:'http://127.0.0.1:4173', reuseExistingServer:!process.env.CI, timeout:15000 }
});
