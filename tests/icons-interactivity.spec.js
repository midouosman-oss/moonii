const { chromium, test, expect } = require('@playwright/test');

test.use({ ignoreHTTPSErrors: true });

const BASE_URL = 'http://localhost:8081';

// Same 7-step onboarding as onboarding-flow.spec.js; lands on Home.
async function completeOnboarding(page) {
  await page.goto(`${BASE_URL}/onboarding`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  await dateInput.click();
  for (const d of '07122026') {
    await dateInput.type(d, { delay: 25 });
  }
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('text=Managing symptoms').first().click();
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('text=Endometriosis').first().click();
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('text=Vegetarian').first().click();
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('text=18–24').first().click();
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('input[placeholder*="India"]').first().fill('India');
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  const finish = page.locator('text=Finish').first();
  await finish.waitFor({ state: 'visible', timeout: 5000 });
  await finish.click();
  await page.waitForTimeout(800);
  const goHome = page.locator('text=Go to Home').first();
  await goHome.waitFor({ state: 'visible', timeout: 5000 });
  await goHome.click();
  await page.waitForTimeout(1200);
}

test('Feather font loads and the five tabs read Home / Cycle / Pillars / Log / Profile', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push('PAGEERROR: ' + err.message));
  await completeOnboarding(page);

  // The Feather icon font must be loaded — otherwise every icon renders as
  // an empty tofu box. (Production root cause: fonts bundled from
  // node_modules paths are not served by Cloudflare Pages.)
  const featherLoaded = await page.evaluate(() => document.fonts.check('16px feather'));
  console.log('FEATHER LOADED:', featherLoaded);
  expect(featherLoaded).toBe(true);

  // The spec fonts (docs/MANDEEP_DESIGN_SPEC.md): Cormorant Garamond Italic + DM Sans.
  for (const family of ['CormorantGaramond_300Light_Italic', 'DMSans_400Regular', 'DMSans_500Medium', 'DMSans_700Bold']) {
    const loaded = await page.evaluate((f) => document.fonts.check(`16px ${f}`), family);
    console.log('FONT LOADED:', family, loaded);
    expect(loaded).toBe(true);
  }

  // Five tabs, clear localized labels — Pillars must NOT read "Tips".
  for (const [href, label] of [['/', 'Home'], ['/cycle', 'Cycle'], ['/pillars', 'Pillars'], ['/log', 'Log'], ['/profile', 'Profile']]) {
    const tab = page.locator(`a[href="${href}"]`).first();
    await expect(tab).toContainText(label);
  }
  await expect(page.locator('a[href="/pillars"]').first()).not.toContainText('Tips');
  console.log('TAB LABELS: Home / Cycle / Pillars / Log / Profile OK');
  expect(errors).toEqual([]);
});

test('Home wheel grows on hover and a phase tab previews that phase', async ({ page }) => {
  await completeOnboarding(page);
  const wheel = page.locator('[data-testid="home-wheel"]');

  // Hover the wheel -> it scales up a little (smooth Animated timing).
  await wheel.hover({ position: { x: 105, y: 105 } });
  await page.waitForTimeout(500);
  const transform = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="home-wheel"]');
    if (!root) return 'missing';
    const els = root.querySelectorAll('div');
    for (const el of els) {
      const t = getComputedStyle(el).transform;
      if (t && t !== 'none') return t;
    }
    return 'none';
  });
  console.log('WHEEL TRANSFORM ON HOVER:', transform);
  expect(transform).toContain('1.05');

  // Hover the Luteal phase tab -> its arc thickens, centre shows it.
  // Circles: 0 = track, 1 = menstrual, 2 = follicular, 3 = ovulatory, 4 = luteal.
  await page.locator('[data-testid="phase-tab-luteal"]').hover();
  await page.waitForTimeout(300);
  const arcWidth = await page.locator('[data-testid="home-wheel"] svg circle').nth(4).getAttribute('stroke-width');
  console.log('LUTEAL ARC stroke-width on hover:', arcWidth);
  expect(arcWidth).toBe('36');
  await expect(wheel).toContainText('Luteal');

  // Move away -> the arc returns to normal and the centre shows the current phase.
  await page.mouse.move(10, 10);
  await page.waitForTimeout(300);
  const arcWidthAfter = await page.locator('[data-testid="home-wheel"] svg circle').nth(4).getAttribute('stroke-width');
  console.log('LUTEAL ARC stroke-width after leave:', arcWidthAfter);
  expect(arcWidthAfter).toBe('32');
  await expect(wheel).toContainText('Follicular');
});

test('Cycle page: tapping an arc selects that phase', async ({ page }) => {
  await completeOnboarding(page);
  await page.locator('a[href="/cycle"]').first().click();
  await page.waitForTimeout(1000);
  const wheel = page.locator('[data-testid="cycle-wheel"]');
  await expect(wheel).toBeVisible();

  // Tap the luteal arc (bottom-left quarter): click the SVG at a point on
  // the arc's centreline. (Clicking the <circle> element directly would hit
  // the wheel centre — a circle's bounding box is the whole SVG — and the
  // hit-target check would time out.)
  await page.locator('[data-testid="cycle-wheel"] svg').click({ position: { x: 53, y: 191 } });
  await page.waitForTimeout(500);
  await expect(wheel).toContainText('Luteal');
  console.log('CYCLE ARC TAP: centre now shows Luteal');
});
