const { test, expect } = require('@playwright/test');

test.use({ ignoreHTTPSErrors: true });

const BASE_URL = 'http://localhost:8081';

test('Signed-out root shows the onboarding site; Begin leads into the existing onboarding flow', async ({ page }) => {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`PAGE ERROR: ${err.message}`);
  });

  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });

  // The public onboarding site: hero, phases, pillars, community.
  await expect(
    page.locator('text=Understand your cycle. Feel more like you.').first(),
  ).toBeVisible({ timeout: 15000 });
  await expect(page.locator('text=Four phases, one rhythm').first()).toBeVisible();
  await expect(page.locator('text=Three pillars, held together').first()).toBeVisible();
  await expect(page.locator('text=How moonii works').first()).toBeVisible();
  await expect(page.locator('text=Your cycle, your data').first()).toBeVisible();

  // Phase preview: tapping a phase tab updates the wheel centre.
  await page.getByTestId('landing-phase-luteal').click();
  await expect(page.locator('text=Days 17–28 · Wind-down').first()).toBeVisible();

  // Language selector: all 17 app locales, full translated copy.
  await page.getByTestId('landing-lang-menu').click();
  await page.getByTestId('landing-lang-ru').click();
  await expect(
    page.locator('text=Четыре фазы, один ритм').first(),
  ).toBeVisible({ timeout: 10000 });
  await page.getByTestId('landing-lang-menu').click();
  await page.getByTestId('landing-lang-es').click();
  await expect(
    page.locator('text=Cuatro fases, un mismo ritmo').first(),
  ).toBeVisible({ timeout: 10000 });
  await page.getByTestId('landing-lang-menu').click();
  await page.getByTestId('landing-lang-en').click();
  await expect(
    page.locator('text=Four phases, one rhythm').first(),
  ).toBeVisible({ timeout: 10000 });

  // Begin leads into the existing onboarding flow, unchanged
  // (local-only test build: the 7-step questionnaire).
  await page.getByTestId('landing-begin').click();
  const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  await dateInput.waitFor({ state: 'visible', timeout: 15000 });
  await expect(page.locator('text=1/7').first()).toBeVisible();

  console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
  expect(errors).toEqual([]);
});

test('Onboarding site renders at mobile width without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE_URL}/discover`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await expect(
    page.locator('text=Understand your cycle. Feel more like you.').first(),
  ).toBeVisible({ timeout: 15000 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  console.log(`LANDING MOBILE: horizontal overflow = ${overflow}px`);
  expect(overflow).toBeLessThanOrEqual(0);
});
