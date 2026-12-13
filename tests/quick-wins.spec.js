const { test, expect } = require('@playwright/test');

test.use({ ignoreHTTPSErrors: true });

const BASE_URL = 'http://localhost:8081';

// Seed local-only settings (dev/CI has no Supabase env, so the app runs in
// local-only mode and reads moonii:settings:local / moonii:logs:local).
async function seed(page, language, logs = {}) {
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  const lastPeriod = new Date(today);
  lastPeriod.setDate(lastPeriod.getDate() - 11);
  await page.addInitScript(
    ({ language, logs, lastPeriodStart }) => {
      localStorage.setItem(
        'moonii:settings:local',
        JSON.stringify({
          name: 'Test',
          region: '',
          language,
          country: '',
          cycleLength: 28,
          periodLength: 5,
          lastPeriodStart,
        })
      );
      localStorage.setItem('moonii:logs:local', JSON.stringify(logs));
    },
    { language, logs, lastPeriodStart: iso(lastPeriod) }
  );
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

test('desktop Home is a centred two-column layout; mobile stays one column', async ({ page }) => {
  await seed(page, 'en');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const wheel = page.locator('[data-testid="home-wheel"]');
  await wheel.waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(800);

  const wheelBox = await wheel.boundingBox();
  const reportsBox = await page.locator('[data-testid="reports-row"]').boundingBox();
  console.log('DESKTOP wheel:', wheelBox, 'reports:', reportsBox);
  // Centred column: content does not start at the window edge.
  expect(wheelBox.x).toBeGreaterThan(80);
  // Two columns: Reports sits to the right of the wheel, roughly level.
  expect(reportsBox.x).toBeGreaterThan(wheelBox.x + wheelBox.width);
  expect(Math.abs(reportsBox.y - wheelBox.y)).toBeLessThan(260);

  // Mobile: single column, Reports below the wheel, near the left edge.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  const wheelMobile = await wheel.boundingBox();
  const reportsMobile = await page.locator('[data-testid="reports-row"]').boundingBox();
  console.log('MOBILE wheel:', wheelMobile, 'reports:', reportsMobile);
  expect(reportsMobile.y).toBeGreaterThan(wheelMobile.y + wheelMobile.height);
  expect(reportsMobile.x).toBeLessThan(40);
});

test('Home FAB never covers the Reports row (mobile and desktop)', async ({ page }) => {
  await seed(page, 'en'); // no log today -> FAB visible
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const fab = page.locator('[data-testid="home-fab"]');
    await fab.waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(800);
    const fabBox = await fab.boundingBox();
    const reportsBox = await page.locator('[data-testid="reports-row"]').boundingBox();
    console.log('FAB', viewport.width, fabBox, 'reports:', reportsBox);
    expect(boxesOverlap(fabBox, reportsBox)).toBe(false);
  }
});

test('script fonts load for Arabic, Hindi, Bengali and Thai', async ({ page }) => {
  const cases = [
    ['ar', 'NotoNaskhArabic_400Regular', 'NotoNaskhArabic_700Bold'],
    ['hi', 'NotoSansDevanagari_400Regular', 'NotoSansDevanagari_700Bold'],
    ['bn', 'NotoSansBengali_400Regular', 'NotoSansBengali_700Bold'],
    ['th', 'NotoSansThai_400Regular', 'NotoSansThai_700Bold'],
  ];
  for (const [language, regular, bold] of cases) {
    await seed(page, language);
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('[data-testid="home-wheel"]').waitFor({ state: 'visible', timeout: 15000 });
    // Script fonts load in the background (only the current language's pair).
    await page.waitForFunction(
      (families) => families.every((f) => document.fonts.check(`16px ${f}`)),
      [regular, bold],
      { timeout: 15000 }
    );
    console.log('SCRIPT FONTS LOADED:', language, regular, bold);
    await page.evaluate(() => localStorage.clear());
  }
});

test('Russian logged-days label agrees with the count', async ({ page }) => {
  const today = new Date().toISOString().slice(0, 10);
  await seed(page, 'ru', { [today]: { moods: ['calm'] } });
  await page.goto(`${BASE_URL}/report`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await expect(page.locator('text=1 записанный день').first()).toBeVisible({ timeout: 15000 });
  console.log('RU PLURAL: "1 записанный день" OK');
});
