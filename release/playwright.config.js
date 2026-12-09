const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  // Only *.spec.js are Playwright specs. tests/date-validation.test.mjs is a
  // node:test unit suite (run with `node --test`); Playwright's default
  // testMatch would otherwise try to run it as a Playwright test and fail.
  testMatch: '**/*.spec.js',
  // Serial: the specs share one Expo/Metro dev server, and parallel workers
  // starved it on cold bundle (both "automatic slashes" tests hit the 30s
  // test timeout under 2 workers; both pass in ~3-5s serially).
  workers: 1,
  // Cold Metro bundling can make the first page load slow; 60s is headroom,
  // not a licence to be slow — the specs themselves take 2-10s once warm.
  timeout: 60000,
  webServer: {
    // Direct node path (not `npx expo`) so this also works when
    // node_modules/.bin is absent (e.g. `npm ci --no-bin-links`).
    command: 'node node_modules/expo/bin/cli start --web --port 8081',
    url: 'http://localhost:8081',
    reuseExistingServer: true,
    timeout: 180 * 1000,
  },
  use: {
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
  },
});
